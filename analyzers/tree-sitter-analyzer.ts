import Parser from 'web-tree-sitter';
import * as path from 'path';

export interface SymbolInfo {
    name: string;
    type: 'class' | 'function' | 'interface' | 'component' | 'module';
    startLine: number;
    endLine: number;
}

export interface FileMetadata {
    path: string;
    imports: string[];
    exports: string[];
    symbols: SymbolInfo[];
}

export class TreeSitterAnalyzer {
    private parser: Parser | undefined;
    private languages: Map<string, Parser.Language> = new Map();

    async init(wasmDir: string) {
        await Parser.init();
        this.parser = new Parser();
        
        // Load languages (assuming WASM files are in wasmDir)
        // In a real setup, we'd load these dynamically
        try {
            const tsLang = await Parser.Language.load(path.join(wasmDir, 'tree-sitter-typescript.wasm'));
            const jsLang = await Parser.Language.load(path.join(wasmDir, 'tree-sitter-javascript.wasm'));
            this.languages.set('typescript', tsLang);
            this.languages.set('javascript', jsLang);
        } catch (e) {
            console.error('Failed to load Tree-sitter languages', e);
        }
    }

    async analyzeFile(filePath: string, content: string): Promise<FileMetadata> {
        const metadata: FileMetadata = {
            path: filePath,
            imports: [],
            exports: [],
            symbols: []
        };

        if (!this.parser) {
            console.warn('CodeAtlas: Analyzer not initialized, returning stub metadata for', filePath);
            return metadata;
        }

        const ext = path.extname(filePath).toLowerCase();
        let lang = this.languages.get('javascript');
        if (ext === '.ts' || ext === '.tsx') lang = this.languages.get('typescript');
        
        if (!lang) {
            // Fallback for unsupported languages (like Java)
            // We still want the file to appear in the graph
            return metadata;
        }

        try {
            this.parser.setLanguage(lang);
            const tree = this.parser.parse(content);
            this.traverse(tree.rootNode, metadata);
        } catch (e) {
            console.error(`CodeAtlas: Error parsing file ${filePath}`, e);
        }
        
        return metadata;
    }

    private traverse(node: Parser.SyntaxNode, metadata: FileMetadata) {
        // Simple extraction logic for imports and exports
        // This would be much more robust in production using Tree-sitter queries
        
        if (node.type === 'import_statement') {
            const source = node.childForFieldName('source');
            if (source) {
                metadata.imports.push(source.text.replace(/['"]/g, ''));
            }
        }

        if (node.type === 'export_statement' || node.type === 'export_declaration') {
            // ... extract export info
        }

        if (node.type === 'class_declaration') {
            const nameNode = node.childForFieldName('name');
            if (nameNode) {
                metadata.symbols.push({
                    name: nameNode.text,
                    type: 'class',
                    startLine: node.startPosition.row,
                    endLine: node.endPosition.row
                });
            }
        }

        for (let i = 0; i < node.childCount; i++) {
            this.traverse(node.child(i)!, metadata);
        }
    }
}
