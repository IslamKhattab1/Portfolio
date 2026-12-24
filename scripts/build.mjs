#!/usr/bin/env node
/* Build the static site from data/*.json.
 *
 *   node scripts/build.mjs
 *
 * Generates:
 *   - project-<slug>.html and en/project-<slug>.html  (real HTML, one file per language)
 *   - the project cards in projects.html and en/projects.html   (between the markers)
 *   - the "selected work" cards on the home pages               (between the markers)
 *   - sitemap.xml
 *
 * No dependencies: Node built-ins only. Fails loudly and writes nothing if the
 * data is incomplete. See docs/ADD-PROJECT.md.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://islamkhattab1.github.io/Portfolio';   // the one place the domain lives

const TOOLS = {
  excel: 'Excel',
  powerbi: 'Power BI',
  looker: 'Looker Studio',
  sql: 'SQL',
  sheets: 'Google Sheets',
};
const SECTORS = ['finance', 'sales', 'realestate', 'hr', 'projects', 'other'];
const LANGS = ['ar', 'en'];

const LABELS = {
  ar: { caseStudy: 'دراسة حالة', details: 'تفاصيل المشروع', all: 'كل الأعمال',
        prev: 'المشروع السابق', next: 'المشروع التالي', person: 'إسلام خطاب', locale: 'ar_EG' },
  en: { caseStudy: 'Case study', details: 'Project details', all: 'All projects',
        prev: 'Previous project', next: 'Next project', person: 'Islam Khattab', locale: 'en_US' },
};

/* invisible direction marks from the translation strings: kept in the visible
   text, stripped from meta tags and JSON-LD */
const plain = (s) => String(s).replace(/[\u2066-\u2069]/g, '');

function readJSON(rel) {
  const path = join(ROOT, rel);
  if (!existsSync(path)) fail(`${rel} is missing`);
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    fail(`${rel} is not valid JSON: ${e.message}`);
  }
}

function fail(msg) {
  console.error(`\nbuild failed: ${msg}\n`);
  process.exit(1);
}

/* ---------- data ---------- */

const stats = readJSON('data/stats.json');
const projects = readJSON('data/projects.json');
const reviews = readJSON('data/reviews.json');
const packages = readJSON('data/packages.json');

if (!Array.isArray(projects) || projects.length === 0) fail('data/projects.json holds no projects');

const seen = new Set();
for (const p of projects) {
  const where = `project "${p.slug || '(no slug)'}"`;
  if (!p.slug || !/^[a-z0-9-]+$/.test(p.slug)) fail(`${where}: slug must be lowercase letters, digits and dashes`);
  if (seen.has(p.slug)) fail(`${where}: duplicate slug`);
  seen.add(p.slug);
  if (!['published', 'draft'].includes(p.status)) fail(`${where}: status must be "published" or "draft"`);
  for (const lang of LANGS) {
    if (!p.title || !p.title[lang]) fail(`${where}: missing ${lang} title`);
    if (!p.summary || !p.summary[lang]) fail(`${where}: missing ${lang} summary`);
  }
  if (!Array.isArray(p.tools) || p.tools.length === 0) fail(`${where}: tools must list at least one tool`);
  for (const t of p.tools) if (!TOOLS[t]) fail(`${where}: unknown tool "${t}" (allowed: ${Object.keys(TOOLS).join(', ')})`);
  if (!Array.isArray(p.sectors) || p.sectors.length === 0) fail(`${where}: sectors must list at least one sector`);
  for (const s of p.sectors) if (!SECTORS.includes(s)) fail(`${where}: unknown sector "${s}" (allowed: ${SECTORS.join(', ')})`);
  if (!Array.isArray(p.images) || p.images.length === 0) fail(`${where}: at least one image is required`);
  for (const img of p.images) {
    if (!img.file) fail(`${where}: an image entry has no "file"`);
    if (!existsSync(join(ROOT, 'assets/img/projects', img.file))) fail(`${where}: image assets/img/projects/${img.file} does not exist`);
    for (const lang of LANGS) if (!img.caption || !img.caption[lang]) fail(`${where}: image ${img.file} has no ${lang} caption`);
  }
  if (p.embed && !['looker', 'powerbi', 'video'].includes(p.embed.type)) fail(`${where}: embed.type must be looker, powerbi or video`);
}

