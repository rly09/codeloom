import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { WorkspaceManager } from '../indexer/workspace-manager';
import { TreeSitterAnalyzer } from '../analyzers/tree-sitter-analyzer';
import { GraphBuilder } from '../graph-engine/graph-builder';
import { detectCycles, findDeadCode } from '../graph-engine/algorithms';

export async function activate(context: vscode.ExtensionContext) {
    console.log('CodeLoom: Activating...');

    const analyzer = new TreeSitterAnalyzer();
    const wasmDir = path.join(context.extensionPath, 'dist', 'parsers');
    
    if (!fs.existsSync(wasmDir)) {
        fs.mkdirSync(wasmDir, { recursive: true });
    }

    // Initialize analyzer in background to avoid blocking activation
    const initAnalyzer = async () => {
        try {
            console.log('CodeLoom: Initializing Tree-sitter analyzer...');
            await analyzer.init(wasmDir);
            console.log('CodeLoom: Analyzer initialized successfully');
        } catch (e) {
            console.error('CodeLoom: Failed to initialize analyzer', e);
            vscode.window.showWarningMessage('CodeLoom: Static analyzer failed to load. Language support will be limited.');
        }
    };
    
    initAnalyzer();

    const workspaceManager = new WorkspaceManager(analyzer, {
        readFile: async (p) => {
            const doc = await vscode.workspace.openTextDocument(vscode.Uri.file(p));
            return doc.getText();
        },
        exists: async (p) => {
            try {
                await vscode.workspace.fs.stat(vscode.Uri.file(p));
                return true;
            } catch {
                return false;
            }
        }
    });

    const graphBuilder = new GraphBuilder();

    console.log('CodeLoom: Registering commands...');

    // Helper to ensure panel is open and updated
    const showGraph = (command?: string) => {
        CodeLoomPanel.createOrShow(context.extensionUri, workspaceManager, graphBuilder, command);
    };

    context.subscriptions.push(
        vscode.commands.registerCommand('codeloom.openGraph', () => showGraph('codeloom.openGraph')),
        
        vscode.commands.registerCommand('codeloom.analyzeProject', async () => {
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: "CodeLoom: Analyzing Project",
                cancellable: false
            }, async (progress) => {
                console.log('CodeLoom: Starting project analysis...');
                
                // Use a broader pattern and check all workspace folders, but strictly ignore non-user code and assets
                const files = await vscode.workspace.findFiles(
                    '**/*.{ts,tsx,js,jsx,py,dart}', 
                    '**/{node_modules,.venv,venv,env,.env,build,dist,.dart_tool,.git,datasets,images,assets}/**'
                );
                let filePaths = files.map(f => f.fsPath);
                
                console.log(`CodeLoom: Found ${filePaths.length} files`);
                
                if (filePaths.length === 0) {
                    vscode.window.showWarningMessage('CodeLoom: No supported files found in the current workspace. Ensure you have opened a folder with .ts, .js, .py, or .dart files.');
                    return;
                }

                // Hard limit to prevent extension freezing and webview crashing
                const MAX_FILES = 2000;
                if (filePaths.length > MAX_FILES) {
                    vscode.window.showWarningMessage(`CodeLoom: Found ${filePaths.length} files. To protect performance, the graph has been strictly limited to the first ${MAX_FILES} files.`);
                    filePaths = filePaths.slice(0, MAX_FILES);
                }

                progress.report({ message: `Parsing ${filePaths.length} files...` });
                await workspaceManager.scanFiles(filePaths);
                
                if (CodeLoomPanel.currentPanel) {
                    CodeLoomPanel.currentPanel.updateGraph();
                }
                
                vscode.window.showInformationMessage(`CodeLoom: Analysis complete. Found ${filePaths.length} files.`);
            });
        }),

        vscode.commands.registerCommand('codeloom.showArchitecture', () => {
            showGraph('codeloom.showArchitecture');
        }),

        vscode.commands.registerCommand('codeloom.findCircularDependencies', () => {
            showGraph('codeloom.findCircularDependencies');
        }),

        vscode.commands.registerCommand('codeloom.detectDeadCode', () => {
            showGraph('codeloom.detectDeadCode');
        }),

        vscode.commands.registerCommand('codeloom.openDashboard', () => {
            showGraph('codeloom.openDashboard');
        })
    );

    // Show notification when a workspace is opened
    if (vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0) {
        vscode.window.showInformationMessage(
            'CodeLoom is ready! Would you like to analyze this project architecture?',
            'Analyze Project'
        ).then(selection => {
            if (selection === 'Analyze Project') {
                vscode.commands.executeCommand('codeloom.analyzeProject');
            }
        });
    }
}

