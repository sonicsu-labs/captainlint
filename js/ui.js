/**
 * @fileoverview CaptainLint UI Module — DOM construction utilities.
 *
 * SECURITY: This module NEVER uses innerHTML, outerHTML, document.write,
 * or insertAdjacentHTML. All DOM construction uses createElement,
 * textContent, setAttribute, and appendChild exclusively.
 *
 * @module ui
 */

/**
 * Severity labels mapped to their display strings.
 * @enum {string}
 */
const SEVERITY_LABELS = {
  error: 'ERROR',
  warning: 'WARNING',
  info: 'INFO',
};

/**
 * Maximum character length for matched-text display before truncation.
 * @const {number}
 */
const MAX_MATCH_LENGTH = 50;

/**
 * Stagger delay (ms) between successive issue-card animations.
 * @const {number}
 */
const ANIMATION_STAGGER_MS = 50;

/**
 * Truncate a string to a maximum length, appending an ellipsis if needed.
 *
 * @param {string} text - The text to truncate.
 * @param {number} maxLength - Maximum allowed length.
 * @returns {string} The (possibly truncated) text.
 */
function truncate(text, maxLength) {
  if (typeof text !== 'string') return '';
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '\u2026'; // ellipsis character
}

/**
 * Build a single issue card element.
 *
 * @param {Object} issue - The lint issue descriptor.
 * @param {string} issue.type - Severity: 'error' | 'warning' | 'info'.
 * @param {number} issue.line - 1-based line number.
 * @param {string} issue.category - Rule category label.
 * @param {string} issue.message - Human-readable issue message.
 * @param {string} [issue.match] - The matched text snippet.
 * @param {Object|null} [issue.fix] - Quick-fix descriptor (null = no fix).
 * @param {string} [issue.fix.type] - Fix type, e.g. 'replace' or 'remove'.
 * @param {number} index - Positional index for stagger animation.
 * @param {Function} onQuickFix - Callback invoked with the issue when the
 *     quick-fix button is clicked.
 * @returns {HTMLDivElement} The constructed card element.
 */
function buildIssueCard(issue, index, onQuickFix) {
  // Root card
  const card = document.createElement('div');
  card.classList.add('issue-card', `issue-card--${issue.type}`);
  card.setAttribute('data-issue-index', String(index));
  card.style.animationDelay = index * ANIMATION_STAGGER_MS + 'ms';

  // --- Header ---
  const header = document.createElement('div');
  header.classList.add('issue-card-header');

  const severity = document.createElement('span');
  severity.classList.add('issue-severity', `issue-severity--${issue.type}`);
  severity.textContent = SEVERITY_LABELS[issue.type] || issue.type.toUpperCase();

  const lineSpan = document.createElement('span');
  lineSpan.classList.add('issue-line');
  lineSpan.textContent = `Line ${issue.line}`;

  const category = document.createElement('span');
  category.classList.add('issue-category');
  category.textContent = issue.category || '';

  header.appendChild(severity);
  header.appendChild(lineSpan);
  header.appendChild(category);

  // --- Message ---
  const message = document.createElement('p');
  message.classList.add('issue-message');
  message.textContent = issue.message || '';

  if (issue.meaning) {
    const tooltipIcon = document.createElement('span');
    tooltipIcon.classList.add('issue-tooltip');
    tooltipIcon.textContent = ' \u2139\uFE0F'; // info emoji
    tooltipIcon.setAttribute('data-tooltip', issue.meaning);
    tooltipIcon.style.cursor = 'help';
    message.appendChild(tooltipIcon);
  }

  // --- Matched text ---
  const matchDiv = document.createElement('div');
  matchDiv.classList.add('issue-match');
  matchDiv.textContent = issue.match
    ? `"${truncate(issue.match, MAX_MATCH_LENGTH)}"`
    : '';

  card.appendChild(header);
  card.appendChild(message);
  card.appendChild(matchDiv);

  // --- Quick-fix button (only when a fix is available) ---
  if (issue.alternatives && issue.alternatives.length > 0) {
    const altContainer = document.createElement('div');
    altContainer.classList.add('issue-alternatives');
    altContainer.style.display = 'flex';
    altContainer.style.gap = 'var(--space-2)';
    altContainer.style.flexWrap = 'wrap';
    altContainer.style.marginTop = 'var(--space-2)';

    issue.alternatives.forEach(alt => {
      const btn = document.createElement('button');
      btn.classList.add('quick-fix-btn');
      btn.textContent = alt;
      btn.addEventListener('click', () => {
        if (typeof onQuickFix === 'function') {
          onQuickFix({ ...issue, fix: alt, length: issue.length });
        }
      });
      altContainer.appendChild(btn);
    });
    card.appendChild(altContainer);
  } else if (issue.fix !== null && issue.fix !== undefined) {
    const btn = document.createElement('button');
    btn.classList.add('quick-fix-btn');
    btn.textContent = issue.fix === '' ? 'Remove' : 'Quick Fix';
    btn.addEventListener('click', () => {
      if (typeof onQuickFix === 'function') {
        onQuickFix(issue);
      }
    });
    card.appendChild(btn);
  }

  return card;
}

/**
 * Render an array of lint issues into a DocumentFragment of issue cards.
 *
 * @param {Array<Object>} issues - Array of issue descriptors.
 * @param {Function} onQuickFix - Callback invoked with the issue when the
 *     user clicks the quick-fix button.
 * @returns {DocumentFragment} A fragment containing all issue card elements.
 */
export function renderIssues(issues, onQuickFix) {
  const fragment = document.createDocumentFragment();

  if (!Array.isArray(issues)) return fragment;

  for (let i = 0; i < issues.length; i++) {
    const card = buildIssueCard(issues[i], i, onQuickFix);
    fragment.appendChild(card);
  }

  return fragment;
}

/**
 * Render an empty-state placeholder when there are no issues to display.
 *
 * @param {boolean} hasText - Whether the editor currently contains text.
 * @returns {HTMLDivElement} The empty-state element.
 */
export function renderEmptyState(hasText) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('empty-state');

  const emoji = document.createElement('span');
  emoji.classList.add('empty-state-emoji');

  const text = document.createElement('p');

  if (hasText) {
    emoji.textContent = '\u2705'; // ✅ checkmark
    text.textContent = 'No issues found — your docs look great!';
  } else {
    emoji.textContent = '\uD83D\uDCCB'; // 📋 clipboard
    text.textContent = 'Paste your Markdown in the editor to get started';
  }

  wrapper.appendChild(emoji);
  wrapper.appendChild(text);
  return wrapper;
}

/**
 * Update the stats bar with issue counts and apply a pulse animation
 * to any counter whose value is greater than zero.
 *
 * @param {Array<Object>} issues - Array of issue descriptors. Each must have
 *     a `type` property of 'error', 'warning', or 'info'.
 */
export function updateStats(issues) {
  const counts = { error: 0, warning: 0, info: 0 };

  if (Array.isArray(issues)) {
    for (const issue of issues) {
      if (issue && issue.type in counts) {
        counts[issue.type]++;
      }
    }
  }

  const mapping = [
    { id: 'stat-errors', key: 'error' },
    { id: 'stat-warnings', key: 'warning' },
    { id: 'stat-info', key: 'info' },
  ];

  for (const { id, key } of mapping) {
    const el = document.getElementById(id);
    if (!el) continue;

    el.textContent = String(counts[key]);

    // Toggle pulse animation based on count
    if (counts[key] > 0) {
      el.classList.add('pulse');
    } else {
      el.classList.remove('pulse');
    }
  }
}
