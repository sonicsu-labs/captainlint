/**
 * @fileoverview CaptainLint Markdown Renderer — lightweight, dependency-free
 * Markdown-to-DOM converter.
 *
 * SECURITY: This module NEVER uses innerHTML, outerHTML, document.write,
 * or insertAdjacentHTML. All DOM construction uses createElement,
 * textContent, setAttribute, and appendChild exclusively.
 *
 * Supported syntax:
 *   Headings (#–######), fenced code blocks, inline code, bold (**),
 *   italic (*), links, images, unordered lists (- / *), ordered lists (1.),
 *   blockquotes (>), horizontal rules (--- / ***), paragraphs, blank lines.
 *
 * @module renderer
 */

// ---------------------------------------------------------------------------
// URL validation
// ---------------------------------------------------------------------------

/**
 * Validate that a string is an absolute HTTP(S) URL.
 *
 * @param {string} url - The candidate URL string.
 * @returns {boolean} `true` when the URL is valid and uses http/https.
 */
function isValidUrl(url) {
  try {
    const p = new URL(url);
    return p.protocol === 'http:' || p.protocol === 'https:';
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Inline formatting
// ---------------------------------------------------------------------------

/**
 * Parse inline Markdown formatting and return a DocumentFragment.
 *
 * Handles (in order of precedence):
 *   1. Inline code (`` ` ``)
 *   2. Images (`![alt](url)`)
 *   3. Links (`[text](url)`)
 *   4. Bold (`**text**`)
 *   5. Italic (`*text*`)
 *
 * Unrecognised text is emitted as plain text nodes.
 *
 * @param {string} text - Raw inline Markdown text.
 * @returns {DocumentFragment} The rendered inline content.
 */
function parseInlineFormatting(text) {
  const fragment = document.createDocumentFragment();

  if (typeof text !== 'string' || text.length === 0) {
    return fragment;
  }

  // Combined regex — order matters: code > image > link > bold > italic
  const inlineRegex =
    /(`([^`]+?)`)|!\[([^\]]*?)\]\(([^)]+?)\)|\[([^\]]*?)\]\(([^)]+?)\)|(\*\*(.+?)\*\*)|(\*(.+?)\*)/g;

  let lastIndex = 0;
  let match;

  while ((match = inlineRegex.exec(text)) !== null) {
    // Emit any text preceding this match as a plain text node
    if (match.index > lastIndex) {
      fragment.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index)),
      );
    }

    if (match[1] !== undefined) {
      // --- Inline code ---
      const code = document.createElement('code');
      code.textContent = match[2];
      fragment.appendChild(code);
    } else if (match[3] !== undefined || match[4] !== undefined) {
      // --- Image ---
      const altText = match[3] || '';
      const src = match[4] || '';
      if (isValidUrl(src)) {
        const img = document.createElement('img');
        img.setAttribute('src', src);
        img.setAttribute('alt', altText);
        fragment.appendChild(img);
      } else {
        // Invalid URL — render as plain text for safety
        fragment.appendChild(document.createTextNode(match[0]));
      }
    } else if (match[5] !== undefined) {
      // --- Link ---
      const linkText = match[5];
      const href = match[6] || '';
      if (isValidUrl(href)) {
        const a = document.createElement('a');
        a.setAttribute('href', href);
        a.setAttribute('rel', 'noopener noreferrer');
        a.setAttribute('target', '_blank');
        // Recursively parse inline formatting within link text
        a.appendChild(parseInlineFormatting(linkText));
        fragment.appendChild(a);
      } else {
        // Invalid URL — render as plain text for safety
        fragment.appendChild(document.createTextNode(match[0]));
      }
    } else if (match[7] !== undefined) {
      // --- Bold ---
      const strong = document.createElement('strong');
      strong.appendChild(parseInlineFormatting(match[8]));
      fragment.appendChild(strong);
    } else if (match[9] !== undefined) {
      // --- Italic ---
      const em = document.createElement('em');
      em.appendChild(parseInlineFormatting(match[10]));
      fragment.appendChild(em);
    }

    lastIndex = match.index + match[0].length;
  }

  // Trailing text after the last match
  if (lastIndex < text.length) {
    fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
  }

  return fragment;
}

// ---------------------------------------------------------------------------
// Block-level parsing helpers
// ---------------------------------------------------------------------------

/** @const {RegExp} Heading pattern (#–######). */
const HEADING_RE = /^(#{1,6})\s+(.*)$/;

/** @const {RegExp} Fenced code block delimiter. */
const FENCE_RE = /^```(\w*)$/;

/** @const {RegExp} Unordered list item (- or *). */
const UL_RE = /^[-*]\s+(.*)$/;

/** @const {RegExp} Ordered list item (1.). */
const OL_RE = /^(\d+)\.\s+(.*)$/;

/** @const {RegExp} Blockquote (>). */
const BLOCKQUOTE_RE = /^>\s?(.*)$/;

/** @const {RegExp} Horizontal rule (--- or ***). */
const HR_RE = /^(?:---+|\*\*\*+)$/;

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

/**
 * Render Markdown text into DOM nodes inside the given container element.
 *
 * The container is cleared (via `replaceChildren()`) before rendering.
 *
 * @param {string} markdownText - Raw Markdown source.
 * @param {HTMLElement} containerElement - Target container to populate.
 */
export function renderMarkdownPreview(markdownText, containerElement) {
  if (!(containerElement instanceof HTMLElement)) {
    throw new TypeError(
      'renderMarkdownPreview: containerElement must be an HTMLElement',
    );
  }

  // Clear existing content safely
  containerElement.replaceChildren();

  if (typeof markdownText !== 'string' || markdownText.length === 0) {
    return;
  }

  const lines = markdownText.split('\n');
  const fragment = document.createDocumentFragment();

  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // --- Blank line ---
    if (line.trim() === '') {
      const br = document.createElement('br');
      fragment.appendChild(br);
      i++;
      continue;
    }

    // --- Horizontal rule ---
    if (HR_RE.test(line.trim())) {
      fragment.appendChild(document.createElement('hr'));
      i++;
      continue;
    }

    // --- Heading ---
    const headingMatch = line.match(HEADING_RE);
    if (headingMatch) {
      const level = headingMatch[1].length; // 1–6
      const heading = document.createElement(`h${level}`);
      heading.appendChild(parseInlineFormatting(headingMatch[2]));
      fragment.appendChild(heading);
      i++;
      continue;
    }

    // --- Fenced code block ---
    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      const lang = fenceMatch[1] || '';
      const codeLines = [];
      i++; // skip opening fence
      while (i < lines.length && !FENCE_RE.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      // Skip closing fence if present
      if (i < lines.length) i++;

      const pre = document.createElement('pre');
      const code = document.createElement('code');
      if (lang) {
        code.setAttribute('data-language', lang);
      }
      code.textContent = codeLines.join('\n');
      pre.appendChild(code);
      fragment.appendChild(pre);
      continue;
    }

    // --- Blockquote (multi-line) ---
    const bqMatch = line.match(BLOCKQUOTE_RE);
    if (bqMatch) {
      const bq = document.createElement('blockquote');
      const bqLines = [];
      while (i < lines.length) {
        const bqm = lines[i].match(BLOCKQUOTE_RE);
        if (!bqm) break;
        bqLines.push(bqm[1]);
        i++;
      }
      const p = document.createElement('p');
      p.appendChild(parseInlineFormatting(bqLines.join(' ')));
      bq.appendChild(p);
      fragment.appendChild(bq);
      continue;
    }

    // --- Unordered list ---
    const ulMatch = line.match(UL_RE);
    if (ulMatch) {
      const ul = document.createElement('ul');
      while (i < lines.length) {
        const ulm = lines[i].match(UL_RE);
        if (!ulm) break;
        const li = document.createElement('li');
        li.appendChild(parseInlineFormatting(ulm[1]));
        ul.appendChild(li);
        i++;
      }
      fragment.appendChild(ul);
      continue;
    }

    // --- Ordered list ---
    const olMatch = line.match(OL_RE);
    if (olMatch) {
      const ol = document.createElement('ol');
      while (i < lines.length) {
        const olm = lines[i].match(OL_RE);
        if (!olm) break;
        const li = document.createElement('li');
        li.appendChild(parseInlineFormatting(olm[2]));
        ol.appendChild(li);
        i++;
      }
      fragment.appendChild(ol);
      continue;
    }

    // --- Paragraph (default) ---
    const p = document.createElement('p');
    p.appendChild(parseInlineFormatting(line));
    fragment.appendChild(p);
    i++;
  }

  containerElement.appendChild(fragment);
}
