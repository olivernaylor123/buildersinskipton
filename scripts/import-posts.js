#!/usr/bin/env node
// Converts saved Wix blog post pages into content/posts/**.html. Zero dependencies.
// Usage: node scripts/import-posts.js [inputDir]
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const INPUT = process.argv[2] || 'C:/Users/admin/AppData/Local/Temp/claude/s/785023287468/scratchpad/site/posts';
const OUT_POSTS = path.join(ROOT, 'content', 'posts');
const OUT_IMG = path.join(ROOT, 'src', 'assets', 'img', 'posts');
const SITEMAP_URL = 'https://www.buildersinskipton.com/blog-posts-sitemap.xml';
const LOGO_IDS = ['0044ee_af42084b', '0044ee_646502ea', '0044ee_514d32ce'];
const BUILDING_UNDATED = new Set(['wilkins-naylor', 'skipton-builders-provides-local-support']);

const stats = { rules: {}, unknownEntities: {} };
const bump = (k, n = 1) => { stats.rules[k] = (stats.rules[k] || 0) + n; };

// ---------- entities ----------
const NAMED = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', pound: '£', copy: '©', reg: '®', trade: '™',
  ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sbquo: '‚', bdquo: '„',
  hellip: '…', euro: '€', bull: '•', middot: '·', deg: '°', times: '×', divide: '÷', laquo: '«', raquo: '»',
  eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', ccedil: 'ç', uuml: 'ü', ouml: 'ö', auml: 'ä', iacute: 'í',
  oacute: 'ó', ntilde: 'ñ', frac12: '½', frac14: '¼', frac34: '¾', sect: '§', cent: '¢', yen: '¥', plusmn: '±',
  shy: '', zwnj: '', zwj: '', ensp: ' ', emsp: ' ', thinsp: ' ', rarr: '→', larr: '←', check: '✓',
};
function decode(s) {
  return s.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (m, e) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(cp); } catch (_) { return ''; }
    }
    if (Object.prototype.hasOwnProperty.call(NAMED, e)) return NAMED[e];
    stats.unknownEntities[e] = (stats.unknownEntities[e] || 0) + 1;
    return m;
  });
}
const escText = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ---------- text cleaning + mechanical fixes ----------
function cleanText(s) {
  s = s.replace(/[\u200B\u200C\u200D\uFEFF\u2060]/g, '').replace(/[\u00A0\u2007\u202F]/g, ' ');
  return s.replace(/[ \t\r\n]+/g, ' ');
}
function fixText(s) {
  const rules = [
    ['"Skipton Builders Ltd" -> "Skipton Builders"', /Skipton Builders Ltd/g, 'Skipton Builders'],
    ['"01756 532363" -> "01756 532024"', /01756 ?532363/g, '01756 532024'],
    ['"info@BuildersinSkipton.com" -> lower case', /info@BuildersinSkipton\.com/gi, 'info@buildersinskipton.com'],
    ['"&#x27;" artefact -> apostrophe', /&#x27;|&amp;#x27;/g, "'"],
  ];
  for (const [name, re, rep] of rules) {
    s = s.replace(re, m => {
      if (name.startsWith('"info@') && m === rep) return m; // already correct
      bump(name); return rep;
    });
  }
  return s;
}

// ---------- tiny HTML parser ----------
const VOID = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr', 'col']);
const SKIP = new Set(['svg', 'button', 'script', 'style', 'noscript', 'iframe', 'footer', 'form', 'select']);
function parse(html) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+|<)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[4] !== undefined) {
      if (m[4] === '<') continue;
      stack[stack.length - 1].children.push({ text: m[4] });
      continue;
    }
    if (m[2] === undefined) continue; // comment
    const tag = m[2].toLowerCase();
    if (m[1]) {
      for (let i = stack.length - 1; i > 0; i--) {
        if (stack[i].tag === tag) { stack.length = i; break; }
      }
      continue;
    }
    const attrs = {};
    const ar = /([^\s=\/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
    let a;
    while ((a = ar.exec(m[3]))) {
      attrs[a[1].toLowerCase()] = decode(a[2] !== undefined ? a[2] : a[3] !== undefined ? a[3] : a[4] !== undefined ? a[4] : '');
    }
    const node = { tag, attrs, children: [] };
    stack[stack.length - 1].children.push(node);
    const selfClose = /\/\s*$/.test(m[3]);
    if (!VOID.has(tag) && !selfClose) stack.push(node);
  }
  return root;
}
function walk(node, fn) {
  if (node.text !== undefined) return;
  if (fn(node) === false) return;
  for (const c of node.children) walk(c, fn);
}
function findAll(node, pred, out = []) {
  walk(node, n => { if (pred(n)) out.push(n); });
  return out;
}
function textOf(node) {
  if (node.text !== undefined) return decode(node.text);
  if (SKIP.has(node.tag)) return '';
  if (node.tag === 'br') return ' ';
  return node.children.map(textOf).join('');
}

