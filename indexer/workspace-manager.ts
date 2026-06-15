import { TreeSitterAnalyzer, FileMetadata } from '../analyzers/tree-sitter-analyzer';

export interface FileSystem {
    readFile(path: string): Promise<string>;
    exists(path: string): Promise<boolean>;
}

export class WorkspaceManager {
    private analyzer: TreeSitterAnalyzer;
    private cache: Map<string, FileMetadata> = new Map();
    private fs: FileSystem;

    constructor(analyzer: TreeSitterAnalyzer, fs: FileSystem) {
        this.analyzer = analyzer;
        this.fs = fs;
    }

    async scanFiles(filePaths: string[]): Promise<FileMetadata[]> {
        console.log(`CodeAtlas: WorkspaceManager starting scan of ${filePaths.length} files`);
        const results: FileMetadata[] = [];

        for (const filePath of filePaths) {
            const normalizedPath = filePath.replace(/\\/g, '/');
            try {
                const content = await this.fs.readFile(filePath);
                const metadata = await this.analyzer.analyzeFile(normalizedPath, content);
                
                this.cache.set(normalizedPath, metadata);
                results.push(metadata);
            } catch (error) {
                console.error(`CodeAtlas: Failed to analyze file: ${normalizedPath}`, error);
            }
        }

        console.log(`CodeAtlas: Scan complete. Cache now contains ${this.cache.size} entries.`);
        return results;
    }

    getFileMetadata(filePath: string): FileMetadata | undefined {
        const normalizedPath = filePath.replace(/\\/g, '/');
        return this.cache.get(normalizedPath);
    }

    getAllMetadata(): FileMetadata[] {
        const metadata = Array.from(this.cache.values());
        console.log(`CodeAtlas: Returning ${metadata.length} metadata entries from cache`);
        return metadata;
    }

    invalidateCache(filePath: string) {
        this.cache.delete(filePath);
    }
}
