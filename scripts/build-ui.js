const fs = require('fs');
const path = require('path');

// Read the bundled JS
const jsContent = fs.readFileSync(path.join(__dirname, '../dist/ui.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '../src/ui.css'), 'utf8');

// Create HTML with inlined CSS and JS
const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>${css}</style>
</head>
<body>
  <div id="root"></div>
  <script>${jsContent}</script>
</body>
</html>`;

// Write the final HTML
fs.writeFileSync(path.join(__dirname, '../dist/ui.html'), html);
console.log('UI built successfully!');