// ---------- links ----------
function normHref(href) {
  href = (href || '').trim();
  const m = href.match(/^(?:https?:)?\/\/(?:www\.)?buildersinskipton\.com(\/[^?#]*)?([?#].*)?$/i);
  if (m) {
    let p = m[1] || '/';
    if (p.length > 1) p = p.replace(/\/+$/, '');
    if (p === '/home') p = '/';
    return p + (m[2] || '');
  }
  return href;
}

// ---------- inline conversion ----------
// Produces list of segments (split at <br>); each segment is a list of runs {t, b, i, href}
function inlineRuns(node, fmt, segs) {
  if (node.text !== undefined) {
    const t = decode(node.text);
    if (t) segs[segs.length - 1].push({ t, b: fmt.b, i: fmt.i, href: fmt.href });
    return;
  }
  if (SKIP.has(node.tag)) return;
  if (node.tag === 'br') { segs.push([]); return; }
  const f = Object.assign({}, fmt);
  const tag = node.tag;
  const style = node.attrs.style || '';
  if (tag === 'b' || tag === 'strong') f.b = true;
  if (tag === 'i' || tag === 'em') f.i = true;
  if (/font-weight\s*:\s*(bold|[7-9]00)/i.test(style)) f.b = true;
  if (tag === 'a' && (node.attrs.href || '').trim()) f.href = node.attrs.href.trim();
  for (const c of node.children) inlineRuns(c, f, segs);
}
function runsText(runs) { return cleanText(runs.map(r => r.t).join('')).trim(); }

function renderRuns(runs, opts) {
  // opts.noBold: ignore bold
  // Merge into nested html: a > strong > em
  const clean = runs.map(r => ({ t: cleanText(r.t), b: opts.noBold ? false : r.b, i: r.i, href: r.href }));
  function group(list, level) {
    if (!list.length) return '';
    const key = r => level === 0 ? (r.href === undefined ? '' : 'h:' + r.href) : level === 1 ? (r.b ? 'b' : '') : (r.i ? 'i' : '');
    let out = '';
    let k = 0;
    while (k < list.length) {
      let j = k;
      while (j < list.length && key(list[j]) === key(list[k])) j++;
      const chunk = list.slice(k, j);
      let inner;
      if (level === 2) inner = chunk.map(r => escText(r.t)).join('');
      else inner = group(chunk, level + 1);
      const kk = key(list[k]);
      if (level === 0 && kk) inner = '<a href="' + escAttr(normHref(list[k].href)) + '">' + inner + '</a>';
      else if (level === 1 && kk) inner = '<strong>' + inner + '</strong>';
      else if (level === 2 && kk) inner = '<em>' + inner + '</em>';
      out += inner;
      k = j;
    }
    return out;
  }
  let html = group(clean, 0);
  // move edge whitespace outside formatting tags, drop empty ones
  for (let n = 0; n < 3; n++) {
    html = html
      .replace(/<(strong|em)>(\s+)/g, '$2<$1>')
      .replace(/(\s+)<\/(strong|em)>/g, '</$2>$1')
      .replace(/(<a href="[^"]*">)(\s+)/g, '$2$1')
      .replace(/(\s+)<\/a>/g, '</a>$1')
      .replace(/<(strong|em)><\/\1>/g, '')
      .replace(/<\/strong>(\s*)<strong>/g, '$1')
      .replace(/<\/em>(\s*)<em>/g, '$1');
  }
  // drop links with empty text (keep nothing)
  html = html.replace(/<a href="[^"]*">(?:\s*<(?:strong|em)>\s*<\/(?:strong|em)>)*\s*<\/a>/g, '');
  html = html.replace(/ {2,}/g, ' ').trim();
  return html;
}

function htmlToPlain(html) { return decode(html.replace(/<[^>]+>/g, '')); }

// ---------- block conversion ----------
function blockFromRuns(runs, tagName, ctx) {
  const html = renderRuns(runs, {});
  const plain = htmlToPlain(html).trim();
  if (!plain) return '';
  return `<${tagName}>${html}</${tagName}>`;
}

function convertParagraph(node, ctx, out) {
  const segs = [[]];
  inlineRuns(node, { b: false, i: false, href: undefined }, segs);
  for (const runs of segs) {
    const clean = runs.filter(r => cleanText(r.t).trim() !== '' || true);
    const text = runsText(clean);
    if (!text) continue;
    // all-bold short paragraph -> h3
    const nonSpace = clean.filter(r => cleanText(r.t).trim() !== '');
    const allBold = nonSpace.length > 0 && nonSpace.every(r => r.b);
    if (allBold && text.length < 90 && !/\.$/.test(text)) {
      const html = renderRuns(clean, { noBold: true });
      if (htmlToPlain(html).trim()) { out.push(`<h3>${html}</h3>`); ctx.boldHeadings++; continue; }
    }
    const h = renderRuns(clean, {});
    if (htmlToPlain(h).trim()) out.push(`<p>${h}</p>`);
  }
}

function inlineHtmlOf(node) {
  const segs = [[]];
  inlineRuns(node, { b: false, i: false, href: undefined }, segs);
  // join segments with a space
  const runs = [];
  segs.forEach((s, idx) => { if (idx) runs.push({ t: ' ', b: false, i: false, href: undefined }); runs.push(...s); });
  return renderRuns(runs, {});
}

function convertList(node, ctx) {
  const tag = node.tag;
  let html = '';
  for (const li of node.children) {
    if (li.text !== undefined || li.tag !== 'li') continue;
    // inline content = everything except nested lists
    const inlineNode = { tag: 'li', attrs: {}, children: li.children.filter(c => c.text !== undefined || (c.tag !== 'ul' && c.tag !== 'ol')) };
    // paragraphs inside li: separate with space
    const inl = inlineHtmlOf(inlineNode);
    let nested = '';
    for (const c of li.children) {
      if (c.text === undefined && (c.tag === 'ul' || c.tag === 'ol')) nested += convertList(c, ctx);
    }
    // nested lists may be wrapped in divs; search deeper
    if (!nested) {
      for (const sub of findAll(li, n => (n.tag === 'ul' || n.tag === 'ol') && n !== li)) {
        // only top-level nested lists
        nested += '';
      }
    }
    if (!htmlToPlain(inl).trim() && !nested) continue;
    html += `<li>${inl}${nested}</li>`;
  }
  return html ? `<${tag}>${html}</${tag}>` : '';
}

function convertBlocks(node, ctx, out) {
  for (const c of node.children) {
    if (c.text !== undefined) {
      // stray text at block level
      const t = cleanText(decode(c.text)).trim();
      if (t) out.push(`<p>${escText(t)}</p>`);
      continue;
    }
    const tag = c.tag;
    if (SKIP.has(tag)) continue;
    if (tag === 'p') { convertParagraph(c, ctx, out); continue; }
    if (/^h[1-6]$/.test(tag)) {
      const lvl = (tag === 'h1' || tag === 'h2') ? 'h2' : 'h3';
      const html = inlineHtmlOf(c).replace(/<\/?strong>/g, '');
      if (htmlToPlain(html).trim()) out.push(`<${lvl}>${html}</${lvl}>`);
      continue;
    }
    if (tag === 'ul' || tag === 'ol') { const h = convertList(c, ctx); if (h) out.push(h); continue; }
    if (tag === 'blockquote') {
      const inner = [];
      convertBlocks(c, ctx, inner);
      const innerP = inner.filter(x => /^<p>/.test(x)).join('');
      const rest = inner.filter(x => !/^<p>/.test(x)).join('');
      if (innerP || rest) out.push(`<blockquote>${innerP}${rest}</blockquote>`);
      continue;
    }
    if (tag === 'figure' || tag === 'wow-image' || tag === 'img') { convertImage(c, ctx, out); continue; }
    // container: recurse (also catches inline-only containers with text)
    convertBlocks(c, ctx, out);
  }
}

function convertImage(node, ctx, out) {
  const imgs = node.tag === 'img' ? [node] : findAll(node, n => n.tag === 'img');
  const wows = node.tag === 'wow-image' ? [node] : findAll(node, n => n.tag === 'wow-image');
  const img = imgs[0];
  if (!img) return;
  const src = img.attrs.src || '';
  const m = src.match(/\/media\/([^\/]+)/);
  if (!m) return;
  const id = m[1];
  if (LOGO_IDS.some(l => id.startsWith(l))) return;
  let w = 0, h = 0;
  if (wows[0] && wows[0].attrs['data-image-info']) {
    try {
      const d = JSON.parse(wows[0].attrs['data-image-info']).imageData;
      w = d.width; h = d.height;
    } catch (_) { /* ignore */ }
  }
  if (!w || !h) {
    const fm = (img.attrs['data-pin-media'] || src).match(/w_(\d+),h_(\d+)/);
    if (fm) { w = +fm[1]; h = +fm[2]; }
  }
  const alt = (img.attrs.alt || '').trim();
  ctx.images.push({ id, w, h, alt });
  out.push(`@@IMG${ctx.images.length - 1}@@`);
}

// ---------- download ----------
async function download(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const b = Buffer.from(await r.arrayBuffer());
      if (b.length < 12 || b.slice(8, 12).toString('latin1') !== 'WEBP') throw new Error('not WEBP');
      return b;
    } catch (e) {
      if (attempt === 2) throw e;
    }
  }
}

// ---------- main ----------
function firstMatch(s, re) { const m = s.match(re); return m ? m[1] : ''; }

function makeDescription(metaDesc, bodyParas) {
  const meta = fixText(cleanText(decode(metaDesc || ''))).trim();
  if (meta.length >= 110 && meta.length <= 165) return { d: meta, src: 'meta' };
  const text = bodyParas.join(' ').replace(/\s+/g, ' ').trim();
  if (text.length <= 160) return { d: text.replace(/\s+$/, ''), src: 'body-short' };
  const win = text.slice(0, 161);
  // prefer a sentence end between 150 and 160
  let end = -1;
  for (let i = 160; i >= 149; i--) {
    if (/[.!?]/.test(win[i - 1]) && (win[i] === ' ' || i === 160)) { end = i; break; }
  }
  if (end > 0) return { d: text.slice(0, end).trim(), src: 'body-sentence' };
  let cut = win.lastIndexOf(' ', 160);
  if (cut < 150) cut = 160;
  let d = text.slice(0, cut).replace(/[\s,;:\-–—(\/&]+$/, '');
  // cut ended exactly on a sentence end?
  if (/[.!?]$/.test(d)) return { d, src: 'body-sentence' };
  return { d: d + '…', src: 'body-cut' };
}

async function main() {
  let sitemap = '';
  try {
    const r = await fetch(SITEMAP_URL, { headers: { 'User-Agent': 'Mozilla/5.0' }, redirect: 'follow' });
    sitemap = await r.text();
  } catch (e) { console.error('sitemap fetch failed:', e.message); }
  const lastmod = {};
  for (const m of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = firstMatch(m[1], /<loc>([^<]+)<\/loc>/);
    const lm = firstMatch(m[1], /<lastmod>([^<]+)<\/lastmod>/);
    if (loc && lm) lastmod[loc.replace(/\/+$/, '').toLowerCase()] = lm.slice(0, 10);
  }

  const files = fs.readdirSync(INPUT).filter(f => f.endsWith('.html')).sort();
  fs.mkdirSync(OUT_IMG, { recursive: true });
  let written = 0, imgTotal = 0;
  const results = [];
  for (const f of files) {
    const rel = f.replace(/\.html$/, '').replace(/^single-post__/, '').split('__').join('/');
    const html = fs.readFileSync(path.join(INPUT, f), 'utf8');

    const a = html.indexOf('data-hook="post-description"');
    let b = html.indexOf('data-hook="post-footer"');
    if (a < 0 || b < 0) { console.error('NO BODY', f); continue; }
    b = html.lastIndexOf('<footer', b);
    const start = html.lastIndexOf('<section', a);
    const bodyTree = parse(html.slice(start, b));

    const hm = html.match(/<h1[^>]*data-hook="post-title"[^>]*>([\s\S]*?)<\/h1>/);
    const title = fixText(cleanText(decode((hm ? hm[1] : '').replace(/<[^>]+>/g, '')))).trim();

    const ctx = { images: [], boldHeadings: 0 };
    const blocks = [];
    convertBlocks(bodyTree, ctx, blocks);

    const slug = rel.split('/').pop();
    const dated = /^\d{4}\/\d{2}\/\d{2}\//.test(rel);

    // images
    const imgHtml = [];
    for (let n = 0; n < ctx.images.length; n++) {
      const im = ctx.images[n];
      let W, H, url;
      if (im.w && im.h) {
        W = Math.min(1200, im.w); H = Math.round(im.h * W / im.w);
        url = `https://static.wixstatic.com/media/${im.id}/v1/fill/w_${W},h_${H},al_c,q_80,enc_webp,quality_auto/img.webp`;
      } else {
        W = 1200; H = 0;
        url = `https://static.wixstatic.com/media/${im.id}/v1/fit/w_1200,h_1200,al_c,q_80,enc_webp,quality_auto/img.webp`;
      }
      const buf = await download(url);
      const name = `${slug}-${n + 1}.webp`;
      fs.writeFileSync(path.join(OUT_IMG, name), buf);
      imgTotal++;
      const alt = fixText(cleanText(im.alt)).trim() || title;
      imgHtml.push(`<img src="/assets/img/posts/${name}" alt="${escAttr(alt)}"${H ? ` width="${W}" height="${H}"` : ` width="${W}"`} loading="lazy">`);
    }
    const body = blocks.map(x => x.replace(/^@@IMG(\d+)@@$/, (_, i) => imgHtml[+i])).join('\n');

    // mechanical text fixes applied to text nodes of the final body
    const fixedBody = body.replace(/(^|>)([^<]+)(?=<|$)/g, (m0, pre, txt) => pre + fixText(txt));

    // word / link counts
    const plain = htmlToPlain(fixedBody.replace(/<img[^>]*>/g, ' ').replace(/<\/(p|h2|h3|li|blockquote|ul|ol)>/g, ' '));
    const words = plain.split(/\s+/).filter(Boolean).length;
    const links = (fixedBody.match(/<a href=/g) || []).length;

    const paras = blocks.filter(x => /^<p>/.test(x)).map(x => htmlToPlain(fixText(x)).trim());
    const metaDesc = firstMatch(html, /<meta\s+name="description"\s+content="([^"]*)"/i) ||
      firstMatch(html, /<meta\s+content="([^"]*)"\s+name="description"/i);
    const desc = makeDescription(metaDesc, paras.length ? paras : [plain]);

    let date = '';
    if (dated) date = rel.slice(0, 10).replace(/\//g, '-');
    else {
      const dp = firstMatch(html, /"datePublished":"(\d{4}-\d{2}-\d{2})/);
      date = dp || lastmod[('https://www.buildersinskipton.com/single-post/' + rel).toLowerCase()] || '';
    }
    const category = (dated || BUILDING_UNDATED.has(rel)) ? 'Building' : 'Education';

    const outPath = path.join(OUT_POSTS, rel + '.html');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const fm = `---\ntitle: ${title}\ndescription: ${desc.d}\ndate: ${date}\ncategory: ${category}\n---\n`;
    fs.writeFileSync(outPath, fm + fixedBody + '\n');
    written++;
    results.push({ rel, words, desc: desc.src });
    console.log(`${path.relative(ROOT, outPath).replace(/\\/g, '/')}\twords=${words}\tlinks=${links}\timages=${ctx.images.length}`);
  }
  console.log(`\nWrote ${written} posts, ${imgTotal} images.`);
  console.log('Replacements:', JSON.stringify(stats.rules, null, 1));
  if (Object.keys(stats.unknownEntities).length) console.log('Unknown entities:', JSON.stringify(stats.unknownEntities));
  fs.writeFileSync('C:/Users/admin/AppData/Local/Temp/claude/s/785023287468/scratchpad/import-posts-last.json', JSON.stringify({ rules: stats.rules, results }, null, 1));
}
main().catch(e => { console.error(e); process.exit(1); });
