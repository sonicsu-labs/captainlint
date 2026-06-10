/**
 * CaptainLint — main.js
 * Application entry point. Wires up the editor, linter, renderer, and UI.
 *
 * SECURITY: All DOM manipulation uses createElement/textContent — no innerHTML.
 */

import { lintMarkdown, applyFix, applyAllFixes } from './linter.js';
import { renderIssues, renderEmptyState, updateStats } from './ui.js';
import { renderMarkdownPreview } from './renderer.js';

// --- State ---
let currentIssues = [];
let debounceTimer = null;
const DEBOUNCE_MS = 300;

// --- DOM References ---
const editorTextarea = document.getElementById('editor-textarea');
const lineNumbers = document.getElementById('line-numbers');
const previewContent = document.getElementById('preview-content');
const issuesList = document.getElementById('issues-list');
const tabBtns = document.querySelectorAll('.tab-btn');
const tabPanels = document.querySelectorAll('.tab-panel');
const fixAllBtn = document.getElementById('fix-all-btn');
const copyFixedBtn = document.getElementById('copy-fixed-btn');

// --- Line Numbers ---
function updateLineNumbers() {
  const text = editorTextarea.value;
  const lineCount = text.split('\n').length;
  const fragment = document.createDocumentFragment();
  lineNumbers.replaceChildren();
  for (let i = 1; i <= lineCount; i++) {
    const lineDiv = document.createElement('div');
    lineDiv.className = 'line-number';
    lineDiv.textContent = i;
    fragment.appendChild(lineDiv);
  }
  lineNumbers.appendChild(fragment);
}

// --- Sync Scroll ---
function syncScroll() {
  lineNumbers.scrollTop = editorTextarea.scrollTop;
}

// --- Tab Switching ---
function switchTab(tabId) {
  tabBtns.forEach(btn => {
    if (btn.dataset.tab === tabId) {
      btn.classList.add('tab-btn--active');
    } else {
      btn.classList.remove('tab-btn--active');
    }
  });
  tabPanels.forEach(panel => {
    if (panel.id === 'panel-' + tabId) {
      panel.classList.add('tab-panel--active');
    } else {
      panel.classList.remove('tab-panel--active');
    }
  });
}

// --- Quick Fix Handler ---
function handleQuickFix(issue) {
  const text = editorTextarea.value;
  const fixedText = applyFix(text, issue);
  editorTextarea.value = fixedText;
  runLinter();
}

// --- Fix All Handler ---
function handleFixAll() {
  const fixableIssues = currentIssues.filter(i => i.fix !== null);
  if (fixableIssues.length === 0) return;
  const text = editorTextarea.value;
  const fixedText = applyAllFixes(text, fixableIssues);
  editorTextarea.value = fixedText;
  runLinter();
}

// --- Copy Fixed Markdown ---
function handleCopyFixed() {
  const fixableIssues = currentIssues.filter(i => i.fix !== null);
  let text = editorTextarea.value;
  if (fixableIssues.length > 0) {
    text = applyAllFixes(text, fixableIssues);
  }
  navigator.clipboard.writeText(text).then(() => {
    const originalText = copyFixedBtn.textContent;
    copyFixedBtn.textContent = '\u2713 Copied!';
    setTimeout(() => {
      copyFixedBtn.textContent = originalText;
    }, 2000);
  });
}

// --- Core Linter Pipeline ---
function runLinter() {
  const text = editorTextarea.value;

  // Update line numbers
  updateLineNumbers();

  // Render Markdown preview
  renderMarkdownPreview(text, previewContent);

  // Run linter
  if (text.trim().length === 0) {
    currentIssues = [];
    issuesList.replaceChildren();
    issuesList.appendChild(renderEmptyState(false));
    updateStats(currentIssues);
    updateFixAllButton();
    return;
  }

  currentIssues = lintMarkdown(text);

  // Render issues
  issuesList.replaceChildren();
  if (currentIssues.length === 0) {
    issuesList.appendChild(renderEmptyState(true));
  } else {
    const fragment = renderIssues(currentIssues, handleQuickFix);
    issuesList.appendChild(fragment);
  }

  // Update stats
  updateStats(currentIssues);
  updateFixAllButton();
}

// --- Fix All Button Visibility ---
function updateFixAllButton() {
  const fixable = currentIssues.filter(i => i.fix !== null).length;
  if (fixable > 0) {
    fixAllBtn.style.display = 'inline-flex';
    fixAllBtn.textContent = `Fix All (${fixable})`;
  } else {
    fixAllBtn.style.display = 'none';
  }
}

// --- Debounced Input Handler ---
function handleInput() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(runLinter, DEBOUNCE_MS);
  // Update line numbers immediately for responsiveness
  updateLineNumbers();
}

// --- Event Listeners ---
editorTextarea.addEventListener('input', handleInput);
editorTextarea.addEventListener('scroll', syncScroll);

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    switchTab(btn.dataset.tab);
  });
});

fixAllBtn.addEventListener('click', handleFixAll);
copyFixedBtn.addEventListener('click', handleCopyFixed);

// --- Sample Content ---
const sampleMarkdown = `# Getting Started with the API

This guide will help you get started with our api quickly.

## Installation

Just install the package using NodeJS and you're ready to go.
It's basically a simple wrapper around the K8S cluster management tools.

### Configuration

Obviously, you'll need to configure your Github credentials first.
Simply create a \`.env\` file with your javascript settings:

\`\`\`javascript
// This is a code block — "javascript" here should NOT be flagged
const api = require('github-api');
\`\`\`

Check out the full documentation at https://docs.example.com/getting-started

# Advanced Topics

### Deploying to Production

You can easily deploy using Typescript and Golang utilities.
The MacOS version requires additional setup.

Under the hood, our engine is killing it when processing these requests.

Visit https://deploy.example.com for more details.
`;

// --- Initialize ---
editorTextarea.value = sampleMarkdown;
runLinter();
