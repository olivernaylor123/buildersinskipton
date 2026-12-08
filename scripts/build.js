'use strict';
// Static site build: content/ + src/ -> docs/. Zero dependencies.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const P = (...a) => path.join(ROOT, ...a);
const T = require(P('src', 'templates.js'));
const { esc } = T;

const warnings = [];
const warn = m => { warnings.push(m); console.warn('WARN: ' + m); };
class BuildError extends Error {}
const fail = (file, msg) => { throw new BuildError(`${file}: ${msg}`); };

const readJSON = (rel, fallback, msg) => {
  const f = P(rel);
  if (!fs.existsSync(f)) { if (msg) warn(msg); return fallback; }
  try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch (e) { fail(rel, 'invalid JSON: ' + e.message); }
};
const walk = dir => {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]);
};
const rmrf = d => fs.rmSync(d, { recursive: true, force: true });
const write = (f, s) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); };

function parseFM(rel, text) {
  text = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) fail(rel, 'missing front matter (--- block at top)');
  const fm = {};
  m[1].split('\n').forEach(line => {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  });
  return { fm, body: m[2] };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const fmtDate = d => { const [y, m, dd] = d.split('-').map(Number); return `${dd} ${MONTHS[m - 1]} ${y}`; };

function minCSS(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/;}/g, '}').trim();
}
function minJS(js) {
  return js.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('//')).join('\n');
}

// Preview mode: BASE_PATH env (or --preview flag => /buildersinskipton) prefixes root-relative URLs.
let BASE_PATH = process.env.BASE_PATH || (process.argv.includes('--preview') ? '/buildersinskipton' : '');
if (BASE_PATH) BASE_PATH = '/' + BASE_PATH.replace(/^\/+|\/+$/g, '');
if (BASE_PATH === '/') BASE_PATH = '';

