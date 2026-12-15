# saademad200.github.io

Personal site for **Syed Saad Hasan Emad**, Senior Applied AI Engineer.
Static, dark-first, dual-theme, built to WCAG AA, and fully functional with JavaScript disabled.

## Concept: "Calibrated"

The whole site behaves like a well-calibrated instrument: a hairline measurement grid,
monospace "readouts" for every fact, one amber signal accent, and a hero **Calibration
Field** where uncertain cool points resolve into crisp amber points on a lattice, the
visual thesis of his award-winning, uncertainty-aware research.

## Files

| File | Purpose |
|---|---|
| `index.html` | Home page: all content (semantic landmarks, one `<h1>`, ordered headings), Person/ProfilePage JSON-LD. Works with JS off. |
| `work-with-me/index.html` | What I do, how a project runs, FAQ, and the enquiry form. |
| `work-with-me/enquiry.js` | Sends the enquiry form to Web3Forms with `fetch` (no reload), inline validation and status messages. |
| `styles.css` | Full dual palette (CSS custom properties), type scale, grid and left rail, every component, form styles, responsive breakpoints, reduced-motion block. |
| `main.js` | Vanilla, no deps: hero canvas, nav active tick, scroll reveals, confidence bars, theme toggle, mobile menu. |
| `robots.txt`, `sitemap.xml` | Crawl rules and the page list for search engines. Update `lastmod` when a page changes. |
| `assets/fonts/*.woff2` | Self-hosted, latin-subset fonts (`font-display: swap`). |
| `assets/portrait.png`, `assets/portrait.webp` | Hero headshot (transparent background); WebP with a PNG fallback. |
| `assets/social-card.jpg` | 1200 x 630 link-preview image (`og:image`). |
| `assets/saadhasan_resume_ats_1page.pdf` | Wired to every "Download CV" button. |
| `.nojekyll` | Lets GitHub Pages serve `assets/` untouched. |

## Enquiry form (Web3Forms)

The form on `/work-with-me/` posts to [Web3Forms](https://web3forms.com/). Its settings sit in one
marked block in `work-with-me/index.html` ("ENQUIRY FORM SETTINGS"):

- **Access key:** replace `WEB3FORMS_ACCESS_KEY_HERE` with the key from web3forms.com. The key is
  public by design (it only lets the form email one address), so it belongs in the HTML. Until it is
  set, the page shows an "Email me at" line instead of the form; once it is set, the form appears.
- **Spam:** a honeypot field (`botcheck`) is always on. Web3Forms' free hCaptcha is off by default;
  to use it, set `data-hcaptcha="on"` on the form and turn hCaptcha on in the Web3Forms dashboard at
  the same time.

## Fonts: self-hosted

Space Grotesk (500/700), Inter (400/500/600), IBM Plex Mono (400/500) were instanced
from their Google Fonts source TTFs, subset to latin plus the glyphs the design uses, and
compressed to woff2 (~88 KB total, 7 files) in `assets/fonts/`. No third-party font
request is made at load. The decorative diamond, nav tick, and theme icons are
drawn as CSS shapes or inline SVG rather than font glyphs, so they never fall back to tofu.

## Accessibility and performance

- LCP is DOM text; the hero canvas is deferred past first paint and paused offscreen and
  on hidden tabs; `prefers-reduced-motion` paints a single settled frame; with JS off a
  CSS dot-grid stands in for the field.
- Portrait is a real, eagerly loaded `<img fetchpriority="high">` with `alt` text and
  explicit dimensions (no layout shift).
- Visible focus rings, `aria-pressed` theme toggle, 44px+ tap targets, canvas
  `aria-hidden`, state never conveyed by colour alone, no horizontal scroll at any width.
- Form fields have real labels, written error messages linked with `aria-describedby`, and a
  status message announced through `aria-live`.

## Local preview

It is a static site. Serve it from the repository root (the pages use relative links):

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Rebuilding the fonts (optional)

Requires `fonttools` (`pip install fonttools brotli`). Source TTFs come from the
`google/fonts` repo; instance the weights, then `pyftsubset … --flavor=woff2`.
