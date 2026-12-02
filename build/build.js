#!/usr/bin/env node
/* Bouwt de website van Splithood tot gewone pagina's die zoekmachines en AI-zoekers zonder JavaScript kunnen lezen.
   Draai na elke wijziging in content.js, sources.js, site.js of build/template.html:   node build/build.js
   Controleren of alles is bijgewerkt (verandert niets, eindigt met een fout als er iets achterloopt):   node build/build.js --check

   Wat het maakt, in de hoofdmap:
   - elke pagina in elke taal als eigen adres: /, /functies/, /en/, /en/functies/, /de/ …
   - per pagina: titel, omschrijving, canonical, hreflang, Open Graph en gestructureerde gegevens (schema.org)
   - sitemap.xml, robots.txt, llms.txt en llms-full.txt
   De teksten komen uit content.js en sources.js; de opmaak uit site.js (dezelfde code als in de browser). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), ORIGIN = 'https://splithood.com';
const ROUTES = ['start', 'functies', 'coach', 'eigendom', 'stad', 'vragen', 'reserveer', 'bronnen'], LANGS = ['nl', 'en', 'de'];
const CHECK = process.argv.includes('--check');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* De scripts van de website draaien hier in een nagebootste browser; site.js geeft dan per pagina de HTML terug. */
const win = { SP_BUILD: true, addEventListener() {}, fetch: () => Promise.reject(new Error('geen netwerk in de bouw')) };
win.window = win;
const ctx = vm.createContext(Object.assign(win, { console, Promise, Date, Math, JSON, Intl, setTimeout, clearTimeout,
  navigator: { language: 'nl', userAgent: 'build' }, location: { hash: '', origin: ORIGIN, href: ORIGIN + '/' },
  localStorage: { getItem: () => null, setItem() {} }, document: { addEventListener() {}, getElementById: () => null } }));
