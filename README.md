# saademad200.github.io

Personal site for **Syed Saad Hasan Emad** — Senior ML Engineer & AI Researcher.
Static, dark-first, dual-theme, WCAG-AA, and fully functional with JavaScript disabled.

## Concept — "Calibrated"

The whole site behaves like a well-calibrated instrument: a hairline measurement grid,
monospace "readouts" for every fact, one amber signal accent, and a hero **Calibration
Field** where uncertain cool points resolve into crisp amber points on a lattice — the
visual thesis of his award-winning, uncertainty-aware research.

## Files

| File | Purpose |
|---|---|
| `index.html` | All content (semantic landmarks, one `<h1>`, ordered headings). Works with JS off. |
| `styles.css` | Full dual palette (CSS custom properties), type scale, grid + left rail, every component, responsive breakpoints, reduced-motion block. |
| `main.js` | Vanilla, no deps: hero canvas, nav active tick, scroll reveals, confidence bars, theme toggle. |
| `assets/fonts/*.woff2` | Self-hosted, latin-subset fonts (`font-display: swap`). |
| `assets/portrait.png` | Hero headshot (transparent bg). |
| `assets/Syed_Saad_Hasan_Emad_CV.pdf` | Wired to every "Download CV" button. |
| `.nojekyll` | Lets GitHub Pages serve `assets/` untouched. |

## Fonts — self-hosted

Space Grotesk (500/700), Inter (400/500/600), IBM Plex Mono (400/500) were instanced
from their Google Fonts source TTFs, subset to latin + the glyphs the design uses, and
compressed to woff2 (~88 KB total, 7 files) in `assets/fonts/`. No third-party font
request is made at load. The decorative ◆ diamond, nav tick, and ☾/☀ theme icons are
drawn as CSS shapes / inline SVG rather than font glyphs, so they never fall back to tofu.

## Accessibility & performance

- LCP is DOM text; the hero canvas is deferred past first paint and paused offscreen /
  on hidden tabs; `prefers-reduced-motion` paints a single settled frame; with JS off a
  CSS dot-grid stands in for the field.
- Portrait is a real, eagerly-loaded `<img fetchpriority="high">` with `alt` text and
  explicit dimensions (no layout shift).
- Visible focus rings, `aria-pressed` theme toggle, ≥44px tap targets, canvas
  `aria-hidden`, state never conveyed by colour alone, no horizontal scroll at any width.

## Local preview

It is a static site — open `index.html` directly, or:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Rebuilding the fonts (optional)

Requires `fonttools` (`pip install fonttools brotli`). Source TTFs come from the
`google/fonts` repo; instance the weights, then `pyftsubset … --flavor=woff2`.
