/**
 * CaptainLint — Rule definitions for documentation linting.
 * Pure functions, no DOM manipulation.
 */

/**
 * Returns the default set of linting rules.
 * Each rule has: id, category, pattern (RegExp), message, type, fix (string|null).
 * @returns {Array<{id: string, category: string, pattern: RegExp, message: string, type: string, fix: string|null}>}
 */
export function getDefaultRules() {
  return [
    // ─── Brand & Tech Terms (type: 'error') ───────────────────────────

    {
      id: 'brand-github',
      category: 'brand',
      pattern: /\bGithub\b/g,
      message: 'Use "GitHub" (capital H).',
      type: 'error',
      fix: 'GitHub',
    },
    {
      id: 'brand-javascript',
      category: 'brand',
      pattern: /\bjavascript\b/gi,
      message: 'Use "JavaScript" (capital J and S).',
      type: 'error',
      fix: 'JavaScript',
    },
    {
      id: 'brand-kubernetes',
      category: 'brand',
      pattern: /\b[Kk]8[Ss]\b/g,
      message: 'Use "Kubernetes" instead of the abbreviation "k8s".',
      type: 'error',
      fix: 'Kubernetes',
    },
    {
      id: 'brand-api',
      category: 'brand',
      pattern: /\bapi\b/g,
      message: 'Use "API" (all uppercase).',
      type: 'error',
      fix: 'API',
    },
    {
      id: 'brand-typescript',
      category: 'brand',
      pattern: /\bTypescript\b/g,
      message: 'Use "TypeScript" (capital S).',
      type: 'error',
      fix: 'TypeScript',
    },
    {
      id: 'brand-nodejs',
      category: 'brand',
      pattern: /\b[Nn]ode[Jj][Ss]\b/g,
      message: 'Use "Node.js" (with a dot and lowercase js).',
      type: 'error',
      fix: 'Node.js',
    },
    {
      id: 'brand-macos',
      category: 'brand',
      pattern: /\b[Mm]ac[Oo][Ss]\b/g,
      message: 'Use "macOS" (lowercase m, capital OS).',
      type: 'error',
      fix: 'macOS',
    },
    {
      id: 'brand-golang',
      category: 'brand',
      pattern: /\bGolang\b/g,
      message: 'Use "Go" instead of "Golang". "Golang" is not the official name.',
      type: 'error',
      fix: 'Go',
    },
    {
      id: 'brand-jules-v1',
      category: 'brand',
      pattern: /\bJules v1\b/gi,
      message: 'Use "Jules" instead of "Jules v1".',
      type: 'warning',
      fix: 'Jules',
    },
    {
      id: 'brand-google-labs',
      category: 'brand',
      pattern: /\bGoogle Labs\b/gi,
      message: 'Use current branding instead of "Google Labs".',
      type: 'warning',
      fix: 'Google',
    },
    {
      id: 'brand-dual-run',
      category: 'brand',
      pattern: /\b(?!(?:Dual-Run)\b)[Dd][Uu][Aa][Ll][- ]?[Rr][Uu][Nn]\b/g,
      message: 'Use correct casing: "Dual-Run".',
      type: 'warning',
      fix: 'Dual-Run',
    },
    {
      id: 'taxonomy-goals',
      category: 'taxonomy',
      pattern: /\bGoals\b/g,
      message: 'Use "Priorities" instead of "Goals".',
      type: 'warning',
      fix: 'Priorities',
    },

    // ─── Developer Empathy (type: 'warning') ──────────────────────────

    {
      id: 'empathy-just',
      category: 'empathy',
      pattern: /\bjust\b/gi,
      message:
        '"Just" implies the task is trivial. What feels simple to the author may be complex for the reader.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-simply',
      category: 'empathy',
      pattern: /\bsimply\b/gi,
      message:
        '"Simply" minimises effort. Remove it to keep instructions neutral and respectful of the reader\'s experience level.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-obviously',
      category: 'empathy',
      pattern: /\bobviously\b/gi,
      message:
        '"Obviously" can make readers feel inadequate if they don\'t find it obvious. State the fact directly instead.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-easily',
      category: 'empathy',
      pattern: /\beasily\b/gi,
      message:
        '"Easily" assumes a level of comfort the reader may not have. Describe the steps and let the reader judge the difficulty.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-basically',
      category: 'empathy',
      pattern: /\bbasically\b/gi,
      message:
        '"Basically" is filler that can sound dismissive. Remove it for clearer, more direct writing.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-clearly',
      category: 'empathy',
      pattern: /\bclearly\b/gi,
      message:
        '"Clearly" presumes the reader already understands. If it were clear, you wouldn\'t need to say it.',
      type: 'warning',
      fix: '',
    },
    {
      id: 'empathy-of-course',
      category: 'empathy',
      pattern: /\bof course\b/gi,
      message:
        '"Of course" assumes shared knowledge. Not every reader has the same background — state the information plainly.',
      type: 'warning',
      fix: '',
    },

    // ─── Formatting (type: 'info') ────────────────────────────────────

    {
      id: 'formatting-raw-url',
      category: 'formatting',
      pattern: /(?<!\]\()https?:\/\/[^\s)\]]+/g,
      message: 'Use Markdown link syntax: [Link Text](url)',
      type: 'info',
      fix: null,
    },
  ];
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
  let inCodeBlock = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) {
      continue;
    }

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
