// Round 754: ChatGPT's GitHub reader failed on a 144 KB CHATGPT-NOTES.md. Its current task lives in CHATGPT-TASK.md, and both
// files stay small; older rounds go to CHATGPT-NOTES-ARCHIVE.md.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const root = path.join(__dirname, '..');
for (const [f, max] of [['CHATGPT-TASK.md', 20000], ['CHATGPT-NOTES.md', 40000]]) {
  const n = fs.statSync(path.join(root, f)).size;
  assert.ok(n <= max, `${f} is ${n} bytes; keep it under ${max} (move old rounds to CHATGPT-NOTES-ARCHIVE.md)`);
}
assert.ok(fs.existsSync(path.join(root, 'CHATGPT-NOTES-ARCHIVE.md')));
console.log('ChatGPT notes small enough');
