'use strict';
// HTML components for the Skipton Builders static site. No dependencies.

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const ICONS = {
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  caret: '<path d="M6 9l6 6 6-6"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z"/>',
  bars: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  damp: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  ext: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M12 12v5M9.5 14.5h5"/>',
  loft: '<path d="M3 20l9-15 9 15z"/><path d="M9.5 20v-4h5v4"/>',
  garage: '<path d="M3 20V9l9-5 9 5v11"/><path d="M7 20v-7h10v7M7 16h10"/>',
  kitchen: '<rect x="4" y="3" width="16" height="18" rx="1.5"/><path d="M4 12h16M10 7.5h4M10 16.5h4"/>',
  window: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M12 3v18M4 12h16"/>',
  roof: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5"/>',
  joiner: '<path d="M14 5l5 5-2 2-5-5z"/><path d="M13 8L4 17l3 3 9-9"/>',
  plumb: '<path d="M4 8h9a3 3 0 0 1 3 3v2"/><path d="M4 5v6M13 8V5M10 5h6"/><path d="M16 16s2 2 2 3.2a2 2 0 0 1-4 0C14 18 16 16 16 16z"/>',
  plaster: '<path d="M4 20l9-9"/><path d="M12 5l7 7-5 3-5-5z"/>',
  elec: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'
};