const shownReviews = reviews.filter((r) => r.display !== false);
if (shownReviews.length !== stats.reviews) {
  fail(`data/reviews.json shows ${shownReviews.length} reviews but data/stats.json says ${stats.reviews}: the site must show one number everywhere`);
}

const published = projects
  .filter((p) => p.status === 'published')
  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.slug.localeCompare(b.slug));

if (published.length === 0) fail('no published projects to build');

/* ---------- helpers ---------- */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');


/* Visible text keeps the same markup the site's own language pass produces:
   a run marked with U+2068/U+2069 becomes <bdi>, and Arabic commas become
   <span class="sep"> so a Latin word never mixes with the Arabic around it. */
function rich(value) {
  const v = String(value);
  if (v.indexOf('\u2068') === -1) return esc(v);
  const withCommas = (txt) => txt.split('\u060C').map(esc).join('<span class="sep">\u060C</span>');
  const parts = v.split('\u2068');
  let out = withCommas(parts[0]);
  for (let i = 1; i < parts.length; i++) {
    const seg = parts[i].split('\u2069');
    out += '<bdi>' + esc(seg[0]) + '</bdi>' + withCommas(seg[1] || '');
  }
  return out;
}

function urls(p) {
  return {
    ar: `${SITE_URL}/project-${p.slug}.html`,
    en: `${SITE_URL}/en/project-${p.slug}.html`,
  };
}

function headTitle(p, lang) {
  return lang === 'ar'
    ? `${plain(p.title.ar)} — ${LABELS.ar.caseStudy} | ${LABELS.ar.person}`
    : `${plain(p.title.en)} — ${LABELS.en.caseStudy} | ${LABELS.en.person}`;
}

function chips(p, lang) {
  const tools = p.tools
    .map((t) => `<span class="chip" data-tool="${t}">${TOOLS[t]}</span>`)
    .join('');
  const sector = p.sector_label && p.sector_label[lang]
    ? `<span class="chip" data-sector="${p.sectors[0]}">${esc(p.sector_label[lang])}</span>`
    : '';
  return tools + sector;
}

function hero(p, lang) {
  const img = p.images[0];
  const pre = lang === 'en' ? '../' : '';
  const stem = img.file.replace(/\.jpe?g$/i, '');
  const cap = p.hero_caption && img.caption && img.caption[lang]
    ? `\n      <figcaption>${rich(img.caption[lang])}</figcaption>`
    : '';
  return `<picture><source type="image/webp" srcset="${pre}assets/img/projects/webp/${stem}-600.webp 600w, ${pre}assets/img/projects/webp/${stem}-1200.webp 1200w" sizes="(min-width:1140px) 1080px, 92vw"><img src="${pre}assets/img/projects/${img.file}" width="${img.width || 1200}" height="${img.height || 630}" alt="${attr(plain(img.caption[lang]))}" loading="eager" decoding="async" class="zoom"></picture>${cap}`;
}

function caseItems(p, lang) {
  const items = Array.isArray(p.case_items) ? p.case_items : [];
  if (items.length === 0) return '';
  return items
    .map((it) => `          <div class="case-item"><h2>${rich(it.label[lang])}</h2><p>${rich(it.value[lang])}</p></div>`)
    .join('\n');
}

function ldJson(p, lang) {
  const u = urls(p);
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: plain(p.title[lang]),
    description: plain(p.summary[lang]),
    url: u[lang],
    image: `${SITE_URL}/assets/img/og/${p.slug}.jpg`,
    creator: { '@type': 'Person', name: 'Islam Khattab', url: `${SITE_URL}/` },
    inLanguage: lang,
  }, null, 2);
}

