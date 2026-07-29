const fs = require('fs');
const file = fs.readFileSync('src/pages/Delivery.jsx', 'utf8');
const lines = file.split('\n');
let depth = 0;
let firstZero = -1;
for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  // Simple brace counting (ignores strings/comments, but usually close enough for a rough check)
  for (let j=0; j < line.length; j++) {
    const char = line[j];
    // Very crude string ignore
    if (char === '{') depth++;
    if (char === '}') {
      depth--;
      if (depth === 0 && i > 50 && firstZero === -1) {
        firstZero = i;
        console.log('Hits zero at line ' + (i + 1) + ' col ' + j);
      }
    }
  }
}
console.log('Final depth: ' + depth);