function sprite() {
  return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    Object.keys(ICONS).map(k => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</symbol>`).join('') +
    '</defs></svg>';
}
const ic = (n, c) => `<svg class="${c || 'ic'}" width="24" height="24" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

function logo(white, cls) {
  const mark = (bg, roof, stroke, ground) => `<rect width="48" height="48" rx="11" fill="${bg}"/><g fill="${roof}" stroke="${stroke}" stroke-width="2.2" stroke-linejoin="round"><path d="M5.5 37V28.2L12 21.4L18.5 28.2V37Z"/><path d="M29.5 37V28.2L36 21.4L42.5 28.2V37Z"/><path d="M26.8 15.6V8.2H32.2V21.8Z"/><path d="M14.5 37V23.4L24 12.2L33.5 23.4V37Z"/></g><g fill="${stroke}"><rect x="21.6" y="28.4" width="4.8" height="8.6" rx=".6"/><rect x="10.4" y="29.6" width="3.2" height="3.2"/><rect x="34.4" y="29.6" width="3.2" height="3.2"/></g><path d="M7 39.5H41" stroke="${ground}" stroke-width="3" stroke-linecap="round"/>`;
  const word = (c1, c2) => `<text x="58" y="24" font-family="system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" font-size="24" font-weight="800" letter-spacing="-0.02em" fill="${c1}">Skipton</text><text x="59" y="41" font-family="system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" font-size="11.5" font-weight="700" letter-spacing="0.3em" fill="${c2}">BUILDERS</text>`;
  const m = white ? mark('#2c5c9a', '#ffffff', '#2c5c9a', '#f2a51c') : mark('#17335c', '#ffffff', '#17335c', '#f2a51c');
  const w = white ? word('#ffffff', '#f2a51c') : word('#17335c', '#2c5c9a');
  return `<svg class="${cls || 'logo'}" viewBox="0 0 160 48" width="160" height="48" role="img" aria-label="Skipton Builders"><title>Skipton Builders</title>${m}${w}</svg>`;
}

// ---------- header / footer ----------
function header(site, quoteHref) {
  const desk = site.nav.map(n => {
    if (n.mega) {
      return `<li class="has-sub mega"><button type="button" class="nl sub-btn" aria-expanded="false">${esc(n.label)}${ic('caret', 'car')}</button><div class="sub">` +
        n.children.map(t => `<div class="col"><a class="th" href="${t.href}">${esc(t.label)}</a>${(t.children || []).map(c => `<a href="${c.href}">${esc(c.label)}</a>`).join('')}</div>`).join('') + '</div></li>';
    }
    if (n.children) {
      return `<li class="has-sub"><a class="nl" href="${n.href}">${esc(n.label)}</a><button type="button" class="sub-btn car-btn" aria-expanded="false" aria-label="Show ${esc(n.label)} menu">${ic('caret', 'car')}</button><ul class="sub">` +
        n.children.map(c => `<li><a href="${c.href}">${esc(c.label)}</a></li>`).join('') + '</ul></li>';
    }
    return `<li><a class="nl" href="${n.href}">${esc(n.label)}</a></li>`;
  }).join('');
  const mob = site.nav.map(n => {
    if (n.mega) {
      return `<details><summary>${esc(n.label)}</summary><div class="ml">` +
        n.children.map(t => `<a class="mt" href="${t.href}">${esc(t.label)}</a>` + (t.children ? `<div class="mtr">${t.children.map(c => `<a href="${c.href}">${esc(c.label)}</a>`).join('')}</div>` : '')).join('') + '</div></details>';
    }
    if (n.children) {
      return `<details><summary>${esc(n.label)}</summary><div class="ml"><a class="mt" href="${n.href}">All ${esc(n.label.toLowerCase())}</a>` +
        n.children.map(c => `<a href="${c.href}">${esc(c.label)}</a>`).join('') + '</div></details>';
    }
    return `<a class="mtop" href="${n.href}">${esc(n.label)}</a>`;
  }).join('');
  return `<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="hdr-in">
<a class="logo-link" href="/" aria-label="Skipton Builders home">${logo(false, 'logo')}</a>
<nav class="nav-wrap" aria-label="Main"><ul class="nav">${desk}</ul></nav>
<a class="hphone" href="${site.phoneHref}">${ic('phone')}<span>${esc(site.phone)}</span><span class="vh">Call us</span></a>
<a class="btn btn-a btn-s hq" href="${quoteHref}">Get a free quote</a>
<a class="hphone-m" href="${site.phoneHref}" aria-label="Call ${esc(site.phone)}">${ic('phone')}</a>
<a class="menu-btn" href="#site-footer" aria-expanded="false" aria-controls="mpanel">${ic('bars')}<span>Menu</span></a>
</div>
<div class="mpanel" id="mpanel" hidden><nav aria-label="Mobile">${mob}</nav>
<div class="mbtns"><a class="btn btn-a" href="${quoteHref}">Get a free quote</a><a class="btn btn-n" href="${site.phoneHref}">${ic('phone')}Call ${esc(site.phone)}</a></div></div>
</header>`;
}

function footer(site, year) {
  const nav = l => site.nav.find(n => n.label === l);
  const link = c => `<li><a href="${c.href}">${esc(c.label)}</a></li>`;
  const areas = nav('Areas').children.map(link).join('');
  const svc = nav('Services');
  const services = [`<li><a href="${svc.href}">All services</a></li>`].concat(svc.children.map(link)).join('');
  const more = [
    ['Landlord Services', '/landlord-services-letting-agents'], ['Letting Agents Skipton', '/letting-agents-skipton'],
    ['Naylor Homes Ltd', '/naylor-homes-ltd'], ['Blog', '/blog'], ['Testimonials', '/testimonials'], ['Contact Us', '/contact-us']
  ].map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('');
  const a = site.address;
  return `<footer class="ftr" id="site-footer"><div class="wrap ftr-grid">
<div class="fcol fabout"><a href="/" aria-label="Skipton Builders home">${logo(true, 'logo flogo')}</a>
<p class="smallcaps">Builders &middot; Joiners &middot; Plumbers &middot; Electricians</p>
<p>Trusted builders, joiners, plumbers, plasterers and electricians in Skipton and the surrounding area.</p>
<ul class="clist"><li>${ic('phone')}<a href="${site.phoneHref}">${esc(site.phone)}</a></li><li>${ic('mail')}<a href="mailto:${site.email}">${esc(site.email)}</a></li><li>${ic('pin')}<span>${esc(a.street)}, ${esc(a.town)} ${esc(a.postcode)}</span></li></ul></div>
<div class="fcol"><h2>Areas</h2><ul>${areas}</ul></div>
<div class="fcol"><h2>Services</h2><ul>${services}</ul></div>
<div class="fcol"><h2>More</h2><ul>${more}</ul></div>
</div><div class="fbar"><div class="wrap"><p>&copy; ${year} Skipton Builders. ${esc(site.legal)} <a class="fcred" href="/image-credits">Image credits</a></p></div></div></footer>
<div class="mbar"><a class="btn btn-n" href="${site.phoneHref}">${ic('phone')}Call</a><a class="btn btn-a" href="${esc(site._mbarQuote)}">Free quote</a></div>`;
}

// ---------- images ----------
function pickW(widths, target) {
  return widths.reduce((b, w) => Math.abs(w - target) < Math.abs(b - target) ? w : b, widths[0]);
}
function stockUrls(ctx, key) {
  const im = ctx.images[key];
  if (!im) return null;
  const widths = im.widths && im.widths.length ? im.widths : [800];
  const base = `/assets/img/stock/${key}-`;
  const set = ext => widths.map(w => `${base}${w}.${ext} ${w}w`).join(', ');
  return { im, widths, base, avif: set('avif'), webp: set('webp'), src: `${base}${pickW(widths, 800)}.webp`, og: `${base}${pickW(widths, 1200)}.webp` };
}
function picture(ctx, key, alt, o) {
  o = o || {};
  const u = stockUrls(ctx, key);
  if (!u) {
    ctx.warn(`image "${key}" is not in images.json (page ${ctx.cur})`);
    return o.hero ? '' : `<div class="img-ph" style="aspect-ratio:3/2" role="img" aria-label="${esc(alt || '')}"></div>`;
  }
  const a = o.hero ? '' : (alt ? alt : (u.im.alt || ''));
  const sizes = o.sizes || '(min-width:1180px) 1180px, 100vw';
  return `<picture><source type="image/avif" srcset="${u.avif}" sizes="${sizes}"><source type="image/webp" srcset="${u.webp}" sizes="${sizes}"><img src="${u.src}" width="${u.im.w}" height="${u.im.h}" alt="${esc(a)}" ${o.hero ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"${o.cls ? ` class="${o.cls}"` : ''}></picture>`;
}

function sideFig(ctx, key) {
  const inner = stockUrls(ctx, key) ? picture(ctx, key, '', { sizes: '(min-width:1024px) 480px, 100vw' }) : '<div class="img-ph" style="aspect-ratio:4/3" aria-hidden="true"></div>';
  return `<figure class="side">${inner}</figure>`;
}

// ---------- hero ----------
function hero(ctx, page, o) {
  const crumbs = o.crumbs && o.crumbs.length ? `<nav class="crumbs" aria-label="Breadcrumb"><ol>${o.crumbs.map((c, i) => i === o.crumbs.length - 1 ? `<li aria-current="page">${esc(c.name)}</li>` : `<li><a href="${c.href}">${esc(c.name)}</a></li>`).join('')}</ol></nav>` : '';
  const site = ctx.site;
  const img = o.noImage ? '' : picture(ctx, page.hero, '', { hero: true, sizes: '100vw' });
  const meta = o.meta ? `<p class="pmeta">${o.meta}</p>` : '';
  const btns = o.noButtons ? '' : `<div class="hbtns"><a class="btn btn-a" href="${o.quoteHref}">Get a free quote</a><a class="btn btn-o" href="${site.phoneHref}">Call ${esc(site.phone)}</a></div>
<ul class="ticks"><li>${ic('check')}Free, no-obligation quotes</li><li>${ic('check')}All trades in one team</li><li>${ic('check')}7 days a week</li></ul>`;
  const lead = page.lead ? `<p class="lead">${esc(page.lead)}</p>` : '';
  return `<section class="hero${o.home ? ' hero-home' : ''}${o.plain ? ' hero-plain' : ''}">${img}<div class="hero-in">${crumbs}<h1>${esc(page.h1)}</h1>${meta}${lead}${btns}</div></section>`;
}

// ---------- band helper ----------
function band(inner, o) {
  o = o || {};
  return `<section class="band${o.alt ? ' alt' : ''}${o.merged ? ' merged' : ''}${o.cls ? ' ' + o.cls : ''}"${o.id ? ` id="${o.id}"` : ''}><div class="wrap">${inner}</div></section>`;
}
const h2 = t => `<h2 class="h2">${esc(t)}</h2>`;

// ---------- components ----------
function btnPair(site) {
  return `<div class="hbtns"><a class="btn btn-a" href="${site.phoneHref.replace('tel:', 'tel:')}">Call ${esc(site.phone)}</a><a class="btn btn-o" href="/contact-us#quote">Get a free quote</a></div>`;
}
function cta(ctx) {
  const s = ctx.site;
  return `<section class="band cta"><div class="wrap"><h2 class="h2">Ready to start your project?</h2><p>Call ${esc(s.phone)} or send us a message for a free quote.</p><div class="hbtns"><a class="btn btn-a" href="${s.phoneHref}">Call ${esc(s.phone)}</a><a class="btn btn-o" href="${ctx.quoteHref}">Get a free quote</a></div></div></section>`;
}
function form(ctx) {
  const s = ctx.site, a = s.address;
  return `<section class="band alt form-sec" id="quote"><div class="wrap form-grid">
<div class="form-info"><h2 class="h2">Get your free, no-obligation quote</h2><p>Tell us about your project. We aim to respond within 24 hours.</p>
<ul class="clist big"><li>${ic('phone')}<a href="${s.phoneHref}">${esc(s.phone)}</a></li><li>${ic('mail')}<a href="mailto:${s.email}">${esc(s.email)}</a></li><li>${ic('pin')}<span>${esc(a.street)}, ${esc(a.town)} ${esc(a.postcode)}</span></li></ul></div>
<form class="form-card" method="post" action="${esc(s.formAction)}" data-next="/thank-you">
<p class="form-title">Get your free quote</p>
<input type="hidden" name="access_key" value="ab7bd4a6-be83-4de5-873c-1bd9b904abc0"><input type="hidden" name="subject" value="New enquiry from buildersinskipton.com"><input type="hidden" name="from_name" value="Skipton Builders website"><input type="hidden" name="redirect" value="https://www.buildersinskipton.com/thank-you">
<div class="hp" aria-hidden="true"><input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></div>
<div class="fld"><label for="f-name">Name *</label><input id="f-name" name="name" type="text" autocomplete="name" required></div>
<div class="fld"><label for="f-email">Email *</label><input id="f-email" name="email" type="email" autocomplete="email" required></div>
<div class="fld"><label for="f-phone">Phone *</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" required></div>
<div class="fld"><label for="f-pc">Post Code *</label><input id="f-pc" name="postcode" type="text" autocomplete="postal-code" required></div>
<div class="fld"><label for="f-msg">Message *</label><textarea id="f-msg" name="message" rows="4" required></textarea></div>
<button class="btn btn-a btn-full" type="submit">Send enquiry</button>
<p class="form-err" role="alert" hidden>Sorry, your enquiry was not sent. Please try again or call us on 01756 532024.</p>
<p class="small">We use your details only to reply to your enquiry.</p></form></div></section>`;
}

function stars() { return `<span class="stars" role="img" aria-label="5 out of 5 stars">${ic('star', 'st').repeat(5)}</span>`; }
function testimonials(ctx, arg, o) {
  const all = ctx.testimonials || {};
  let ids;
  if (arg === 'all') ids = Object.keys(all);
  else if (arg) ids = arg.split(',').map(s => s.trim()).filter(Boolean);
  else ids = ['james-h', 'amy-w', 'anne-f'];
  const cards = [];
  for (const id of ids) {
    const t = all[id];
    if (!t) { ctx.warn(`testimonial "${id}" not found (page ${ctx.cur})`); continue; }
    cards.push(`<figure class="tcard">${stars()}<blockquote><p>${esc(t.quote)}</p></blockquote><figcaption><strong>${esc(t.name)}</strong><span>${esc(t.town)} &ndash; ${esc(t.job)}</span></figcaption></figure>`);
  }
  if (!cards.length) return '';
  return band(h2('What our customers say') + `<div class="tgrid${arg === 'all' ? ' masonry' : ''}">${cards.join('')}</div>`, o);
}

function cardsBand(headingText, cards, g, o) {
  return band((o.merged ? '' : h2(headingText)) + `<div class="grid ${g}">${cards}</div>`, o);
}
const card = (href, icon, title, text) => `<a class="card" href="${href}"><span class="ico">${ic(icon)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p><span class="more">Learn more &rarr;</span></a>`;

const TRADE_INFO = {
  Joiners: ['joiner', 'Kitchens, doors, skirting boards and bespoke joinery.'],
  Plumbers: ['plumb', 'Heating, bathrooms, leaks and new installations.'],
  Plasterers: ['plaster', 'Skim coats, full re-plasters and smooth finishes.'],
  Electricians: ['elec', 'Rewiring, lighting, sockets and safety checks.']
};
function trades(ctx, town, o) {
  const t = (town || 'Skipton').trim();
  const cards = Object.keys(TRADE_INFO).map(tr => card(`/${tr.toLowerCase()}in${t.toLowerCase()}`, TRADE_INFO[tr][0], `${tr} in ${t}`, TRADE_INFO[tr][1])).join('');
  return cardsBand(`Our trades in ${t}`, cards, 'g4', o);
}
const SERVICES = [
  ['/dampproofing', 'damp', 'Damp Proofing', 'Treat rising damp and replaster with a lasting finish.'],
  ['/kitchenextensions', 'ext', 'Kitchen Extensions', 'Add space and light with a well-built extension.'],
  ['/loftconversionsinskipton', 'loft', 'Loft Conversions', 'Turn unused roof space into a bedroom or office.'],
  ['/garageconversions', 'garage', 'Garage Conversions', 'Convert your garage into a usable living space.'],
  ['/kitchenfitters', 'kitchen', 'Kitchen Fitters', 'Supply and fit, or fit only, to a high standard.'],
  ['/windowfitters', 'window', 'Window Fitters', 'uPVC windows and doors, supplied and fitted.'],
  ['/flatroofrepairs', 'roof', 'Flat Roof Repairs', 'Repairs and replacements that keep the water out.']
];
function services(ctx, o) {
  return cardsBand('Our building services', SERVICES.map(s => card(s[0], s[1], s[2], s[3])).join(''), 'g4', o);
}
const townCard = (ctx, t) => {
  const u = stockUrls(ctx, 'town-' + t.toLowerCase());
  if (!u) return card('/' + t.toLowerCase(), 'pin', `Builders in ${t}`, `Local trades for homes in ${t}.`);
  const w = u.widths.includes(480) && u.widths.includes(800) ? [480, 800] : u.widths;
  const set = ext => w.map(x => `${u.base}${x}.${ext} ${x}w`).join(', ');
  const sizes = '(min-width:1024px) 360px, (min-width:640px) 50vw, 100vw';
  const pic = `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${u.base}${pickW(w, 800)}.webp" srcset="${set('webp')}" sizes="${sizes}" width="${u.im.w}" height="${u.im.h}" alt="" loading="lazy" decoding="async"></picture>`;
  return `<a class="card card-img" href="/${t.toLowerCase()}">${pic}<h3>Builders in ${esc(t)}</h3><p>Local trades for homes in ${esc(t)}.</p><span class="more">Learn more &rarr;</span></a>`;
};
function areas(ctx, o) {
  const cards = ctx.site.towns.map(t => townCard(ctx, t)).join('');
  return cardsBand('Areas we cover', cards, 'g3', o);
}

function reviews(ctx, o) {
  return band(`<a class="badge" href="/testimonials"><img src="/assets/img/trustpilot.png" width="1000" height="188" alt="Trustpilot 5 star rating" loading="lazy" decoding="async"><span>Read our customer reviews</span></a>`, Object.assign({}, o, { cls: 'slim' }));
}

function creditsList(images) {
  const items = Object.keys(images).sort().filter(k => images[k].source).map(k => {
    const im = images[k];
    const widths = im.widths && im.widths.length ? im.widths : [480];
    const w = widths.includes(480) ? 480 : widths[0];
    const h = Math.round(96 * im.h / im.w);
    const lic = im.license ? (im.licenseUrl ? `<a href="${esc(im.licenseUrl)}" rel="noopener nofollow">${esc(im.license)}</a>` : esc(im.license)) : 'Public domain / CC0';
    return `<li><img src="/assets/img/stock/${k}-${w}.webp" width="96" height="${h}" alt="" loading="lazy" decoding="async"><div><p class="cr-alt">${esc(im.alt || k)}</p><p class="cr-meta">Photo: ${esc(im.credit || 'Unknown')} &middot; ${lic} &middot; <a href="${esc(im.source)}" rel="noopener nofollow">Source</a></p></div></li>`;
  });
  return `<ul class="credits">${items.join('')}</ul>`;
}

function gallery(ctx, o) {
  const g = ctx.gallery;
  if (!Array.isArray(g) || !g.length) { ctx.warn(`gallery.json missing or empty; {{gallery}} skipped (page ${ctx.cur})`); return ''; }
  const figs = g.map(it => {
    const widths = it.widths && it.widths.length ? it.widths : [800];
    const base = `/assets/img/work/${it.key}-`;
    const exts = it.ext && it.ext.length ? it.ext : ['jpg'];
    const set = e => widths.map(w => `${base}${w}.${e} ${w}w`).join(', ');
    const sizes = '(min-width:1024px) 380px, (min-width:600px) 45vw, 100vw';
    const fb = exts.includes('webp') ? 'webp' : exts[0];
    const srcs = ['avif', 'webp'].filter(e => exts.includes(e)).map(e => `<source type="image/${e}" srcset="${set(e)}" sizes="${sizes}">`).join('');
    const imgAttrs = `src="${base}${pickW(widths, 800)}.${fb}" ${exts.length === 1 ? `srcset="${set(fb)}" sizes="${sizes}" ` : ''}width="${it.w}" height="${it.h}" alt="${esc(it.alt || it.caption || '')}" loading="lazy" decoding="async"`;
    return `<figure class="gfig"><picture>${srcs}<img ${imgAttrs}></picture><figcaption>${esc(it.caption || '')}</figcaption></figure>`;
  }).join('');
  return band(h2('Recent work by Skipton Builders') + `<div class="ggrid">${figs}</div>`, o);
}

module.exports = { esc, ICONS, sprite, ic, logo, header, footer, picture, sideFig, stockUrls, hero, band, h2, cta, form, testimonials, trades, services, areas, reviews, gallery, creditsList, pickW, SERVICES };
