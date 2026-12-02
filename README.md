# ⚓ CaptainLint

**Welcome to a documentation/technical terms linter**

A fully client-side Markdown linter built for our team drafting social content, onboarding, and other technical documentation. Catch brand term casing mistakes, exclusionary language, heading hierarchy issues, and formatting problems — all without sending your docs to a server.

![CaptainLint Screenshot](screenshot.png)

## ✨ Specifics

- **100% Client-Side** — Your docs never leave the browser. No API keys, no servers, no data leaks. 
- **Split Editor** — Write Markdown on the left, see a live preview and lint issues on the right.
- **Quick Fix** — One-click corrections for brand terms, empathy language, and more.
- **Fork & Customize** — Edit `devrel-linter.json` to add your own rules, then deploy your fork.

## 🎯 What It Catches

| Category | Example Violation | Suggested Fix |
|---|---|---|
| **Brand & Tech Terms** | `Github`, `javascript`, `K8S`, `api` | `GitHub`, `JavaScript`, `Kubernetes`, `API` |
| **Developer Empathy** | "Just", "Simply", "Obviously" | *Delete the word entirely* |
| **Doc Structure** | H3 after H1 with no H2 | Add an intervening H2 |
| **Formatting** | Raw URLs `https://example.com` | Markdown links `[Example](https://example.com)` |

## 🚀 Quick Start

### Run Locally

Since this is a static site, you can use any HTTP server:

```bash
### Option 1: Python
python3 -m http.server 8000

### Option 2: Node.js (npx, no install needed)
npx -y serve .

### Option 3: Vite dev server
npx -y vite --host 127.0.0.1
```

Then open `http://127.0.0.1:8000` (or the port shown) in your browser.

### Deploy to GitHub Pages

1. Fork this repository.
2. Go to **Settings → Pages → Source** and select **GitHub Actions**.
3. Push to `main` — the included workflow (`.github/workflows/deploy.yml`) handles the rest.
4. Your linter will be live at `https://<your-org>.github.io/<repo-name>/`.

## 🔧 Customization

Edit `devrel-linter.json` in the repo root to configure rules for your team:

```json
{
  "rules": {
    "brandTerms": [
      { "pattern": "Github", "replacement": "GitHub", "flags": "g", "message": "Use correct casing: 'GitHub'" },
      { "pattern": "YourProduct", "replacement": "Your Product™", "flags": "g", "message": "Use the official name" }
    ],
    "empathyWords": [
      { "word": "trivial", "message": "Avoid 'trivial' — it dismisses reader effort." }
    ],
    "headingHierarchy": true,
    "rawUrlCheck": true
  }
}
```

### Adding Your Own Rules

- **Brand terms**: Add entries to the `brandTerms` array with a regex `pattern`, `replacement`, regex `flags`, and `message`.
- **Empathy words**: Add entries to the `empathyWords` array with a `word` and `message`.
- **Toggle built-in checks**: Set `headingHierarchy` or `rawUrlCheck` to `false` to disable.

## 🏗️ Architecture

```
index.html           → App shell (CSP headers, semantic HTML)
style.css            → Design system (CSS custom properties)
js/
  main.js            → Entry point, event wiring, debounce
  linter.js          → Core lint engine (strip code, run rules)
  rules.js           → Default built-in lint rules
  renderer.js        → Lightweight Markdown preview renderer
  ui.js              → DOM helpers for issue cards & stats
devrel-linter.json   → Team-customizable rule configuration
```

## 🔒 Security

- **No server**: All processing is client-side JavaScript. Your text stays in your browser.
- **CSP**: Strict Content Security Policy headers prevent XSS.
- **No `innerHTML`**: All DOM construction uses `createElement()` + `textContent` to prevent injection.
- **URL validation**: Links in the preview are validated before rendering.

## 📄 License

MIT
