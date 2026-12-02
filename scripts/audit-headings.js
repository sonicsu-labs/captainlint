import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkHeadingHierarchy } from '../js/rules.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function getMarkdownFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    if (file === 'node_modules' || file.startsWith('.')) continue;
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getMarkdownFiles(filePath, fileList);
    } else if (file.endsWith('.md')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const markdownFiles = getMarkdownFiles(rootDir);
let hasErrors = false;

for (const file of markdownFiles) {
  const text = fs.readFileSync(file, 'utf-8');
  const issues = checkHeadingHierarchy(text);
  if (issues.length > 0) {
    console.error(`Heading hierarchy violations found in ${path.relative(rootDir, file)}:`);
    for (const issue of issues) {
      console.error(`- Line ${issue.line}: ${issue.message}`);
    }
    hasErrors = true;
  }
}

if (hasErrors) {
  process.exit(1);
} else {
  console.log('Heading hierarchy check passed.');
}
