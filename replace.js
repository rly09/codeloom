const fs = require('fs');
const path = require('path');

const filesToUpdate = [
    'package.json',
    'README.md',
    'LICENSE',
    'extension/main.ts',
    'webview/src/App.tsx',
    'webview/index.html'
];

filesToUpdate.forEach(file => {
    const filePath = path.join(__dirname, file);
    if (fs.existsSync(filePath)) {
        let content = fs.readFileSync(filePath, 'utf8');
        // Replace CodeAtlas with CodeLoom
        content = content.replace(/CodeAtlas/g, 'CodeLoom');
        // Replace codeatlas with codeloom
        content = content.replace(/codeatlas/g, 'codeloom');
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Updated ${file}`);
    }
});