function gallery(p, lang) {
  const rest = (Array.isArray(p.images) ? p.images : []).slice(1);
  if (rest.length === 0) return '';
  const pre = lang === 'en' ? '../' : '';
  const figs = rest.map((img) => {
    const stem = img.file.replace(/\.jpe?g$/i, '');
    return `      <figure class="case-shot reveal">
        <picture><source type="image/webp" srcset="${pre}assets/img/projects/webp/${stem}-600.webp 600w, ${pre}assets/img/projects/webp/${stem}-1200.webp 1200w" sizes="(min-width:900px) 540px, 92vw"><img src="${pre}assets/img/projects/${img.file}" width="${img.width || 1200}" height="${img.height || 630}" alt="${attr(plain(img.caption[lang]))}" loading="lazy" decoding="async" class="zoom"></picture>
        <figcaption>${rich(img.caption[lang])}</figcaption>
      </figure>`;
  }).join('\n');
  return `    <div class="case-gallery">\n${figs}\n    </div>`;
}

function page(lang, p, prev, next) {
  const tpl = readFileSync(join(ROOT, 'scripts/templates', `project.${lang}.html`), 'utf8');
  const u = urls(p);
  const map = {
    HEAD_TITLE: headTitle(p, lang),
    DESC: attr(plain(p.summary[lang])),
    URL_AR: u.ar,
    URL_EN: u.en,
    OG_IMAGE: `${SITE_URL}/assets/img/og/${p.slug}.jpg`,
    OTHER_LANG_URL: lang === 'ar' ? `en/project-${p.slug}.html` : `../project-${p.slug}.html`,
    H1: rich(p.title[lang]),
    LEAD: rich(p.summary[lang]),
    CHIPS: chips(p, lang),
    HERO: hero(p, lang),
    GALLERY: gallery(p, lang),
    CASE_ITEMS: caseItems(p, lang),
    PREV_URL: `project-${prev.slug}.html`,
    PREV_TITLE: esc(prev.title[lang]),
    NEXT_URL: `project-${next.slug}.html`,
    NEXT_TITLE: esc(next.title[lang]),
    LD_JSON: ldJson(p, lang),
    CTA_URL: `start.html?pkg=${p.pkg || 'dashboard'}&ref=${p.slug}`,
  };
  let out = tpl;
  for (const [k, v] of Object.entries(map)) out = out.split(`{{${k}}}`).join(v);
  /* a project with one screenshot leaves the gallery slot empty: no blank line */
  out = out.replace(/<\/figure>\n\n(\s*<div class="case-grid">)/, '</figure>\n$1');
  const left = out.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (left) fail(`template project.${lang}.html has unused placeholders: ${[...new Set(left)].join(', ')}`);
  return out;
}

function card(lang, p, i) {
  const img = p.images[0];
  const pre = lang === 'en' ? '../' : '';
  const stem = img.file.replace(/\.jpe?g$/i, '');
  const eager = i === 0 ? 'eager' : 'lazy';
  return `      <a class="fcard reveal" data-nozoom data-delay="${i + 1}" data-tool="${p.tools[0]}" data-sector="${p.sectors[0]}" href="project-${p.slug}.html">
        <div class="fshot"><picture><source type="image/webp" srcset="${pre}assets/img/projects/webp/${stem}-600.webp 600w, ${pre}assets/img/projects/webp/${stem}-1200.webp 1200w" sizes="(min-width:1000px) 340px, (min-width:760px) 46vw, 92vw"><img src="${pre}assets/img/projects/${img.file}" width="${img.width || 1200}" height="${img.height || 630}" alt="${attr(plain(img.caption[lang]))}" loading="${eager}" decoding="async" class="zoom"></picture></div>
        <div class="fbody">
          <h2>${rich(p.title[lang])}</h2>
          <p>${rich(p.summary[lang])}</p>
          <div class="ptags">${chips(p, lang)}</div>
          <span class="fmore"><span>${LABELS[lang].details}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></span>
        </div>
      </a>`;
}

