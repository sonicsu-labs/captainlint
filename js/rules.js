/**
 * CaptainLint — Rule definitions for documentation linting.
 * Pure functions, no DOM manipulation.
 */

import config from '../devrel-linter.json';

/**
 * Returns the default set of linting rules.
 * Each rule has: id, category, pattern (RegExp), message, type, fix (string|null).
 * @returns {Array<{id: string, category: string, pattern: RegExp, message: string, type: string, fix: string|null}>}
 */
export function getDefaultRules() {
  const rules = [];

  if (config.rules.brandTerms) {
    config.rules.brandTerms.forEach((bt, idx) => {
      rules.push({
        id: `brand-${idx}`,
        category: 'brand',
        pattern: new RegExp(bt.pattern, bt.flags || 'g'),
        message: bt.message,
        type: 'error',
        fix: bt.replacement
      });
    });
  }

  if (config.rules.empathyWords) {
    config.rules.empathyWords.forEach((ew, idx) => {
      rules.push({
        id: `empathy-${idx}`,
        category: 'empathy',
        pattern: new RegExp(`\\b${ew.word}\\b`, 'gi'),
        message: ew.message,
        type: 'warning',
        fix: ''
      });
    });
  }

  if (config.rules.idioms) {
    config.rules.idioms.forEach((idm, idx) => {
      rules.push({
        id: `idiom-${idx}`,
        category: 'idiom',
        pattern: new RegExp(`\\b${idm.idiom}\\b`, 'gi'),
        message: `The idiom "${idm.idiom}" may be unclear to a global audience.`,
        meaning: idm.meaning,
        alternatives: idm.alternative_phrases,
        type: 'warning',
        fix: null
      });
    });
  }

  if (config.rules.rawUrlCheck) {
     rules.push({
      id: 'formatting-raw-url',
      category: 'formatting',
      pattern: /(?<!\]\()https?:\/\/[^\s)\]]+/g,
      message: 'Use Markdown link syntax: [Link Text](url)',
      type: 'info',
      fix: null,
    });
  }

  return rules;
}

/**
 * Checks that markdown heading hierarchy is correct.
 * Flags H3+ headings that appear after H1 without an intervening H2.
 *
 * @param {string} text - The original (unstripped) markdown text.
 * @returns {Array<{line: number, message: string, type: string, category: string, id: string}>}
 */
export function checkHeadingHierarchy(text) {
  const issues = [];
  const lines = text.split('\n');

  let hasH1 = false;
  let hasH2 = false;

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(#{1,6})\s/);
    if (!match) {
      continue;
    }

    const level = match[1].length;

    if (level === 1) {
      hasH1 = true;
      hasH2 = false; // reset — new section under H1
    } else if (level === 2) {
      hasH2 = true;
    } else if (level >= 3 && hasH1 && !hasH2) {
      issues.push({
        line: i + 1,
        message: `H${level} found after H1 without an intervening H2. Consider adding an H2 to maintain heading hierarchy.`,
        type: 'warning',
        category: 'structure',
        id: 'structure-heading-hierarchy',
      });
    }
  }

  return issues;
}
