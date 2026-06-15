import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const distParsersDir = path.join(rootDir, 'dist', 'parsers');

if (!fs.existsSync(distParsersDir)) {
    fs.mkdirSync(distParsersDir, { recursive: true });
}

const parsers = [
    { pkg: 'web-tree-sitter', file: 'tree-sitter.wasm' },
    { pkg: 'tree-sitter-javascript', file: 'tree-sitter-javascript.wasm' },
    { pkg: 'tree-sitter-typescript', file: 'tree-sitter-typescript.wasm', sub: 'typescript' },
    { pkg: 'tree-sitter-typescript', file: 'tree-sitter-tsx.wasm', sub: 'tsx' }
];

parsers.forEach(p => {
    let sourcePath = path.join(rootDir, 'node_modules', p.pkg, p.file);
    if (p.sub) {
        sourcePath = path.join(rootDir, 'node_modules', p.pkg, p.sub, p.file);
    }
    
    if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, path.join(distParsersDir, p.file));
        console.log(`Copied ${p.file}`);
    } else {
        console.warn(`Warning: Could not find ${sourcePath}`);
    }
});