function workSlide(lang, p, i) {
  return `      <figure class="rslide is-card" role="group" aria-roledescription="slide" aria-label="${i + 1}">${card(lang, p, i)}
      </figure>`;
}

function fillBlock(file, name, html) {
  const path = join(ROOT, file);
  const src = readFileSync(path, 'utf8');
  const start = `<!-- ${name}:start -->`;
  const end = `<!-- ${name}:end -->`;
  const i = src.indexOf(start);
  const j = src.indexOf(end);
  if (i < 0 || j < 0) fail(`${file} has no ${start} / ${end} markers`);
  const out = src.slice(0, i + start.length) + '\n' + html + '\n' + src.slice(j);
  writeFileSync(path, out);
  return out.length !== src.length;
}


/* ---------- reviews ---------- */

const RLAB = {
  ar: { delivered: 'تم التسليم', prev: 'التقييم السابق', next: 'التقييم التالي',
        all: 'اقرأ كل التقييمات', count: (n) => `${n} تقييمًا من عملاء بعد تسليم أعمالهم.`,
        group: 'تقييمات العملاء', more: 'اقرأ المزيد', less: 'اقرأ أقل' },
  en: { delivered: 'Delivered', prev: 'Previous review', next: 'Next review',
        all: 'Read all reviews', count: (n) => `${n} reviews from clients after delivery.`,
        group: 'Client reviews', more: 'Read more', less: 'Show less' },
};

const escText = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function reviewWho(r, lang) {
  const pre = lang === 'en' ? '../' : '';
  return `<div class="rwho"><img class="rav" src="${pre}${r.avatar}" width="80" height="80" alt="" loading="lazy" decoding="async"><span class="rname" dir="auto">${escText(r.name)}</span></div>
        <div class="rstars" style="--r:${r.rating}" role="img" aria-label="${r.rating}"><i></i></div>
        <p class="rsvc"><span class="rtag">${RLAB.ar.delivered}</span><span class="rsvcn" dir="auto">${escText(r.service)}</span></p>`;
}

function staticReviewCard(r, i, lang) {
  return `      <article class="rcard rcard-static reveal" data-delay="${i + 1}">
        ${reviewWho(r, lang)}
        <p class="rtxt" dir="auto">${escText(r.text)}</p>
      </article>`;
}

function slide(r, i, total, lang) {
  return `      <figure class="rslide" role="group" aria-roledescription="slide" aria-label="${i + 1} / ${total}">
        <article class="rcard">
          ${reviewWho(r, lang)}
          <p class="rtxt" dir="auto">${escText(r.text)}</p>
        </article>
      </figure>`;
}

function featuredReviews(lang, opts) {
  const feat = shownReviews.filter((r) => r.featured).slice(0, 3);
  if (feat.length === 0) fail('data/reviews.json has no review marked featured');
  const t = RLAB[lang];
  return `      <div class="tgrid tgrid-3">
${feat.map((r, i) => staticReviewCard(r, i, lang)).join('\n')}
      </div>
      ${(!opts || opts.link !== false) ? `<p class="rall"><a class="btn btn-ghost" href="request.html#reviews">${t.all}</a></p>` : ''}
      <p class="rcount">${t.count(stats.reviews)}</p>`;
}

function sliderBlock(lang) {
  const t = RLAB[lang];
  const total = shownReviews.length;
  const prev = lang === 'ar' ? '›' : '‹';
  const next = lang === 'ar' ? '‹' : '›';
  return `    <div class="rslider reveal" id="rslider" data-per="3" data-autoplay="off" data-more="${t.more}" data-less="${t.less}">
      <div class="rtrack" id="rtrack" tabindex="0" role="group" aria-roledescription="carousel" aria-label="${t.group}">
${shownReviews.map((r, i) => slide(r, i, total, lang)).join('\n')}
      </div>
      <div class="rbar">
        <button class="rbtn" type="button" data-r="prev" aria-label="${t.prev}">${prev}</button>
        <span class="rpos" dir="ltr" aria-live="off"><b id="rcur" data-r="cur">1</b><span class="rsep" aria-hidden="true">/</span>${total}</span>
        <button class="rbtn" type="button" data-r="next" aria-label="${t.next}">${next}</button>
      </div>
      <p class="rcount">${t.count(stats.reviews)}</p>
    </div>`;
}

