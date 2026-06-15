import * as path from 'path';
import { AtlasGraph, AtlasNode, AtlasEdge } from '../types/graph';
import { FileMetadata } from '../analyzers/tree-sitter-analyzer';

export class GraphBuilder {
    build(files: FileMetadata[]): AtlasGraph {
        const nodes: AtlasNode[] = [];
        const edges: AtlasEdge[] = [];
        const folderNodes = new Set<string>();

        // 1. Create nodes for each file and its folder hierarchy
        for (const file of files) {
            const normalizedPath = file.path.replace(/\\/g, '/');
            
            // Add File node
            nodes.push({
                id: normalizedPath,
                label: path.basename(normalizedPath),
                type: 'file',
                metadata: { path: normalizedPath }
            });

            // Create folder hierarchy
            let currentPath = path.dirname(normalizedPath);
            let childPath = normalizedPath;

            while (currentPath && currentPath !== '.' && currentPath !== '/' && currentPath.length > 2) {
                const folderId = currentPath.replace(/\\/g, '/');
                
                if (!folderNodes.has(folderId)) {
                    nodes.push({
                        id: folderId,
                        label: path.basename(folderId) || folderId,
                        type: 'folder',
                        metadata: { path: folderId }
                    });
                    folderNodes.add(folderId);
                }

                // Edge from folder to child (file or subfolder)
                edges.push({
                    id: `contains:${folderId}->${childPath}`,
                    source: folderId,
                    target: childPath,
                    type: 'inheritance' // Using inheritance type for visual distinction in hierarchy
                });

                childPath = folderId;
                const nextPath = path.dirname(currentPath);
                if (nextPath === currentPath) break;
                currentPath = nextPath;
            }

            // Symbol nodes
            for (const symbol of file.symbols) {
                const symbolId = `${normalizedPath}#${symbol.name}`;
                nodes.push({
                    id: symbolId,
                    label: symbol.name,
                    type: symbol.type === 'class' ? 'class' : 'function',
                    metadata: { ...symbol, filePath: normalizedPath }
                });
                
                edges.push({
                    id: `contains:${normalizedPath}->${symbolId}`,
                    source: normalizedPath,
                    target: symbolId,
                    type: 'inheritance'
                });
            }
        }

        // 2. Create edges based on imports
        for (const file of files) {
            const sourceNormalized = file.path.replace(/\\/g, '/');
            for (const importPath of file.imports) {
                const resolvedPath = this.resolveImport(sourceNormalized, importPath, files);
                if (resolvedPath) {
                    const targetNormalized = resolvedPath.replace(/\\/g, '/');
                    edges.push({
                        id: `import:${sourceNormalized}->${targetNormalized}`,
                        source: sourceNormalized,
                        target: targetNormalized,
                        type: 'import'
                    });
                }
            }
        }

        return { nodes, edges };
    }

    private resolveImport(sourceFile: string, importPath: string, allFiles: FileMetadata[]): string | null {
        if (importPath.startsWith('.')) {
            const absoluteImportPath = path.resolve(path.dirname(sourceFile), importPath).replace(/\\/g, '/');
            
            const candidates = [
                absoluteImportPath,
                absoluteImportPath + '.ts',
                absoluteImportPath + '.tsx',
                absoluteImportPath + '.js',
                absoluteImportPath + '.jsx',
                absoluteImportPath + '/index.ts',
                absoluteImportPath + '/index.js'
            ];

            for (const candidate of candidates) {
                const match = allFiles.find(f => f.path.replace(/\\/g, '/') === candidate);
                if (match) return match.path;
            }
        }
        return null;
    }
}
