# saademad200.github.io

Personal site for **Syed Saad Hasan Emad**, Senior Applied AI Engineer.
Static, light and dark themes, built to WCAG AA, and fully usable with JavaScript disabled.

## Concept: "Every claim cited"

The site reads as a well-set document. The claims at the top of the home page, and the projects
shown in full, carry small numbered markers. Each marker points to a public source in the margin
column: a paper, a repository, a profile or a credential page. Pointing at a marker, or tabbing to
it, highlights its source; this is pure CSS. Everything a visitor reads is set in one serif; a
monospace face is used only for markers, source kinds, stack lists and repository paths. One blue
accent marks links, markers and the main button. There are no decorative animations; a blog
figure moves only to show a step the reader asked for or a line being drawn, and it is shown
still under reduced motion. One amber, from the favicon, marks the one thing a post's figures follow.

## Files

| File | Purpose |
|---|---|
| `index.html` | Home page: hero with cited claims and sources, selected work, research, experience, about, skills and credentials, contact. Semantic landmarks, one `<h1>`, ordered headings, Person/ProfilePage/WebSite JSON-LD. Works with JS off. |
| `work-with-me/index.html` | What I can help with and what you can check, what people I've worked with say, the enquiry form, how a project runs, and questions people ask first. ContactPage JSON-LD. |
| `work-with-me/enquiry.js` | Sends the enquiry form to Web3Forms with `fetch` (no reload), with inline validation and status messages, including an offline message. |
| `styles.css` | Design tokens for both themes (CSS custom properties), type scale, layout grid with the sources margin, every component, form states, responsive breakpoints, reduced-motion rules. |
| `main.js` | Vanilla, no dependencies: theme toggle, mobile menu, current-section line in the nav, footer year. |
| `blog/index.html`, `blog/feed.xml` | The list of posts, newest first, and its Atom feed. Add each new post to both, and to `sitemap.xml`. |
| `blog/blog.css`, `blog/blog.js` | Common post styles (head, short answer, contents, sections with a sources margin, figures, stepped figures, tables, print) and behaviour (stepped figures with Back, Next and arrow keys; figures that draw once when they come into view). Both use the tokens in `styles.css`; motion stops under reduced motion and every figure works with JS off. |
| `blog/<slug>/index.html`, `blog/<slug>/og.png` | One post and its 1200 x 630 link-preview image. BlogPosting JSON-LD; the figure styles and scripts for that post are inline. |
| `robots.txt`, `sitemap.xml` | Crawl rules and the page list for search engines. Update `lastmod` when a page changes. |
| `assets/fonts/` | Self-hosted fonts and their licences (see below). |
| `assets/headshot.webp`, `assets/headshot.png` | 160 x 160 headshot in the hero; WebP with a PNG fallback. |
| `assets/portrait.png`, `assets/portrait.webp` | Full portrait. `portrait.png` is the Person `image` in the JSON-LD. |
| `assets/social-card.jpg` | 1200 x 630 link-preview image (`og:image`). |
| `assets/saadhasan_resume_ats_1page.pdf` | Wired to every "Download CV" link. |
| `tools/build_serif_subset.py` | Rebuilds the serif font file (see below). Not loaded by the site. |
| `.nojekyll` | Lets GitHub Pages serve `assets/` untouched. |

## Themes

On a first visit the theme follows the operating system setting, and it keeps following it while
the visitor has not chosen one. The toggle saves a choice in `localStorage`, and a saved choice
wins from then on. An inline script in each page's `<head>` sets the theme before first paint, so
the page never flashes the wrong colours. With JavaScript off, the CSS follows the OS setting on its
own and the toggles are hidden.

## Enquiry form (Web3Forms)

The form on `/work-with-me/` posts to [Web3Forms](https://web3forms.com/). Its settings sit in one
marked block in `work-with-me/index.html` ("ENQUIRY FORM SETTINGS"):

- **Access key:** the key is set, and the form delivers to the owner's inbox. The key is public by
  design (it only lets the form email one address), so it belongs in the HTML. To turn the form
  off, put back a value ending in `_KEY_HERE`; the page then shows an "Email me at" line instead of
  the form.
- **Spam:** a honeypot field (`botcheck`) is always on. Web3Forms' free hCaptcha is off by default;
  to use it, set `data-hcaptcha="on"` on the form and turn hCaptcha on in the Web3Forms dashboard at
  the same time.

## Fonts and licences

Both fonts are self-hosted in `assets/fonts/`, so no font request leaves the site.

| File | Family | Source | Licence |
|---|---|---|---|
| `CitedSerif-Var.woff2` (67.5 KB) | Cited Serif | Source Serif 4 4.004 by Adobe, variable (weight 400-650, optical size 8-60), Latin subset | SIL OFL 1.1, `OFL-CitedSerif.txt` |
| `CitedMono-Regular.woff2`, `CitedMono-Medium.woff2` | Cited Mono | IBM Plex Mono 400 and 500, Latin subset | SIL OFL 1.1, `OFL-CitedMono.txt` |

Both families are subsets, which the OFL counts as Modified Versions, so they are served under new
names: "Source" and "Plex" are Reserved Font Names. Each licence file names the original font and
says what was changed.

While the web fonts load, metric-matched local fallbacks (Georgia, Noto Serif or Times New Roman,
adjusted with `size-adjust` and the ascent and descent overrides) keep the text in place, so the
swap does not move the layout. The overrides were computed with Capsize (MIT); nothing from it
ships with the site. One character, the subscript two in "CO₂", is outside the subset and comes
from a local font.

## Accessibility and performance

- The LCP element is text. The only image above the fold is the 5 KB headshot, with explicit
  dimensions, so there is no layout shift.
- Visible focus rings on every control, buttons and nav links at least 40 px tall, a skip link, and
  no horizontal scrolling at any width. Citation markers are inline links (which WCAG 2.5.8 exempts
  from the target size), read as "Source N" and described by the source they point to.
- Only colour, the button press and the mobile menu move; with `prefers-reduced-motion` the press
  and the menu slide are off and scrolling is instant.
- Form fields have real labels and written error messages linked with `aria-describedby`; errors
  carry an icon, so colour is not the only cue; status messages are announced through `aria-live`.
  The submit button has a fixed width, so its label can change to "Sending…" without moving
  anything.

## Local preview

It is a static site. Serve it from the repository root (the pages use relative links):

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Rebuilding the serif (optional)

Requires `fonttools` and `brotli`. Download `@fontsource-variable/source-serif-4` 5.3.2 from npm,
then:

```bash
python3 -I tools/build_serif_subset.py \
  path/to/files/source-serif-4-latin-opsz-normal.woff2 assets/fonts/CitedSerif-Var.woff2
```

The script refuses to write a file that still carries the reserved name.