function homeReviewsBlock(lang) {
  const t = RLAB[lang];
  const total = shownReviews.length;
  const ordered = [...shownReviews.filter((r) => r.featured), ...shownReviews.filter((r) => !r.featured)];
  const prev = lang === 'ar' ? '\u203A' : '\u2039';
  const next = lang === 'ar' ? '\u2039' : '\u203A';
  return `    <div class="rslider reveal" id="hslider" data-per="3" data-interval="4000" data-more="${t.more}" data-less="${t.less}">
      <div class="rtrack" tabindex="0" role="group" aria-roledescription="carousel" aria-label="${t.group}">
${ordered.map((r, i) => slide(r, i, total, lang)).join('\n')}
      </div>
      <div class="rbar">
        <button class="rbtn" type="button" data-r="prev" aria-label="${t.prev}">${prev}</button>
        <span class="rpos" dir="ltr" aria-live="off"><b data-r="cur">1</b><span class="rsep" aria-hidden="true">/</span>${total}</span>
        <button class="rbtn" type="button" data-r="next" aria-label="${t.next}">${next}</button>
      </div>
      <p class="rall"><a class="btn btn-ghost" href="${lang === 'en' ? '../start.html' : 'start.html'}#reviews">${t.all}</a></p>
      <p class="rcount">${t.count(stats.reviews)}</p>
    </div>`;
}

/* ---------- the «ابدأ مشروعك» page ---------- */

const START_URL = `${SITE_URL}/start.html`;
const START_URL_EN = `${SITE_URL}/en/start.html`;

function sar(usd) {
  const rate = stats.usd_to_sar || 3.75;
  return String(Math.round(usd * rate));
}

function packageCard(p, lang) {
  const t = {
    ar: { was: 'قبل الخصم', sar: '≈ {n} ر.س', dur: 'المدة', rev: 'التعديلات', inc: 'يشمل',
          pick: 'اختر هذه الباقة', picked: 'هذه باقتك', pop: 'الأنسب لأغلب الفرق' },
    en: { was: 'Before the discount', sar: '≈ {n} SAR', dur: 'Duration', rev: 'Revisions', inc: 'Includes',
          pick: 'Choose this package', picked: 'Your package', pop: 'Best fit for most teams' },
  }[lang];
  const includes = p.includes.map((it) => `            <li>${rich(it[lang])}</li>`).join('\n');
  const wa = 'https://wa.me/201146349905';
  const msg = lang === 'ar'
    ? `مرحبًا إسلام، أرغب في باقة ${plain(p.name.ar)} ($${p.price_usd}).`
    : `Hello Islam, I would like the ${plain(p.name.en)} package ($${p.price_usd}).`;
  const name = attr(plain(p.name[lang]));
  return `      <article class="pkg reveal${p.popular ? ' is-pop' : ''}" data-pkg="${p.slug}" data-tool="${(p.tools || ['excel'])[0]}">
        <input class="vh" type="radio" name="pkg" id="pkg-${p.slug}" value="${p.slug}" data-price="${p.price_usd}" data-was="${p.was_usd}" data-name="${name}"${p.popular ? ' checked' : ''}>
${p.popular ? `        <span class="pkg-pop">${t.pop}</span>\n` : ''}        <h3>${rich(p.name[lang])}</h3>
        <p class="pkg-for">${rich(p.for[lang])}</p>
        <p class="pkg-price"><span class="vh">${t.was}</span><s>$${p.was_usd}</s><b>$${p.price_usd}</b><span class="pkg-sar">${t.sar.replace('{n}', sar(p.price_usd))}</span></p>
        <p class="pkg-meta"><span>${t.dur}: <b>${rich(p.duration[lang])}</b></span><span>${t.rev}: <b>${rich(p.revisions[lang])}</b></span></p>
        <h4>${t.inc}</h4>
        <ul class="svc-ul">
${includes}
        </ul>
        <button class="btn btn-primary" type="button" data-choose><span class="shine" aria-hidden="true"></span><span data-choose-label>${t.pick}</span></button>
      </article>`;
}

