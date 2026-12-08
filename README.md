# buildersinskipton.com

Static site for Skipton Builders (a trading name of Naylor Homes Ltd). Replaces the old Wix site.
Zero dependencies: Node 18+ only. No npm packages. No Python.

```
npm run build     # content/ + src/  ->  docs/
npm run serve     # http://localhost:4173 (serves docs/ with extension-less URLs)
```

GitHub Pages serves `docs/` on `main`. `docs/CNAME` = `www.buildersinskipton.com`.

## Folders

| Folder | What |
| --- | --- |
| `content/site.json` | Company facts, navigation |
| `content/testimonials.json` | All testimonials, keyed by id |
| `content/images.json` | Stock and project image manifest, keyed by image key |
| `content/pages/<slug>.html` | One file per page. `home.html` -> `/` |
| `content/posts/**.html` | One file per blog post. Path mirrors the URL under `/single-post/` |
| `src/` | Templates, CSS, JS, logo, images |
| `scripts/` | `build.js`, `serve.js`, one-off import scripts |
| `reference/` | Text and images copied from the old Wix site. Not published |
| `docs/` | Build output. Do not edit by hand |

## URL rules (must match the old Wix site exactly)

- Page `content/pages/plumbersinskipton.html` -> `docs/plumbersinskipton.html` -> served at `/plumbersinskipton` (no trailing slash, no `.html`).
- Post `content/posts/2019/01/22/kitchen-extensions.html` -> `docs/single-post/2019/01/22/kitchen-extensions.html` -> `/single-post/2019/01/22/kitchen-extensions`.
- Post `content/posts/wilkins-naylor.html` -> `/single-post/wilkins-naylor`.
- All internal links are root-relative without `.html`, e.g. `<a href="/contact-us">`.
- Canonical is `https://www.buildersinskipton.com<path>` (home is `https://www.buildersinskipton.com/`).

## Company facts (decided, do not change)

- Brand name: **Skipton Builders** (never "Skipton Builders Ltd", never "Builders in Skipton" as a company name, never "R&N Construction").
- Legal line: "Skipton Builders is a trading name of Naylor Homes Ltd."
- Phone: **01756 532024** (link `tel:+441756532024`).
- Email: **info@buildersinskipton.com** (lower case).
- Address: 1 Duckett Street, Skipton BD23 2EJ.
- Areas: Skipton, Barnoldswick, Earby, Colne, Keighley, Harrogate.
- Kitchen fitter and joiner named in the copy: Chris (30 years' experience). Keep.
- British English spelling.

## Content file format

Every content file starts with front matter: lines of `key: value` between two `---` lines. Values are plain text on one line (no quotes needed). Then the body, which is HTML.

### Page front matter keys

| Key | Required | Meaning |
| --- | --- | --- |
| `title` | yes | `<title>`, 50-60 characters, format `Main Keyword | Skipton Builders` |
| `description` | yes | meta description, 140-160 characters |
| `h1` | yes | the page's single H1 (shown in the hero) |
| `lead` | yes | 1-2 sentence hero subtitle |
| `hero` | yes | an image key from the list below |
| `type` | yes | `home`, `hub`, `trade`, `service`, or `page` |
| `town` | hub and trade pages | `Skipton`, `Barnoldswick`, `Earby`, `Colne`, `Keighley`, `Harrogate` |
| `trade` | trade pages | `Joiners`, `Plumbers`, `Plasterers`, `Electricians` |
| `images` | no | swap side images on this page, e.g. `plastering=plastering-room` |
| `noindex` | no | `true` for thank-you and 404 |

### Page body

The hero (H1, lead, image, call and quote buttons) and the breadcrumb are added by the template. Do NOT write an `<h1>` in the body.

The body is a sequence of `<section>` elements. Allowed HTML inside: `h2`, `h3`, `p`, `ul`, `ol`, `li`, `a`, `strong`, `em`, `details`/`summary`. No classes, no inline styles, no `div`, no `img`, no scripts. Each `<section>` starts with an `<h2>`.

FAQ entries use `<details><summary>Question?</summary><p>Answer.</p></details>` inside a section. The build makes FAQ structured data from them.

Shortcodes: each goes on its own line, outside any `<section>`. The build replaces them with full components.

| Shortcode | Component |
| --- | --- |
| `{{form}}` | Quote form section (Name, Email, Phone, Post Code, Message) |
| `{{cta}}` | Call-to-action band with phone and quote button |
| `{{testimonials}}` | "What our customers say" with the 3 default testimonials |
| `{{testimonials: id-one, id-two, id-three}}` | Same, with the given ids from `testimonials.json` |
| `{{testimonials: all}}` | Every testimonial (testimonials page only) |
| `{{trades: Skipton}}` | 4 cards linking to that town's Joiners, Plumbers, Plasterers, Electricians pages (only Skipton, Barnoldswick, Earby, Colne have them) |
| `{{services}}` | Cards linking to the 7 service pages |
| `{{areas}}` | Cards linking to the 6 town pages |
| `{{image: key | Alt text here}}` | A responsive image from `images.json` |
| `{{blog}}` | The 3 newest blog posts with a link to /blog |
| `{{gallery}}` | The "recent work" photo gallery (real project photos) |
| `{{reviews-badge}}` | Trustpilot 5-star image linking to `/testimonials` |

### Image keys (fixed list)

`hero-home`, `house-exterior`, `extension`, `brickwork`, `kitchen`, `bathroom`, `joinery`, `plumbing`, `plastering`, `electrics`, `loft`, `garage`, `windows`, `flat-roof`, `damp`, `decorating`, `tools`, `plans`, `lettings`, `terrace-street`, `town-skipton`, `town-barnoldswick`, `town-earby`, `town-colne`, `town-keighley`, `town-harrogate`.

The `town-*` keys are the hero images of the six town pages and the photos on the `{{areas}}` cards. The side-image rotation never picks them.

`/image-credits` is generated by `build.js` from `content/images.json` (one entry per image with a `source`; optional `license` and `licenseUrl`). It is noindex and not in the sitemap.

Stock images are decoration. Never caption a stock image as work done by Skipton Builders.

### Testimonial ids

Lower case first name, hyphen, surname initial: `james-h`, `amy-w`, `anne-f`, `joanne-p`, `charles-h`, `chloe-t`. The default three are `james-h`, `amy-w`, `anne-f`.

### Post front matter keys

`title`, `description` (140-160 characters), `date` (`YYYY-MM-DD`), `category` (`Building` or `Education`). Body: clean HTML using only `h2`, `h3`, `p`, `ul`, `ol`, `li`, `a`, `strong`, `em`, `blockquote`, `img`. No `<h1>` (the template prints the title).

### Preview mode vs production build

`npm run build:preview` builds for the GitHub Pages sub-path (`/buildersinskipton`): URLs get that prefix, pages are `noindex`, `robots.txt` blocks all, and there is no `CNAME`. Set `BASE_PATH` to use another prefix.
Plain `npm run build` makes the production build (root URLs, `CNAME`, indexable). Run it and commit `docs/` before the custom domain is connected.
