/**
 * CaptainLint — Rule definitions for documentation linting.
 * Pure functions, no DOM manipulation.
 */

/**
 * Returns the default set of linting rules.
 * Each rule has: id, category, pattern (RegExp), message, priority, fix (string|null).
 * @returns {Array<{id: string, category: string, pattern: RegExp, message: string, priority: string, fix: string|null}>}
 */
export function getDefaultRules() {
  return [
    // ─── Brand & Tech Terms (priority: 'high') ───────────────────────────

    {
      id: 'brand-github',
      category: 'brand',
      pattern: /\bGithub\b/g,
      message: 'Use "GitHub" (capital H).',
      priority: 'high',
      fix: 'GitHub',
    },
    {
      id: 'brand-javascript',
      category: 'brand',
      pattern: /\bjavascript\b/gi,
      message: 'Use "JavaScript" (capital J and S).',
      priority: 'high',
      fix: 'JavaScript',
    },
    {
      id: 'brand-kubernetes',
      category: 'brand',
      pattern: /\b[Kk]8[Ss]\b/g,
      message: 'Use "Kubernetes" instead of the abbreviation "k8s".',
      priority: 'high',
      fix: 'Kubernetes',
    },
    {
      id: 'brand-api',
      category: 'brand',
      pattern: /\bapi\b/g,
      message: 'Use "API" (all uppercase).',
      priority: 'high',
      fix: 'API',
    },
    {
      id: 'brand-typescript',
      category: 'brand',
      pattern: /\bTypescript\b/g,
      message: 'Use "TypeScript" (capital S).',
      priority: 'high',
      fix: 'TypeScript',
    },
    {
      id: 'brand-nodejs',
      category: 'brand',
      pattern: /\b[Nn]ode[Jj][Ss]\b/g,
      message: 'Use "Node.js" (with a dot and lowercase js).',
      priority: 'high',
      fix: 'Node.js',
    },
    {
      id: 'brand-macos',
      category: 'brand',
      pattern: /\b[Mm]ac[Oo][Ss]\b/g,
      message: 'Use "macOS" (lowercase m, capital OS).',
      priority: 'high',
      fix: 'macOS',
    },
    {
      id: 'brand-golang',
      category: 'brand',
      pattern: /\bGolang\b/g,
      message: 'Use "Go" instead of "Golang". "Golang" is not the official name.',
      priority: 'high',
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

    // ─── Developer Empathy (priority: 'medium') ──────────────────────────

    {
      id: 'empathy-just',
      category: 'empathy',
      pattern: /\bjust\b/gi,
      message:
        '"Just" implies the task is trivial. What feels simple to the author may be complex for the reader.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-simply',
      category: 'empathy',
      pattern: /\bsimply\b/gi,
      message:
        '"Simply" minimises effort. Remove it to keep instructions neutral and respectful of the reader\'s experience level.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-obviously',
      category: 'empathy',
      pattern: /\bobviously\b/gi,
      message:
        '"Obviously" can make readers feel inadequate if they don\'t find it obvious. State the fact directly instead.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-easily',
      category: 'empathy',
      pattern: /\beasily\b/gi,
      message:
        '"Easily" assumes a level of comfort the reader may not have. Describe the steps and let the reader judge the difficulty.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-basically',
      category: 'empathy',
      pattern: /\bbasically\b/gi,
      message:
        '"Basically" is filler that can sound dismissive. Remove it for clearer, more direct writing.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-clearly',
      category: 'empathy',
      pattern: /\bclearly\b/gi,
      message:
        '"Clearly" presumes the reader already understands. If it were clear, you wouldn\'t need to say it.',
      priority: 'medium',
      fix: '',
    },
    {
      id: 'empathy-of-course',
      category: 'empathy',
      pattern: /\bof course\b/gi,
      message:
        '"Of course" assumes shared knowledge. Not every reader has the same background — state the information plainly.',
      priority: 'medium',
      fix: '',
    },

    // ─── Formatting (priority: 'low') ────────────────────────────────────

    {
      id: 'formatting-raw-url',
      category: 'formatting',
      pattern: /(?<!\]\()https?:\/\/[^\s)\]]+/g,
      message: 'Use Markdown link syntax: [Link Text](url)',
      priority: 'low',
      fix: null,
    },
  ];
}

/**
 * Checks that markdown heading hierarchy is correct.
 * Flags H3+ headings that appear after H1 without an intervening H2.
 *
 * @param {string} text - The original (unstripped) markdown text.
 * @returns {Array<{line: number, message: string, priority: string, category: string, id: string}>}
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
        priority: 'medium',
        category: 'structure',
        id: 'structure-heading-hierarchy',
      });
    }
  }

  return issues;
}

/**
 * Validates the messaging payload to ensure it conforms to the unified internal engine format (v2).
 * Rejects payloads with 'goal' keys and requires 'priority'.
 * 
 * @param {Object} payload 
 * @throws {Error} If 'goal' is present or 'priority' is missing.
 */
export function validateProtocolSchema(payload) {
  let hasPriority = false;

  function walk(node) {
    if (Array.isArray(node)) {
      node.forEach(walk);
    } else if (node !== null && typeof node === 'object') {
      if ('goal' in node) {
        throw new Error("Invalid schema: 'goal' is not supported. Use 'priority' instead.");
      }
      if ('priority' in node) {
        hasPriority = true;
      }
      for (const key in node) {
        if (Object.prototype.hasOwnProperty.call(node, key)) {
          walk(node[key]);
        }
      }
    }
  }

  if (payload) {
    walk(payload);
    // If it's a rule object, it must have priority. But maybe the payload is a wrapper.
    // We'll just check if 'priority' was found anywhere, or require it at the root if it's a single object.
    if (!hasPriority && typeof payload === 'object' && !Array.isArray(payload)) {
      if (!('priority' in payload)) {
        throw new Error("Invalid schema: 'priority' is a required field.");
      }
    }
  }
}

/**
 * One-time migration utility to convert external rule configurations (v1) to unified internal engine format (v2).
 * Replaces 'goal' with 'priority'.
 * 
 * @param {Object} config - The v1 configuration object.
 * @returns {Object} The migrated v2 configuration object.
 */
export function migrateRuleConfiguration(config) {
  if (!config || typeof config !== 'object') return config;
  
  // Deep clone to avoid mutating the original
  const v2Config = JSON.parse(JSON.stringify(config));
  
  function migrateNode(node) {
    if (Array.isArray(node)) {
      node.forEach(migrateNode);
    } else if (node !== null && typeof node === 'object') {
      if ('goal' in node) {
        node.priority = node.goal;
        delete node.goal;
      }
      if ('type' in node) {
        if (!('priority' in node)) node.priority = node.type;
        delete node.type;
      }
      if (node.priority === 'error') node.priority = 'high';
      if (node.priority === 'warning') node.priority = 'medium';
      if (node.priority === 'info') node.priority = 'low';
      for (const key in node) {
        if (Object.prototype.hasOwnProperty.call(node, key)) {
          migrateNode(node[key]);
        }
      }
    }
  }
  
  migrateNode(v2Config);
  return v2Config;
}