function choiceChip(p, lang) {
  const name = attr(plain(p.name[lang]));
  return `        <label class="q-pkg"><input class="vh" type="radio" name="pkg" value="${p.slug}" data-price="${p.price_usd}" data-was="${p.was_usd}" data-name="${name}"${p.popular ? ' checked' : ''}><span>${rich(p.name[lang])}<b dir="ltr">$${p.price_usd}</b></span></label>`;
}

function workFilter(lang) {
  const labels = { ar: 'كل الأعمال', en: 'All work' };
  const tools = [...new Set(published.flatMap((p) => p.tools))];
  const btn = (key, label, count) =>
    `      <button type="button" data-filter="${key}" aria-pressed="${key === 'all'}">${label}<span>${count}</span></button>`;
  return [btn('all', labels[lang], published.length)]
    .concat(tools.map((t) => btn(t, TOOLS[t], published.filter((p) => p.tools.includes(t)).length)))
    .join('\n');
}


/* the works page filters: every card is in the HTML, the buttons only show and
   hide, and the choice is kept in the URL so a filtered link can be sent */
function worksFilter(lang) {
  const L = {
    ar: { all: 'الكل', tool: 'الأداة', sector: 'القطاع' },
    en: { all: 'All', tool: 'Tool', sector: 'Sector' },
  }[lang];
  const SECTOR_LABEL = {
    finance: { ar: 'المالية', en: 'Finance' },
    sales: { ar: 'المبيعات', en: 'Sales' },
    realestate: { ar: 'العقارات', en: 'Real estate' },
    hr: { ar: 'الموارد البشرية', en: 'HR' },
    projects: { ar: 'إدارة المشاريع', en: 'Project management' },
    other: { ar: 'أخرى', en: 'Other' },
  };
  const tools = [...new Set(published.flatMap((p) => p.tools))];
  const sectors = [...new Set(published.flatMap((p) => p.sectors))];
  const btn = (kind, key, label, count) =>
    `        <button type="button" data-filter="${kind}" data-value="${key}" aria-pressed="${key === 'all'}">${label}<span>${count}</span></button>`;
  const rows = [];
  rows.push(`      <div class="wf-row">`);
  rows.push(btn('tool', 'all', L.all, published.length));
  for (const t of tools) {
    rows.push(btn('tool', t, TOOLS[t], published.filter((p) => p.tools.includes(t)).length));
  }
  rows.push('      </div>');
  if (sectors.length > 1) {
    rows.push(`      <div class="wf-row">`);
    rows.push(btn('sector', 'all', L.all, published.length));
    for (const sec of sectors) {
      rows.push(btn('sector', sec, SECTOR_LABEL[sec][lang], published.filter((p) => p.sectors.includes(sec)).length));
    }
    rows.push('      </div>');
  }
  return rows.join('\n');
}