for (const f of ['config.js', 'content.js', 'sources.js', 'coach-prompt.js', 'coach-core.js', 'site.js']) vm.runInContext(read(f), ctx, { filename: f });
const C = win.SP_CONTENT, SRC = win.SP_SRC, render = win.SP_RENDER;
if (typeof render !== 'function') throw new Error('site.js gaf geen SP_RENDER terug');

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const url = (r, l) => win.SP_URL(r, l); /* dezelfde adressen als site.js, met vertaalde namen: /en/features/, /de/funktionen/ */
const abs = (r, l) => ORIGIN + url(r, l);
const OG_LOCALE = { nl: 'nl_NL', en: 'en_GB', de: 'de_DE' };
const today = new Date().toISOString().slice(0, 10);
/* De datum in de sitemap verandert alleen als de inhoud van een pagina verandert; anders zou elke bouw alles als nieuw melden. */
const oldMap = (() => { try { return read('sitemap.xml'); } catch (e) { return ''; } })();
const oldDate = loc => { const m = oldMap.match(new RegExp('<loc>' + loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</loc>\\s*<lastmod>([0-9-]+)</lastmod>')); return m ? m[1] : null; };

function jsonld(r, l) {
  const T = C[l], org = ORIGIN + '/#organisatie', site = ORIGIN + '/#website', app = ORIGIN + '/#app', page = abs(r, l);
  const g = [
    { '@type': 'Organization', '@id': org, name: 'Splithood', legalName: 'Movli Academy B.V.', url: ORIGIN + '/', logo: ORIGIN + '/img/logo-300.png', email: 'hallo@splithood.com',
      founder: { '@type': 'Person', name: 'Philippe Brand' },
      address: { '@type': 'PostalAddress', streetAddress: 'Voltastraat 1', postalCode: '3817 KL', addressLocality: 'Amersfoort', addressCountry: 'NL' } },
    { '@type': 'WebSite', '@id': site, url: ORIGIN + '/', name: 'Splithood', alternateName: T.seo.start[0], inLanguage: LANGS, publisher: { '@id': org } },
    { '@type': 'WebPage', '@id': page, url: page, name: T.seo[r][0], description: T.seo[r][1], inLanguage: l, isPartOf: { '@id': site }, about: { '@id': app } }
  ];
  if (r === 'start' || r === 'functies') g.push({ '@type': 'MobileApplication', '@id': app, name: 'Splithood', url: abs('start', l), description: T.seo.start[1],
    applicationCategory: 'HealthApplication', applicationSubCategory: { nl: 'Multisport-app', en: 'Multi-sport app', de: 'Multisport-App' }[l], operatingSystem: 'iOS, Android', inLanguage: 'nl',
    featureList: T.feat.groups.reduce((a, x) => a.concat(x.items.filter(i => i.live).map(i => i.t)), []),
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR', availability: 'https://schema.org/PreOrder' }, publisher: { '@id': org }, image: ORIGIN + '/img/og.jpg' });
  if (r === 'vragen') g.push({ '@type': 'FAQPage', '@id': page + '#faq', inLanguage: l, mainEntity: T.faq.items.map(x => ({ '@type': 'Question', name: x[0], acceptedAnswer: { '@type': 'Answer', text: x[1] } })) });
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': g }).replace(/</g, '\\u003c');
}

function head(r, l) {
  const [t, d] = C[l].seo[r], u = abs(r, l);
  return ['<title>' + esc(t) + '</title>', '<meta name="description" content="' + esc(d) + '">', '<link rel="canonical" href="' + u + '">']
    .concat(LANGS.map(x => '<link rel="alternate" hreflang="' + x + '" href="' + abs(r, x) + '">'), '<link rel="alternate" hreflang="x-default" href="' + abs(r, 'nl') + '">',
      '<meta property="og:type" content="website">', '<meta property="og:site_name" content="Splithood">', '<meta property="og:title" content="' + esc(t) + '">',
      '<meta property="og:description" content="' + esc(d) + '">', '<meta property="og:url" content="' + u + '">', '<meta property="og:locale" content="' + OG_LOCALE[l] + '">',
      '<meta property="og:image" content="' + ORIGIN + '/img/og.jpg">', '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">',
      '<meta name="twitter:card" content="summary_large_image">', '<link rel="alternate" type="text/plain" href="/llms.txt" title="Splithood voor AI-zoekers (llms.txt)">',
      '<script type="application/ld+json">' + jsonld(r, l) + '</script>').join('\n');
}

const out = {};
const tpl = read('build/template.html').replace(/<!-- Sjabloon[^>]*-->\n/, '<!-- Gemaakt door build/build.js uit content.js en site.js. Pas deze pagina niet met de hand aan. -->\n');
for (const l of LANGS) for (const r of ROUTES)
  out[(url(r, l) + 'index.html').slice(1)] = tpl.replace('{{LANG}}', l).replace('{{ROUTE}}', r).replace('{{HEAD}}', () => head(r, l)).replace('{{BODY}}', () => render(r, l));

/* sitemap.xml: elke pagina met zijn vertalingen. */
const pages = [];
for (const r of ROUTES) for (const l of LANGS) pages.push({ loc: abs(r, l), file: (url(r, l) + 'index.html').slice(1), alt: LANGS.map(x => [x, abs(r, x)]).concat([['x-default', abs(r, 'nl')]]) });
for (const f of ['privacy.html', 'voorwaarden.html']) pages.push({ loc: ORIGIN + '/' + f, file: f, alt: [] });
const changed = p => { try { return read(p.file) !== (out[p.file] || read(p.file)); } catch (e) { return true; } };
out['sitemap.xml'] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
  pages.map(p => '<url><loc>' + p.loc + '</loc><lastmod>' + ((!changed(p) && oldDate(p.loc)) || today) + '</lastmod>' + p.alt.map(a => '<xhtml:link rel="alternate" hreflang="' + a[0] + '" href="' + a[1] + '"/>').join('') + '</url>').join('\n') + '\n</urlset>\n';

/* robots.txt: alles mag gelezen worden, ook door de zoekrobots van AI-diensten. */
const BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot', 'Claude-SearchBot', 'Claude-User', 'ClaudeBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'DuckAssistBot', 'MistralAI-User', 'meta-externalagent', 'CCBot'];
out['robots.txt'] = '# Splithood: de hele website mag gelezen en aangehaald worden, ook door AI-zoekers.\n# Korte samenvatting voor taalmodellen: ' + ORIGIN + '/llms.txt\n\nUser-agent: *\nAllow: /\nDisallow: /build/\n\n' +
  BOTS.map(b => 'User-agent: ' + b + '\nAllow: /\nDisallow: /build/\n').join('\n') + '\nSitemap: ' + ORIGIN + '/sitemap.xml\n';

/* llms.txt: een korte, feitelijke samenvatting in het Engels voor taalmodellen; llms-full.txt met alle functies en vragen. */
const E = C.en, N = C.nl, line = s => String(s).replace(/\s+/g, ' ').trim();
const liveCount = E.feat.groups.reduce((a, g) => a + g.items.filter(i => i.live).length, 0);
out['llms.txt'] = [
  '# Splithood', '',
  '> Splithood is a multi-sport app: one app for all your sports. Running, cycling, tennis, padel, strength training, swimming and dozens of other sports (85 in total) go into one training log, with training plans, routes, segments, clubs and a coach. Members can become co-owners of the app.', '',
  'Splithood is built in Amersfoort, the Netherlands, by Philippe Brand, a former tennis professional, and is a service of Movli Academy B.V. This file is generated from the website content; the website is available in Dutch (default), English (/en/) and German (/de/).', '',
  '## Key facts', '',
  '- Category: multi-sport training and activity tracking app (Dutch: multisport-app, sportapp; German: Multisport-App).',
  '- Sports: 85 sports in eleven groups, with or without GPS. Endurance sports (running, road cycling, mountain biking, swimming, rowing, skating, hiking) and equally tennis, padel, football, strength training, hybrid racing, yoga, boxing, skiing and kitesurfing.',
  '- What makes it different: it works with your whole week instead of a single sport. ' + E.home.uniq.items.map(x => line(x[0])).join('; ') + '.',
  '- Devices and data: ' + line(E.faq.items.find(x => /watch/i.test(x[0]))[1]),
  '- Import: ' + line(E.feat.groups[0].items[2].p),
  '- Price: ' + line(E.faq.items.find(x => /free/i.test(x[0]))[1]) + ' ' + line(E.faq.items.find(x => /cost/i.test(x[0]))[1]),
  '- Ownership: ' + line(E.own.lead) + ' One vote per member. This is not an offer of securities.',
  '- Data: ' + line(E.faq.items.find(x => /my data/i.test(x[0]))[1]),
  '- Availability: ' + line(E.faq.items.find(x => /download/i.test(x[0]))[1]),
  '- Evidence: training advice such as the gym session follows meta-analyses, with every source listed on the website.',
  '- Contact: hallo@splithood.com', '',
  '## Pages', '',
  ...ROUTES.map(r => '- [' + E.seo[r][0] + '](' + abs(r, 'en') + '): ' + E.seo[r][1]), '',
  '## Dutch pages', '',
  ...ROUTES.slice(0, 6).map(r => '- [' + N.seo[r][0] + '](' + abs(r, 'nl') + '): ' + N.seo[r][1]), '',
  '## Optional', '',
  '- [All features and all questions in full](' + ORIGIN + '/llms-full.txt): ' + liveCount + ' features that work in the test version, each with a description.',
  '- [Privacy](' + ORIGIN + '/privacy.html): how the test version handles data (Dutch).',
  '- [Terms of use](' + ORIGIN + '/voorwaarden.html): Dutch and English.', ''
].join('\n');
const full = L => { const T = C[L]; return ['## ' + T.feat.h1, '', ...T.feat.groups.map(g => ['### ' + g.h, '', ...g.items.map(i => '- **' + i.t + '** (' + (i.live ? T.feat.live : T.feat.dev) + '): ' + line(i.p) + (i.b && i.b.length ? ' ' + i.b.map(line).join('. ') + '.' : '')), ''].join('\n')),
  '## ' + T.home.uniq.h2, '', ...T.home.uniq.items.map(x => '- **' + x[0] + '**: ' + line(x[1])), '', '## ' + T.own.h1, '', line(T.own.lead), '', ...T.own.how.items.map(x => '- **' + x[0] + '**: ' + line(x[1])), '', line(T.own.note), '',
  '## ' + T.faq.h1, '', ...T.faq.items.map(x => '### ' + x[0] + '\n\n' + line(x[1]) + '\n')].join('\n'); };
out['llms-full.txt'] = '# Splithood: all features and questions\n\n> Splithood is a multi-sport app: one app for all your sports, in which members can become co-owners. Website: ' + ORIGIN + '/ (Dutch), ' + ORIGIN + '/en/ (English), ' + ORIGIN + '/de/ (German). Short version: ' + ORIGIN + '/llms.txt\n\n# English\n\n' + full('en') + '\n# Nederlands\n\n' + full('nl');

/* Een pagina die niet bestaat. */
out['404.html'] = tpl.replace('{{LANG}}', 'nl').replace('{{ROUTE}}', 'start').replace('{{HEAD}}', '<title>Pagina niet gevonden | Splithood</title>\n<meta name="robots" content="noindex">')
  .replace('{{BODY}}', '<main class="page"><div class="wrap stack"><p class="eyebrow">404</p><h1>Deze pagina bestaat niet</h1><p class="lead">Page not found. Seite nicht gefunden.</p><div class="cta"><a class="btn" href="/">Splithood</a><a class="btn ghost" href="/en/">English</a><a class="btn ghost" href="/de/">Deutsch</a></div></div></main>')
  .replace(/<script src="\/(config|content|sources|coach-prompt|coach-core|site)\.js"><\/script>\n/g, '');

let stale = 0;
for (const f of Object.keys(out)) {
  const p = path.join(ROOT, f); let cur = null; try { cur = fs.readFileSync(p, 'utf8'); } catch (e) {}
  if (cur === out[f]) continue;
  stale++;
  if (CHECK) { console.log('loopt achter: ' + f); continue; }
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, out[f]);
}
console.log(CHECK ? (stale ? stale + ' bestand(en) lopen achter. Draai: node build/build.js' : 'Alles is bijgewerkt.') : Object.keys(out).length + ' bestanden gebouwd, ' + stale + ' gewijzigd.');
if (CHECK && stale) process.exit(1);
