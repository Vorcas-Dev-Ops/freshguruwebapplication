const parser = require('@babel/parser');
const fs = require('fs');

const code = fs.readFileSync('src/pages/Delivery.jsx', 'utf8');

try {
  parser.parse(code, {
    sourceType: 'module',
    plugins: ['jsx']
  });
  console.log('Parsed successfully');
} catch (err) {
  console.error(err.message);
  const line = err.loc.line;
  const lines = code.split('\n');
  for (let i = Math.max(0, line - 5); i <= Math.min(lines.length - 1, line + 5); i++) {
    console.log(`${i === line - 1 ? '>' : ' '} ${i + 1}: ${lines[i]}`);
  }
}
