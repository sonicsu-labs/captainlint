/**
 * CaptainLint — Markdown linter engine.
 * Pure functions, no DOM manipulation.
 */

import nlp from 'compromise';
import { getDefaultRules, checkHeadingHierarchy } from './rules.js';

/**
 * Strips fenced code blocks from text, replacing each line with an empty line
 * to preserve line numbering.
 *
 * @param {string} text
 * @returns {string}
 */
function stripFencedCodeBlocks(text) {
  // Matches ``` or ~~~ fenced blocks (with optional language identifier)
  return text.replace(/^(`{3,}|~{3,}).*\n([\s\S]*?)^\1\s*$/gm, (match) => {
    const lineCount = match.split('\n').length;
    return '\n'.repeat(lineCount - 1);
  });
}

/**
 * Strips inline code spans, replacing each with spaces of the same length
 * to preserve column positions.
 *
 * @param {string} text
 * @returns {string}
 */
function stripInlineCode(text) {
  return text.replace(/`[^`\n]+`/g, (match) => ' '.repeat(match.length));
}

/**
 * Computes the 1-based line and column for a given character offset in text.
 *
 * @param {string} text
 * @param {number} offset - 0-based character index.
 * @returns {{line: number, column: number}}
 */
function getLineAndColumn(text, offset) {
  let line = 1;
  let lastNewline = -1;

  for (let i = 0; i < offset; i++) {
    if (text[i] === '\n') {
      line++;
      lastNewline = i;
    }
  }

  return { line, column: offset - lastNewline };
}

/**
 * Lints markdown text against the default (or custom) rules.
 *
 * 1. Strips fenced code blocks (preserves line numbers via empty lines).
 * 2. Strips inline code spans (preserves column positions via equal-length spaces).
 * 3. Runs every regex rule against the stripped text.
 * 4. Runs heading-hierarchy check against the ORIGINAL text.
 * 5. Returns issues sorted by line, then column.
 *
 * @param {string} text - The raw markdown source.
 * @param {Array|null} customRules - Optional replacement rule set.
 * @returns {Array<{id: string, category: string, line: number, column: number, length: number, match: string, message: string, type: string, fix: string|null}>}
 */
export function lintMarkdown(text, customRules = null) {
  const rules = customRules ?? getDefaultRules();

  // --- Strip code regions to avoid false positives ---
  let stripped = stripFencedCodeBlocks(text);
  stripped = stripInlineCode(stripped);

  const issues = [];

  // --- Regex-based rules ---
  for (const rule of rules) {
    // Reset lastIndex for global regexes reused across calls
    rule.pattern.lastIndex = 0;

    let m;
    while ((m = rule.pattern.exec(stripped)) !== null) {
      const { line, column } = getLineAndColumn(stripped, m.index);

      issues.push({
        id: rule.id,
        category: rule.category,
        line,
        column,
        length: m[0].length,
        match: m[0],
        message: rule.message,
        type: rule.type,
        fix: rule.fix,
      });

      // Guard against zero-length matches causing infinite loops
      if (m[0].length === 0) {
        rule.pattern.lastIndex++;
      }
    }
  }

  // --- Structural checks (run on original text) ---
  const headingIssues = checkHeadingHierarchy(text);
  for (const h of headingIssues) {
    issues.push({
      id: h.id,
      category: h.category,
      line: h.line,
      column: 1,
      length: 0,
      match: '',
      message: h.message,
      type: h.type,
      fix: null,
    });
  }

  // --- NLP Tone Analysis (run on stripped text) ---
  const doc = nlp(stripped);
  
  // 1. Exclusionary/Gatekeeping language
  const exclusionaryMatches = doc.match('(any|every|a)? competent #Noun').out('offsets');
  for (const match of exclusionaryMatches) {
    const { line, column } = getLineAndColumn(stripped, match.offset.start);
    issues.push({
      id: 'empathy-exclusionary',
      category: 'empathy',
      line,
      column,
      length: match.offset.length,
      match: match.text,
      message: 'This phrasing assumes a baseline of competence that can feel exclusionary. Focus on actionable steps instead of developer prerequisites.',
      type: 'warning',
      fix: null,
    });
  }

  // 2. Imperative Tone
  const imperativeMatches = doc.verbs().isImperative().out('offsets');
  for (const match of imperativeMatches) {
    const { line, column } = getLineAndColumn(stripped, match.offset.start);
    issues.push({
      id: 'empathy-imperative',
      category: 'empathy',
      line,
      column,
      length: match.offset.length,
      match: match.text,
      message: 'This imperative verb can sound demanding or overly authoritative. Consider using a more collaborative or descriptive phrasing if appropriate.',
      type: 'warning',
      fix: null,
    });
  }

  // --- Sort by line, then column ---
  issues.sort((a, b) => a.line - b.line || a.column - b.column);

  return issues;
}

/**
 * Applies a single fix to the text at the correct position.
 * For empathy fixes (empty-string replacement), also cleans up resulting
 * double spaces.
 *
 * @param {string} text - The original markdown text.
 * @param {{line: number, column: number, length: number, fix: string|null}} issue
 * @returns {string} The text with the fix applied.
 */
export function applyFix(text, issue) {
  if (issue.fix === null || issue.fix === undefined) {
    return text;
  }

  // Convert 1-based line/column to a 0-based character offset
  const lines = text.split('\n');
  let offset = 0;
  for (let i = 0; i < issue.line - 1; i++) {
    offset += lines[i].length + 1; // +1 for the newline character
  }
  offset += issue.column - 1;

  const before = text.slice(0, offset);
  const after = text.slice(offset + issue.length);
  let result = before + issue.fix + after;

  // For empathy fixes (deletion), clean up double spaces
  if (issue.fix === '') {
    result = result.replace(/ {2,}/g, ' ');
    // Also trim any leading space that ends up at the start of a word
    // after deletion (e.g., "You just need" → "You  need" → "You need")
  }

  return result;
}

/**
 * Applies all fixable issues from end-to-beginning to avoid offset shifting.
 *
 * @param {string} text - The original markdown text.
 * @param {Array<{line: number, column: number, length: number, fix: string|null}>} issues
 * @returns {string}
 */
export function applyAllFixes(text, issues) {
  // Filter to only fixable issues and sort from last to first
  const fixable = issues
    .filter((issue) => issue.fix !== null && issue.fix !== undefined)
    .sort((a, b) => {
      if (b.line !== a.line) {
        return b.line - a.line;
      }
      return b.column - a.column;
    });

  let result = text;
  for (const issue of fixable) {
    result = applyFix(result, issue);
  }

  return result;
}