function startPage(lang) {
  const tpl = readFileSync(join(ROOT, 'scripts/templates', `start.${lang}.html`), 'utf8');
  const map = {
    HEAD_TITLE: lang === 'ar' ? 'ابدأ مشروعك — إسلام خطاب' : 'Start your project — Islam Khattab',
    DESC: lang === 'ar'
      ? 'الباقات والخطوات والدفع في صفحة واحدة: من ملفك إلى لوحة جاهزة.'
      : 'Packages, steps and payment on one page: from your file to a finished dashboard.',
    URL_AR: START_URL,
    URL_EN: START_URL_EN,
    OG_IMAGE: `${SITE_URL}/assets/img/og-share.jpg`,
    STAT_PROJECTS: String(stats.projects),
    STAT_RATING: Number(stats.average).toFixed(1),
    STAT_REVIEWS: String(stats.reviews),
    /* the Saudi share is his published figure; the count and the total move
       independently, so it is stated in stats.json rather than recomputed */
    STAT_SAUDI_PCT: String(stats.saudi_pct != null ? stats.saudi_pct : Math.round((stats.saudi_projects / stats.projects) * 100)),
    PACKAGES: packages.map((p) => packageCard(p, lang)).join('\n'),
    PKG_CHOICES: packages.map((p) => choiceChip(p, lang)).join('\n'),
    WORK_CARDS: published.slice(0, 3).map((p, i) => workSlide(lang, p, i)).join('\n'),
    REVIEWS_SLIDER: sliderBlock(lang),
    LD_OFFER: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Offer',
      name: lang === 'ar' ? 'باقات بناء لوحات المعلومات' : 'Dashboard packages',
      url: lang === 'ar' ? START_URL : START_URL_EN,
      priceCurrency: 'USD',
      price: packages[0].price_usd,
      priceSpecification: packages.map((p) => ({
        '@type': 'UnitPriceSpecification',
        name: plain(p.name[lang]),
        price: p.price_usd,
        priceCurrency: 'USD',
      })),
      seller: { '@type': 'Person', name: 'Islam Khattab', url: `${SITE_URL}/` },
    }, null, 2),
  };
  let out = tpl;
  for (const [k, v] of Object.entries(map)) out = out.split(`{{${k}}}`).join(v);
  const left = out.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (left) fail(`start.${lang}.html has unused placeholders: ${[...new Set(left)].join(', ')}`);
  return out;
}

/* ---------- write ---------- */

const written = [];
const n = published.length;
published.forEach((p, i) => {
  const prev = published[(i - 1 + n) % n];
  const next = published[(i + 1) % n];
  for (const lang of LANGS) {
    const file = lang === 'ar' ? `project-${p.slug}.html` : `en/project-${p.slug}.html`;
    writeFileSync(join(ROOT, file), page(lang, p, prev, next));
    written.push(file);
  }
});

const featured = published.filter((p) => p.featured);
const homeSet = (featured.length ? featured : published).slice(0, 3);

fillBlock('projects.html', 'works-filter', worksFilter('ar'));
fillBlock('en/projects.html', 'works-filter', worksFilter('en'));
fillBlock('projects.html', 'projects', published.map((p, i) => card('ar', p, i)).join('\n'));
fillBlock('en/projects.html', 'projects', published.map((p, i) => card('en', p, i)).join('\n'));
fillBlock('index.html', 'featured', homeSet.map((p, i) => card('ar', p, i)).join('\n'));
fillBlock('en/index.html', 'featured', homeSet.map((p, i) => card('en', p, i)).join('\n'));
fillBlock('index.html', 'reviews-featured', homeReviewsBlock('ar'));
fillBlock('en/index.html', 'reviews-featured', homeReviewsBlock('en'));
writeFileSync(join(ROOT, 'start.html'), startPage('ar'));
writeFileSync(join(ROOT, 'en/start.html'), startPage('en'));
written.push('start.html', 'en/start.html');


