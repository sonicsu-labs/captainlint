import fs from 'fs';
import path from 'path';

function getAllFiles(dirPath, arrayOfFiles) {
  const files = fs.readdirSync(dirPath);

  arrayOfFiles = arrayOfFiles || [];

  files.forEach(function(file) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== '.git' && file !== 'node_modules' && file !== 'dist') {
        arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
      }
    } else {
      arrayOfFiles.push(fullPath);
    }
  });

  return arrayOfFiles;
}

export function findPrivacyPolicyLink(repoPath = '.') {
  const files = getAllFiles(repoPath);

  // 1. Search for any file with 'privacy' in its name
  for (const file of files) {
    if (path.basename(file).toLowerCase().includes('privacy')) {
      const content = fs.readFileSync(file, 'utf8');
      const match = content.match(/https?:\/\/[^\s"'>)]+/);
      if (match) {
        return match[0];
      }
    }
  }

  // 2. Look inside files for 'privacy notice' or 'privacy policy' to find the link
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    
    // Look for a Markdown link like [Privacy Policy](url)
    const mdRegex = /\[[^\]]*(?:privacy\s+(?:notice|policy))[^\]]*\]\((https?:\/\/[^\s)]+)\)/i;
    const mdMatch = content.match(mdRegex);
    if (mdMatch) {
      return mdMatch[1];
    }
    
    // Look for an HTML link like <a href="url">Privacy Policy</a>
    const htmlRegex = /<a[^>]+href=["'](https?:\/\/[^"']+)["'][^>]*>[^<]*(?:privacy\s+(?:notice|policy))[^<]*<\/a>/i;
    const htmlMatch = content.match(htmlRegex);
    if (htmlMatch) {
      return htmlMatch[1];
    }
    
    // Fallback: if the file mentions privacy policy/notice, find the closest link after the mention
    const phraseIndex = content.toLowerCase().search(/privacy\s+(notice|policy)/);
    if (phraseIndex !== -1) {
      const substring = content.slice(phraseIndex);
      const linkMatch = substring.match(/https?:\/\/[^\s"'>)]+/);
      if (linkMatch) {
        return linkMatch[0];
      }
      // If no link after, try before
      const linkMatchAny = content.match(/https?:\/\/[^\s"'>)]+/);
      if (linkMatchAny) {
        return linkMatchAny[0];
      }
    }
  }

  return null;
}

export default findPrivacyPolicyLink;