class CodeLoomPanel {
    public static currentPanel: CodeLoomPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private readonly _extensionUri: vscode.Uri;
    private readonly _workspaceManager: WorkspaceManager;
    private readonly _graphBuilder: GraphBuilder;
    private _disposables: vscode.Disposable[] = [];

    private _pendingCommand?: string;

    public static createOrShow(extensionUri: vscode.Uri, workspaceManager: WorkspaceManager, graphBuilder: GraphBuilder, command?: string) {
        const column = vscode.window.activeTextEditor ? vscode.window.activeTextEditor.viewColumn : undefined;

        if (CodeLoomPanel.currentPanel) {
            if (command) {
                CodeLoomPanel.currentPanel.sendCommand(command);
            }
            CodeLoomPanel.currentPanel._panel.reveal(column);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'codeloomGraph',
            'CodeLoom Graph',
            column || vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: [
                    vscode.Uri.joinPath(extensionUri, 'webview', 'dist'),
                    vscode.Uri.joinPath(extensionUri, 'resources')
                ]
            }
        );

        CodeLoomPanel.currentPanel = new CodeLoomPanel(panel, extensionUri, workspaceManager, graphBuilder, command);
    }

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri, workspaceManager: WorkspaceManager, graphBuilder: GraphBuilder, command?: string) {
        this._panel = panel;
        this._extensionUri = extensionUri;
        this._workspaceManager = workspaceManager;
        this._graphBuilder = graphBuilder;
        this._pendingCommand = command;

        this._update();

        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);

        // Handle messages from the webview
        this._panel.webview.onDidReceiveMessage(
            message => {
                switch (message.type || message.command) {
                    case 'ready':
                        this.updateGraph();
                        return;
                    case 'open_file':
                        if (message.file) {
                            vscode.workspace.openTextDocument(message.file).then(doc => {
                                vscode.window.showTextDocument(doc, vscode.ViewColumn.Beside);
                            });
                        }
                        return;
                }
            },
            null,
            this._disposables
        );
    }

    public updateGraph() {
        const metadata = this._workspaceManager.getAllMetadata();
        console.log(`CodeLoom: Fetched metadata for ${metadata.length} files from WorkspaceManager`);
        
        if (metadata.length > 0) {
            console.log('CodeLoom: Sample metadata (first file):', JSON.stringify(metadata[0], null, 2));
        }

        const graph = this._graphBuilder.build(metadata);
        console.log(`CodeLoom: GraphBuilder generated ${graph.nodes.length} nodes and ${graph.edges.length} edges`);

        const cycles = detectCycles(graph);
        const deadCode = findDeadCode(graph);

        console.log(`CodeLoom: Sending UPDATE_GRAPH to webview with ${graph.nodes.length} nodes`);

        this._panel.webview.postMessage({
            type: 'UPDATE_GRAPH',
            payload: {
                graph,
                intelligence: {
                    cycles,
                    deadCode: deadCode.map(n => n.id)
                }
            }
        });

        if (this._pendingCommand) {
            this.sendCommand(this._pendingCommand);
            this._pendingCommand = undefined;
        }
    }

    public sendCommand(command: string) {
        this._panel.webview.postMessage({ type: 'COMMAND', command });
    }

    public dispose() {
        CodeLoomPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const x = this._disposables.pop();
            if (x) {
                x.dispose();
            }
        }
    }

    private _update() {
        const webview = this._panel.webview;
        this._panel.title = 'CodeLoom Graph';
        this._panel.webview.html = this._getHtmlForWebview(webview);
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        const webviewDistDir = vscode.Uri.joinPath(this._extensionUri, 'webview', 'dist');
        const assetDir = path.join(webviewDistDir.fsPath, 'assets');
        
        if (!fs.existsSync(assetDir)) {
            return `<h1>Error: Webview assets not found at ${assetDir}. Please run build.</h1>`;
        }

        const files = fs.readdirSync(assetDir);
        const jsFile = files.find((f: string) => f.startsWith('index') && f.endsWith('.js'));
        const cssFile = files.find((f: string) => f.startsWith('index') && f.endsWith('.css'));

        if (!jsFile || !cssFile) {
            return `<h1>Error: index.js or index.css not found in assets.</h1>`;
        }

        const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewDistDir, 'assets', jsFile));
        const styleUri = webview.asWebviewUri(vscode.Uri.joinPath(webviewDistDir, 'assets', cssFile));

        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <link rel="stylesheet" href="${styleUri}">
                <title>CodeLoom</title>
                <style>
                    body { background-color: #0d1117; color: white; margin: 0; padding: 0; overflow: hidden; }
                    #root { height: 100vh; width: 100vw; }
                </style>
            </head>
            <body>
                <div id="root"></div>
                <script type="module" src="${scriptUri}"></script>
            </body>
            </html>`;
    }
}

export function deactivate() {}