/* every number printed on a page comes from data/stats.json */
function syncStats() {
  const files = ['index.html', 'en/index.html'];
  for (const file of files) {
    const path = join(ROOT, file);
    let src = readFileSync(path, 'utf8');
    for (const [key, value] of Object.entries({
      clients: stats.clients, projects: stats.projects,
      countries: stats.countries, average: stats.average,
    })) {
      const shown = key === 'average' ? Number(value).toFixed(1) : String(value);
      const re = new RegExp(`<bdi([^>]*)data-stat="${key}"([^>]*)>[^<]*<`, 'g');
      src = src.replace(re, (m, pre, post) => {
        const attrs = (pre + post).replace(/data-count="[^"]*"/g, '').replace(/\s+/g, ' ').trimEnd();
        return `<bdi${attrs} data-stat="${key}" data-count="${shown}">${shown}<`;
      });
    }
    writeFileSync(path, src);
  }
  /* the translated sentences that carry the review count */
  const i18nPath = join(ROOT, 'assets/js/i18n.js');
  let i18n = readFileSync(i18nPath, 'utf8');
  i18n = i18n.replace(/\d+(?= تقييمًا)/g, String(stats.reviews))
             .replace(/\d+(?= client reviews)/g, String(stats.reviews))
             .replace(/\d+(?= reviews)/g, String(stats.reviews));
  writeFileSync(i18nPath, i18n);

  /* the inline badge text next to the rating on the home pages */
  for (const [file] of [['index.html'], ['en/index.html']]) {
    const path = join(ROOT, file);
    let src = readFileSync(path, 'utf8');
    src = src.replace(/(data-i18n="stats\.c4s">)(من |from )\d+ (تقييمًا|reviews)/g,
      (m, open, lead, unit) => `${open}${lead}${stats.reviews} ${unit}`);
    writeFileSync(path, src);
  }

  /* the rating card on the about pages */
  for (const [file, word] of [['about.html', 'من'], ['en/about.html', 'from']]) {
    const path = join(ROOT, file);
    let src = readFileSync(path, 'utf8');
    src = src.replace(/(<span class="stat-lbl">)(من |from )\d+ (تقييمًا|reviews)(<\/span>)/g,
      (m, open, lead, unit, close) => `${open}${lead}${stats.reviews} ${unit}${close}`);
    writeFileSync(path, src);
  }
}

syncStats();

/* sitemap: the fixed pages keep their shape, project pages come from the data */
const today = new Date().toISOString().slice(0, 10);
const fixed = [
  ['/', '1.0', true], ['services.html', '0.9', true], ['projects.html', '0.9', true],
  ['about.html', '0.7', true], ['contact.html', '0.6', true], ['start.html', '0.9', true],
  ['en/', '0.9', true], ['en/services.html', '0.8', false], ['en/projects.html', '0.8', false],
  ['en/about.html', '0.6', false], ['en/contact.html', '0.5', false], ['en/start.html', '0.8', false],
];
const sm = [];
sm.push('<?xml version="1.0" encoding="UTF-8"?>');
sm.push('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">');
for (const [path, prio, pair] of fixed) {
  const loc = `${SITE_URL}/${path}`;
  if (pair) {
    const arPath = path.startsWith('en/') ? path.slice(3) : path;
    sm.push(`  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${prio}</priority>`);
    sm.push(`    <xhtml:link rel="alternate" hreflang="ar" href="${SITE_URL}/${arPath}"/>`);
    sm.push(`    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}/en/${arPath}"/>`);
    sm.push('  </url>');
  } else {
    sm.push(`  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>${prio}</priority></url>`);
  }
}
for (const p of published) {
  const u = urls(p);
  sm.push(`  <url><loc>${u.ar}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.7</priority>`);
  sm.push(`    <xhtml:link rel="alternate" hreflang="ar" href="${u.ar}"/>`);
  sm.push(`    <xhtml:link rel="alternate" hreflang="en" href="${u.en}"/>`);
  sm.push('  </url>');
  sm.push(`  <url><loc>${u.en}</loc><lastmod>${today}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`);
}
sm.push('</urlset>');
writeFileSync(join(ROOT, 'sitemap.xml'), sm.join('\n') + '\n');

/* ---------- report ---------- */

console.log(`built ${published.length} projects (${published.map((p) => p.slug).join(', ')})`);
console.log(`  pages:  ${written.length} (ar + en)`);
console.log(`  cards:  projects.html ${published.length}, home ${homeSet.length}`);
console.log(`  sitemap: ${fixed.length + published.length * 2} urls`);
console.log(`  stats:  ${stats.reviews} reviews, ${stats.projects} projects, ${stats.clients} clients, ${stats.countries} countries, avg ${stats.average}`);
console.log(`  reviews shown: ${shownReviews.length} of ${reviews.length} in data/reviews.json, featured: ${reviews.filter((r) => r.featured).map((r) => r.n).join(', ')}`);