function prefixHtml(html) {
  const BP = BASE_PATH;
  const pre = u => (u.startsWith('/') && !u.startsWith('//') ? BP + u : u);
  html = html.replace(/(\s(?:href|src|action|poster)=")\/(?!\/)/g, `$1${BP}/`);
  html = html.replace(/(\b(?:image)?srcset=")([^"]*)"/g, (all, a, v) =>
    a + v.split(',').map(s => { const t = s.trim(); return t ? pre(t) : s; }).join(', ') + '"');
  html = html.replace(/url\((['"]?)\/(?!\/)/g, `url($1${BP}/`);
  html = html.replace(/<meta name="robots"[^>]*>\n?/gi, '');
  return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex, nofollow">');
}

function main() {
  const t0 = Date.now();
  if (BASE_PATH) console.log(`PREVIEW BUILD with BASE_PATH=${BASE_PATH}`);
  const site = readJSON('content/site.json', null);
  if (!site) fail('content/site.json', 'missing');
  const images = readJSON('content/images.json', {}, 'content/images.json missing: images will render as placeholders');
  const galleryData = readJSON('content/gallery.json', null, 'content/gallery.json missing: {{gallery}} renders nothing');
  const testimonials = readJSON('content/testimonials.json', {}, 'content/testimonials.json missing: testimonials skipped');
  const today = new Date().toISOString().slice(0, 10);
  const year = new Date().getFullYear();
  const BASE = site.url.replace(/\/$/, '');

  // ----- clean docs, copy assets -----
  rmrf(P('docs'));
  fs.mkdirSync(P('docs'), { recursive: true });
  if (fs.existsSync(P('src', 'assets'))) fs.cpSync(P('src', 'assets'), P('docs', 'assets'), { recursive: true });
  if (!BASE_PATH) write(P('docs', 'CNAME'), 'www.buildersinskipton.com\n');
  write(P('docs', '.nojekyll'), '');

  const css = minCSS(fs.readFileSync(P('src', 'css', 'site.css'), 'utf8'));
  const js = minJS(fs.readFileSync(P('src', 'js', 'site.js'), 'utf8'));
  const sprite = T.sprite();

  const outputs = new Map(); // out path -> source
  const claim = (out, src) => {
    if (outputs.has(out)) fail(src, `duplicate output path ${out} (also from ${outputs.get(out)})`);
    outputs.set(out, src);
  };

  // external links get rel="noopener"
  const ownHost = new URL(BASE).hostname.replace(/^www\./, '');
  const addRel = html => html.replace(/<a\s[^>]*>/gi, tag => {
    const m = tag.match(/\shref="https?:\/\/([^\/"?#:]+)[^"]*"/i);
    if (!m || m[1].toLowerCase().replace(/^www\./, '') === ownHost || /\srel=/i.test(tag)) return tag;
    return tag.replace(/^<a/i, '<a rel="noopener"');
  });

  // ----- read content -----
  const REQ_PAGE = ['title', 'description', 'h1', 'lead', 'hero', 'type'];
  const TYPES = ['home', 'hub', 'trade', 'service', 'page'];
  const pages = walk(P('content', 'pages')).filter(f => f.endsWith('.html')).map(f => {
    const rel = path.relative(P('content', 'pages'), f).split(path.sep).join('/');
    const { fm, body } = parseFM('content/pages/' + rel, fs.readFileSync(f, 'utf8'));
    const src = 'content/pages/' + rel;
    REQ_PAGE.forEach(k => { if (!fm[k]) fail(src, `missing required front matter key "${k}"`); });
    if (!TYPES.includes(fm.type)) fail(src, `unknown type "${fm.type}"`);
    if ((fm.type === 'hub' || fm.type === 'trade') && !fm.town) fail(src, 'missing required key "town"');
    if (fm.type === 'trade' && !fm.trade) fail(src, 'missing required key "trade"');
    if (/<h1[\s>]/i.test(body)) fail(src, 'body contains an <h1> (the template prints it)');
    const slug = rel.replace(/\.html$/, '');
    const out = slug === 'home' ? 'index.html' : slug + '.html';
    const url = slug === 'home' ? '/' : '/' + slug;
    claim(out, src);
    return Object.assign({ kind: 'page', src, slug, out, url, body: addRel(body), noindex: fm.noindex === 'true' }, fm);
  });

  const REQ_POST = ['title', 'description', 'date', 'category'];
  const posts = walk(P('content', 'posts')).filter(f => f.endsWith('.html')).map(f => {
    const rel = path.relative(P('content', 'posts'), f).split(path.sep).join('/');
    const src = 'content/posts/' + rel;
    const { fm, body } = parseFM(src, fs.readFileSync(f, 'utf8'));
    REQ_POST.forEach(k => { if (!fm[k]) fail(src, `missing required front matter key "${k}"`); });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fm.date)) fail(src, `bad date "${fm.date}" (use YYYY-MM-DD)`);
    if (/<h1[\s>]/i.test(body)) fail(src, 'body contains an <h1> (the template prints the title)');
    const slug = rel.replace(/\.html$/, '');
    const out = 'single-post/' + slug + '.html';
    claim(out, src);
    return Object.assign({ kind: 'post', src, slug, out, url: '/single-post/' + slug, body: addRel(body) }, fm);
  }).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

  // blog index is generated
  const blogPage = {
    kind: 'blog', src: 'generated blog index', slug: 'blog', out: 'blog.html', url: '/blog',
    title: 'Skipton Builders Blog | Advice and News',
    description: 'Advice and news from Skipton Builders: building tips for homeowners and landlords in Skipton, plus education articles from the wider team.',
    h1: 'Skipton Builders Blog', lead: 'Building advice, local news and useful guides from the Skipton Builders team.', hero: 'tools', type: 'page'
  };
  claim('blog.html', blogPage.src);

  // ----- shortcodes -----
  const KNOWN = ['form', 'cta', 'testimonials', 'trades', 'services', 'areas', 'image', 'gallery', 'reviews-badge', 'blog'];
  const SC = /\{\{\s*([a-z-]+)\s*(?::([^}]*))?\}\}/g;
  const checkShortcodes = (src, body) => {
    let m; SC.lastIndex = 0;
    while ((m = SC.exec(body))) if (!KNOWN.includes(m[1])) fail(src, `unknown shortcode {{${m[1]}}}`);
  };

  function tokenize(src, body) {
    checkShortcodes(src, body);
    const re = /<section[\s\S]*?<\/section>|\{\{\s*([a-z-]+)\s*(?::([^}]*))?\}\}/g;
    const tokens = []; let last = 0, m;
    while ((m = re.exec(body))) {
      const between = body.slice(last, m.index).trim();
      if (between) warn(`${src}: content outside <section> ignored: "${between.slice(0, 40)}"`);
      last = m.index + m[0].length;
      if (m[1]) tokens.push({ t: 'sc', name: m[1], arg: (m[2] || '').trim() });
      else {
        if (/\{\{/.test(m[0])) fail(src, 'shortcode inside a <section> (shortcodes must be on their own line outside sections)');
        if (!/^<section[^>]*>\s*<h2[\s>]/i.test(m[0])) warn(`${src}: a <section> does not start with <h2>`);
        tokens.push({ t: 'sec', html: m[0] });
      }
    }
    const tail = body.slice(last).trim();
    if (tail) warn(`${src}: content outside <section> ignored: "${tail.slice(0, 40)}"`);
    return tokens;
  }

  // side-image selection for prose sections
  const KEY_RULES = [[/kitchen/, 'kitchen'], [/bathroom/, 'bathroom'], [/plaster/, 'plastering'], [/plumb/, 'plumbing'], [/electric/, 'electrics'], [/joiner|joinery/, 'joinery'], [/damp/, 'damp'], [/loft/, 'loft'], [/garage/, 'garage'], [/window/, 'windows'], [/roof/, 'flat-roof'], [/extension/, 'extension'], [/decorat/, 'decorating'], [/landlord|hmo|letting|rental|property/, 'lettings'], [/quote|how |plan/, 'plans'], [/home improvement/, 'bathroom'], [/builder/, 'brickwork']];
  const ROTATION = ['house-exterior', 'tools', 'terrace-street', 'brickwork', 'plans', 'extension'];
  const warnedKeys = new Set();
  const pickKey = (h, st) => {
    const l = h.toLowerCase();
    if (st.type === 'hub' && (l.includes('areas we cover') || l.includes('near'))) return null;
    for (const [re, key] of KEY_RULES) if (re.test(l)) { if (!st.used.has(key) && !key.startsWith('town-')) return key; break; }
    for (let i = 0; i < ROTATION.length; i++) {
      const key = ROTATION[(st.rot + i) % ROTATION.length];
      if (!st.used.has(key) && !key.startsWith('town-')) { st.rot = (st.rot + i + 1) % ROTATION.length; return key; }
    }
    return null;
  };
  const stripTags = s => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const secInfo = inner => {
    const hm = inner.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    const words = stripTags(inner).split(/\s+/).filter(Boolean).length;
    const ul = inner.match(/<ul[\s\S]*?<\/ul>/i);
    return { h2: hm ? stripTags(hm[1]) : '', prose: !/<details/i.test(inner) && words >= 70, list: !!ul, items: ul ? (ul[0].match(/<li[\s>]/gi) || []).length : 0 };
  };
  // expand tokens into HTML. st = alternation state
  function expand(tokens, ctx, st) {
    st = Object.assign({ counter: 0, prevProse: false, lastAlt: false, prose: 0, imgs: 0, rot: 0 }, st || {});
    st.type = ctx.type;
    st.used = new Set(st.used || []);
    if (ctx.heroKey) st.used.add(ctx.heroKey);
    tokens.forEach(k => { if (k.t === 'sc' && k.name === 'image') st.used.add(k.arg.split('|')[0].trim()); });
    const next = () => { const a = st.counter % 2 === 1; st.counter++; st.lastAlt = a; return a; };
    const out = [];
    for (const k of tokens) {
      if (k.t === 'sec') {
        const a = next();
        const inner = k.html.replace(/^<section[^>]*>/i, '').replace(/<\/section>$/i, '');
        const info = secInfo(inner);
        let key = null, n = -1;
        if (info.prose) { n = st.prose++; if (n % 2 === 0 && st.imgs < 4) key = pickKey(info.h2, st); }
        if (key && ctx.swap && ctx.swap[key]) key = ctx.swap[key];
        if (key) {
          st.used.add(key); st.imgs++;
          if (!ctx.images[key] && !warnedKeys.has(key)) { warnedKeys.add(key); warn(`side image "${key}" is not in images.json (placeholder used)`); }
          out.push(T.band(`<div class="split ${(n / 2) % 2 === 0 ? 'r' : 'l'}"><div class="prose">${inner}</div>${T.sideFig(ctx, key)}</div>`, { alt: a }));
        } else {
          out.push(T.band(`<div class="prose${info.list ? ' wide' : ''}${info.items >= 9 ? ' many' : ''}">${inner}</div>`, { alt: a }));
        }
        st.prevProse = true; continue;
      }
      const n = k.name;
      let html = '';
      if (n === 'form') { html = T.form(ctx); st.counter = 0; st.lastAlt = true; }
      else if (n === 'cta') { html = T.cta(ctx); st.counter = 0; st.lastAlt = false; }
      else if (n === 'testimonials') { html = T.testimonials(ctx, k.arg, { alt: (st.counter % 2 === 1) }); if (html) next(); }
      else if (n === 'reviews-badge') { html = T.reviews(ctx, { alt: st.lastAlt }); }
      else if (n === 'trades' || n === 'services' || n === 'areas') {
        let o;
        if (st.prevProse) o = { merged: true, alt: st.lastAlt };
        else o = { alt: (st.counter % 2 === 1) };
        if (!o.merged) next();
        html = n === 'trades' ? T.trades(ctx, k.arg, o) : n === 'services' ? T.services(ctx, o) : T.areas(ctx, o);
      }
      else if (n === 'blog') { const a = st.counter % 2 === 1; next(); const latest = posts.slice().sort((x, y) => y.date.localeCompare(x.date)).slice(0, 3); html = T.band(T.h2('Latest from our blog') + `<div class="pcards">${latest.map(postCard).join('')}</div><p class="more"><a class="btn btn-out" href="/blog">Read all blog posts</a></p>`, { alt: a }); }
      else if (n === 'gallery') { const a = st.counter % 2 === 1; html = T.gallery(ctx, { alt: a }); if (html) next(); }
      else if (n === 'image') {
        const [key, ...alt] = k.arg.split('|');
        const a = st.counter % 2 === 1; next();
        html = T.band(`<figure class="figure">${T.picture(ctx, key.trim(), alt.join('|').trim(), { sizes: '(min-width:880px) 880px, 100vw' })}</figure>`, { alt: a });
      }
      out.push(html);
      st.prevProse = false;
    }
    return out.join('\n');
  }

  // post body: expand shortcodes inline
  function expandInline(src, body, ctx) {
    checkShortcodes(src, body);
    return body.replace(SC, (all, name, arg) => {
      arg = (arg || '').trim();
      if (name === 'cta') return T.cta(ctx);
      if (name === 'image') { const [key, ...alt] = arg.split('|'); return T.picture(ctx, key.trim(), alt.join('|').trim()); }
      warn(`${src}: shortcode {{${name}}} not supported in posts; removed`);
      return '';
    });
  }

  // ----- JSON-LD -----
  const a = site.address;
  const heroOg = key => { const u = T.stockUrls({ images }, key); return u ? BASE + u.og : null; };
  const siteImage = heroOg('hero-home') || heroOg('house-exterior') || BASE + '/assets/logo.svg';
  const business = {
    '@context': 'https://schema.org', '@type': 'GeneralContractor', '@id': BASE + '/#business',
    name: site.name, legalName: site.legalName, url: BASE + '/', telephone: site.phoneIntl, email: site.email,
    image: siteImage, logo: BASE + '/assets/logo.svg',
    address: { '@type': 'PostalAddress', streetAddress: a.street, addressLocality: a.town, addressRegion: a.region, postalCode: a.postcode, addressCountry: a.country },
    areaServed: site.towns.map(n => ({ '@type': 'City', name: n }))
  };
  const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const faqLD = html => {
    const items = [...html.matchAll(/<details[^>]*>\s*<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/gi)];
    if (!items.length) return '';
    return ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(m => ({ '@type': 'Question', name: stripTags(m[1]), acceptedAnswer: { '@type': 'Answer', text: stripTags(m[2]) } })) });
  };

  // ----- page assembly -----
  const shortTitle = p => (p.kind === 'post' ? p.title : p.title.split('|')[0].trim());
  function crumbsFor(p) {
    if (p.type === 'home') return [];
    const c = [{ name: 'Home', href: '/' }];
    if (p.kind === 'post') { c.push({ name: 'Blog', href: '/blog' }); }
    else if (p.type === 'trade' && p.town) c.push({ name: p.town, href: '/' + p.town.toLowerCase() });
    else if (p.type === 'service' && p.slug !== 'services') c.push({ name: 'Services', href: '/services' });
    c.push({ name: p.kind === 'post' ? p.title : shortTitle(p), href: p.url });
    return c;
  }

  function layout(p, { main, hasForm, ogImage, preload, extraLD, ogType }) {
    const quoteHref = hasForm ? '#quote' : '/contact-us#quote';
    const canonical = BASE + p.url;
    const sx = Object.assign({}, site, { _mbarQuote: quoteHref });
    const crumbs = crumbsFor(p);
    const lds = [ld(business)];
    if (crumbs.length) lds.push(ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: BASE + c.href })) }));
    if (extraLD) lds.push(extraLD);
    const faq = faqLD(main); if (faq) lds.push(faq);
    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width,initial-scale=1">',
      `<title>${esc(p.title)}</title>`,
      `<meta name="description" content="${esc(p.description)}">`,
      `<link rel="canonical" href="${canonical}">`,
      p.noindex ? '<meta name="robots" content="noindex,follow">' : '',
      `<meta property="og:title" content="${esc(p.title)}">`,
      `<meta property="og:description" content="${esc(p.description)}">`,
      `<meta property="og:url" content="${canonical}">`,
      `<meta property="og:type" content="${ogType || 'website'}">`,
      ogImage ? `<meta property="og:image" content="${ogImage}">` : '',
      '<meta property="og:locale" content="en_GB">',
      `<meta property="og:site_name" content="${esc(site.name)}">`,
      '<meta name="theme-color" content="#17335c">',
      '<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">',
      preload || '',
      `<style>${css}</style>`,
      ...lds
    ].filter(Boolean).join('\n');
    return `<!DOCTYPE html>
<html lang="en-GB">
<head>
${head}
</head>
<body${p.type === 'home' ? ' class="is-home"' : ''}>
${sprite}
${T.header(sx, quoteHref)}
<main id="main">
${main}
</main>
${T.footer(sx, year)}
<script>${js}</script>
</body>
</html>
`;
  }

  const heroPreload = key => {
    const u = T.stockUrls({ images }, key);
    return u ? `<link rel="preload" as="image" imagesrcset="${u.avif}" imagesizes="100vw" type="image/avif" fetchpriority="high">` : '';
  };

  let pageCount = 0, postCount = 0;
  const sitemap = [];

  // pages
  const FALLBACK_HERO = 'house-exterior';
  const fixHero = p => {
    if (images[p.hero]) return;
    if (!warnedKeys.has('hero:' + p.hero)) { warnedKeys.add('hero:' + p.hero); warn(`hero image "${p.hero}" is not in images.json (using ${FALLBACK_HERO})`); }
    p.hero = FALLBACK_HERO;
  };
  for (const p of pages) {
    fixHero(p);
    const ctx = { site, images, gallery: galleryData, testimonials, warn, cur: p.src, quoteHref: '', heroKey: p.hero, type: p.type, swap: Object.fromEntries(String(p.images || '').split(',').map(s => s.split('=').map(x => x.trim())).filter(x => x.length === 2 && x[0] && x[1])) };
    const tokens = tokenize(p.src, p.body);
    const hasForm = p.type === 'home' || tokens.some(k => k.t === 'sc' && k.name === 'form');
    ctx.quoteHref = hasForm ? '#quote' : '/contact-us#quote';
    const crumbs = crumbsFor(p);
    const heroHtml = T.hero(ctx, p, { home: p.type === 'home', crumbs, quoteHref: ctx.quoteHref });
    let main;
    if (p.type === 'home') {
      if (!tokens.length || tokens[0].t !== 'sec') fail(p.src, 'home body must start with an intro <section>');
      const introTok = tokens.shift();
      const intro = T.band(`<div class="prose">${introTok.html.replace(/^<section[^>]*>/i, '').replace(/<\/section>$/i, '')}</div>`, { cls: 'intro' });
      const formHtml = T.form(ctx);
      const rest = expand(tokens, ctx, { counter: 0, prevProse: false, lastAlt: false });
      main = `<div class="home-top">${heroHtml}\n${formHtml}\n${intro}</div>\n${rest}`;
    } else {
      main = heroHtml + '\n' + expand(tokens, ctx);
    }
    const u = T.stockUrls({ images }, p.hero);
    const html = layout(p, { main, hasForm, ogImage: u ? BASE + u.og : null, preload: heroPreload(p.hero) });
    write(P('docs', p.out), html);
    pageCount++;
    if (!p.noindex) sitemap.push({ loc: BASE + p.url, lastmod: today });
  }

  // posts
  const pctx = (src) => ({ site, images, gallery: galleryData, testimonials, warn, cur: src, quoteHref: '/contact-us#quote' });
  for (const p of posts) {
    const ctx = pctx(p.src);
    const heroHtml = T.hero(ctx, { h1: p.title, lead: '' }, { plain: true, noImage: true, noButtons: true, crumbs: crumbsFor(p), quoteHref: ctx.quoteHref, meta: `<time datetime="${p.date}">${fmtDate(p.date)}</time><span class="chip">${esc(p.category)}</span>` });
    const body = expandInline(p.src, p.body, ctx);
    const related = posts.filter(x => x !== p && x.category === p.category).slice(0, 3);
    const relHtml = related.length ? T.band(T.h2('More from the blog') + `<div class="pcards">${related.map(postCard).join('')}</div>`, { alt: true }) : '';
    const main = `${heroHtml}\n<section class="band"><div class="wrap"><article class="article prose">${body}</article></div></section>\n${T.cta(ctx)}\n${relHtml}`;
    const html = layout(p, {
      main, hasForm: false, ogImage: heroOg('house-exterior'), ogType: 'article',
      extraLD: ld({
        '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description,
        datePublished: p.date, dateModified: p.date, mainEntityOfPage: { '@type': 'WebPage', '@id': BASE + p.url },
        author: { '@type': 'Organization', name: site.name },
        publisher: { '@type': 'Organization', name: site.name, logo: { '@type': 'ImageObject', url: BASE + '/assets/logo.svg' } }
      })
    });
    write(P('docs', p.out), html);
    postCount++;
    sitemap.push({ loc: BASE + p.url, lastmod: p.date });
  }

  function postCard(p) {
    return `<article class="pcard" data-category="${esc(p.category)}"><p class="pmeta2"><time datetime="${p.date}">${fmtDate(p.date)}</time><span class="chip">${esc(p.category)}</span></p><h3><a href="${p.url}">${esc(p.title)}</a></h3><p>${esc(p.description)}</p></article>`;
  }

  // blog index
  {
    const ctx = pctx(blogPage.src);
    const cats = ['Building', 'Education'];
    const heroHtml = T.hero(ctx, blogPage, { crumbs: crumbsFor(blogPage), quoteHref: ctx.quoteHref });
    const list = posts.length ? `<div class="pcards list">${posts.map(postCard).join('')}</div>` : '<p>New articles are coming soon.</p>';
    const filters = `<div class="filters" hidden aria-label="Filter posts"><button type="button" class="fbtn" data-filter="" aria-pressed="true">All</button>${cats.map(c => `<button type="button" class="fbtn" data-filter="${c}" aria-pressed="false">${c}</button>`).join('')}</div>`;
    const main = `${heroHtml}\n${T.band(filters + list)}\n${T.cta(ctx)}`;
    const html = layout(blogPage, { main, hasForm: false, ogImage: heroOg('tools'), preload: heroPreload('tools') });
    write(P('docs', blogPage.out), html);
    pageCount++;
    sitemap.push({ loc: BASE + blogPage.url, lastmod: today });
  }

  // image credits (generated, noindex)
  {
    const cp = {
      kind: 'page', src: 'generated image credits', slug: 'image-credits', out: 'image-credits.html', url: '/image-credits',
      title: 'Image Credits | Skipton Builders',
      description: 'Credits and licences for the stock photographs used on the Skipton Builders website.',
      h1: 'Image credits', lead: 'Some photographs on this site are stock images used under free licences. They do not show work by Skipton Builders unless a caption says so.',
      hero: 'tools', type: 'page', noindex: true
    };
    claim(cp.out, cp.src);
    fixHero(cp);
    const ctx = pctx(cp.src);
    const heroHtml = T.hero(ctx, cp, { crumbs: crumbsFor(cp), quoteHref: ctx.quoteHref });
    const main = `${heroHtml}
${T.band(T.h2('Photographs and licences') + T.creditsList(images))}
${T.cta(ctx)}`;
    write(P('docs', cp.out), layout(cp, { main, hasForm: false, ogImage: heroOg(cp.hero), preload: heroPreload(cp.hero) }));
    pageCount++;
  }

  // ----- sitemap, robots -----
  sitemap.sort((x, y) => x.loc.localeCompare(y.loc));
  write(P('docs', 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    sitemap.map(s => `<url><loc>${esc(s.loc)}</loc><lastmod>${s.lastmod}</lastmod></url>`).join('\n') + '\n</urlset>\n');
  write(P('docs', 'robots.txt'), BASE_PATH ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);

  // ----- preview: prefix URLs (last step before output is final) -----
  const docs = P('docs');
  if (BASE_PATH) {
    for (const f of walk(docs).filter(x => x.endsWith('.html'))) fs.writeFileSync(f, prefixHtml(fs.readFileSync(f, 'utf8')));
  }

  // ----- link check -----
  const isFile = f => { try { return fs.statSync(f).isFile(); } catch (e) { return false; } };
  const resolves = u => {
    let p0 = u.split('#')[0].split('?')[0];
    try { p0 = decodeURIComponent(p0); } catch (e) { /* keep */ }
    if (p0 === '/' || p0 === '') return true;
    const base = path.join(docs, p0);
    return isFile(base) || isFile(base + '.html') || isFile(path.join(base, 'index.html'));
  };
  const broken = new Set();
  for (const f of walk(docs).filter(x => x.endsWith('.html'))) {
    const html = fs.readFileSync(f, 'utf8');
    const rel = path.relative(docs, f).split(path.sep).join('/');
    const urls = [];
    for (const m of html.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)) urls.push(m[1]);
    for (const m of html.matchAll(/\b(?:image)?srcset="([^"]*)"/g)) m[1].split(',').forEach(s => { const u = s.trim().split(/\s+/)[0]; if (u.startsWith('/')) urls.push(u); });
    for (let u of urls) {
      if (u.startsWith('//')) continue;
      if (BASE_PATH) {
        if (u === BASE_PATH || u.startsWith(BASE_PATH + '/') || u.startsWith(BASE_PATH + '?') || u.startsWith(BASE_PATH + '#')) u = u.slice(BASE_PATH.length) || '/';
        else { broken.add(`${rel} -> ${u} (missing base path)`); continue; }
      }
      if (!resolves(u)) broken.add(`${rel} -> ${u}`);
    }
  }
  [...broken].forEach(b => warn('broken link ' + b));

  console.log(`\nBuilt ${pageCount} pages, ${posts.length} posts in ${Date.now() - t0} ms`);
  console.log(`Inline CSS: ${Buffer.byteLength(css)} bytes, inline JS: ${Buffer.byteLength(js)} bytes`);
  console.log(`Warnings: ${warnings.length} (broken links: ${broken.size})`);
}

try { main(); } catch (e) {
  if (e instanceof BuildError) { console.error('\nBUILD ERROR: ' + e.message); process.exit(1); }
  throw e;
}
