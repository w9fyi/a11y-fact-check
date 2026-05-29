# a11y-fact-check

Paste an AI-generated answer or code snippet and Claude checks whether the
**accessibility guidance in it actually works** — for screen-reader and
keyboard users — instead of just looking correct to an automated checker.

The model is steered by a system prompt that encodes the lived expertise of a
blind software engineer who uses a screen reader every day. It judges
**behavior, not the mere presence of ARIA attributes** — the exact gap where AI
accessibility advice tends to be confidently wrong.

**[Live demo →](https://w9fyi.github.io/a11y-fact-check/)** · companion to
**[aria-first](https://github.com/w9fyi/aria-first)** and its
**[WHY.md](https://github.com/w9fyi/aria-first/blob/main/WHY.md)**.

## What it catches

The system prompt targets the failure modes automated tooling and sighted
mouse-testing miss — for example:

- accordions whose toggles aren't headings (invisible to heading navigation)
- comboboxes that move focus into the list instead of using `aria-activedescendant`
- toasts that announce nothing because the live region isn't persistent
- modals with `aria-modal` but no focus trap or restoration
- icon buttons with no accessible name, removed focus indicators, contrast claims that don't hold

Each finding reports the claim, what's wrong, **what a screen-reader user
actually experiences**, and the fix — with a severity from critical to
"correct" (it affirms good advice rather than inventing problems).

## Bring your own key

This is a static site with no backend. You paste your own Anthropic API key; it
is stored only in your browser (`localStorage`) and sent **directly** to the
Anthropic API — it never passes through any server. Nothing you audit is stored
or transmitted anywhere else.

## How it's built

- React 19 + TypeScript + Vite, deployed to GitHub Pages
- [`@anthropic-ai/sdk`](https://github.com/anthropics/anthropic-sdk-typescript)
  in the browser (`dangerouslyAllowBrowser`), model `claude-opus-4-8`
- Adaptive thinking; **structured outputs** (`output_config.format`) for a
  reliable findings schema; **prompt caching** on the static expertise prompt
- The app itself is built to be accessible: visible focus, live-region status,
  focus moved to results, semantic headings, labelled controls, contrast and
  reduced-motion support

## Develop

```sh
npm install      # uses the public npm registry (see .npmrc)
npm run dev
npm test         # Vitest — parsing + storage logic
npm run build    # typecheck + production build
```

## License

MIT
