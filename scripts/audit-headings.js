import fs from 'fs';
import path from 'path';
import { lintMarkdown } from '../js/linter.js';

let failed = false;

function findMarkdownFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file === 'node_modules' || file.startsWith('.')) continue;
    const filePath = path.resolve(dir, file);
    const stat = fs.statSync(filePath);
    if (stat && stat.isDirectory()) {
      results = results.concat(findMarkdownFiles(filePath));
    } else if (file.endsWith('.md')) {
      results.push(filePath);
    }
  }
  return results;
}

const mdFiles = findMarkdownFiles(process.cwd());

for (const file of mdFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  const issues = lintMarkdown(content);
  const headingIssues = issues.filter(i => i.id === 'structure-heading-hierarchy');
  
  if (headingIssues.length > 0) {
    failed = true;
    console.error(`Accessibility standard violated in ${path.relative(process.cwd(), file)}: Heading hierarchy incorrect.`);
    headingIssues.forEach(i => {
      console.error(`  Line ${i.line}, Col ${i.column}: ${i.message}`);
    });
  }
}

if (failed) {
  process.exit(1);
} else {
  console.log('No custom accessibility (heading hierarchy) violations found.');
}
