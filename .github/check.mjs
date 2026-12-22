// Contrôles à passer avant de dire « terminé » : node .github/check.mjs [--captures <dossier>]
// Sort en erreur (code 1) dès qu'un contrôle échoue. Rangé dans .github/ pour ne pas être publié avec le site.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SITE = 'https://arnaudclavien.ch/', MAIL = 'contact@arnaudclavien.ch';
const SECTIONS = ['moi', 'tremplin', 'graine', 'bascule', 'contact'];
const SIZES = [[320, 568], [390, 844], [820, 1180], [1280, 720], [1680, 940], [5120, 1440]];
const flag = process.argv.indexOf('--captures');
if (flag > 0 && !process.argv[flag + 1]) { console.error('--captures attend un dossier'); process.exit(1); }
const shots = flag > 0 ? resolve(process.argv[flag + 1]) : null;

let failed = 0;
const report = (name, errors) => {
  if (errors.length) failed++;
  console.log(`${errors.length ? 'ÉCHEC' : 'ok   '} ${name}${errors.map(e => `\n        ${e}`).join('')}`);
};
const read = f => readFileSync(join(ROOT, f), 'utf8');
const isFile = f => existsSync(join(ROOT, f)) && statSync(join(ROOT, f)).isFile();

// Fichiers dont la perte casse le domaine, la publication ou le référencement
const required = ['index.html', '404.html', 'CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', 'googlea85d778e39217ad9.html'];
const missing = required.filter(f => !isFile(f));
report('fichiers obligatoires', [...missing.map(f => `absent : ${f}`),
  ...(isFile('CNAME') && read('CNAME').trim() !== 'arnaudclavien.ch' ? ['CNAME ne contient pas arnaudclavien.ch'] : [])]);
if (missing.length) process.exit(1);

const html = read('index.html');
const pages = ['index.html', '404.html', 'robots.txt', 'sitemap.xml'];
const refs = pages.flatMap(f => [...read(f).matchAll(/(?:href|src)="([^"]+)"|url\(([^)]+)\)|(https:\/\/arnaudclavien\.ch\/[^\s"<]*)/g)]
  .map(m => [f, (m[1] ?? m[2] ?? m[3]).replace(SITE, '/').replace(/[#?].*/, '')]))
  .filter(([, r]) => r && !/^[a-z]+:/.test(r));
report('ressources locales', [...new Set(refs.filter(([, r]) => !isFile(r.endsWith('/') ? r + 'index.html' : r)).map(([f, r]) => `${f} : ${r} introuvable`))]);

const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
report('données structurées', ld.length ? ld.flatMap(m => { try { JSON.parse(m[1]); return []; } catch (e) { return [e.message]; } }) : ['bloc JSON-LD absent']);

// Tout le dépôt est public : aucune autre adresse mail ne doit y figurer
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n');
report('adresse mail', files.filter(f => isFile(f) && /\.(html|xml|txt|md|mjs|js|json|svg|css|yml)$/.test(f))
  .filter(f => (read(f).match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []).some(a => a !== MAIL)).map(f => `${f} : autre adresse que ${MAIL}`));

report('liens externes en nouvel onglet', [...html.matchAll(/<a\b[^>]*href="https?:[^>]*>/g)].map(m => m[0])
  .filter(a => !/target="_blank"/.test(a) || !/rel="[^"]*noopener/.test(a)));

const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer((q, r) => {
  const p = new URL(q.url, 'http://x').pathname, f = p.endsWith('/') ? p + 'index.html' : p, ok = isFile(f);
  r.writeHead(ok ? 200 : 404, { 'content-type': TYPES[extname(f)] ?? 'text/plain' });
  r.end(ok ? readFileSync(join(ROOT, f)) : '');
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const url = `http://127.0.0.1:${server.address().port}/`;

// Parcourt les cinq sections comme un visiteur : balayage sous 820 px, clavier au-dessus
const visit = async (browser, [width, height]) => {
  const errors = [], touch = width <= 820;
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: touch });
  page.on('pageerror', e => errors.push(`script : ${e.message}`));
  page.on('console', m => m.type() === 'error' && errors.push(`console : ${m.text()}`));
  page.on('request', q => /^https?:/.test(q.url()) && !q.url().startsWith(url) && errors.push(`appel à un tiers : ${q.url()}`));
  try {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    const cdp = touch && await page.context().newCDPSession(page);
    const swipe = async () => {
      const at = y => [{ x: width / 2, y: height * y }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(.6) });
      for (const y of [.55, .45, .3]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(y) });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    for (const [i, id] of SECTIONS.entries()) {
      if (i) await (touch ? swipe() : page.keyboard.press('PageDown'));
      await page.waitForFunction(id => document.querySelector('main>.cur')?.id === id, id, { timeout: 5000 })
        .catch(() => { throw new Error(`section ${id} jamais atteinte`); });
      await page.waitForTimeout(1000);
      errors.push(...await page.evaluate(id => {
        const out = [], bar = innerWidth <= 820 ? document.querySelector('.menu').getBoundingClientRect().top : innerHeight;
        for (const e of document.querySelectorAll(`#${id} :is(h1,h2,.lead,.st,.btn)`)) {
          const r = e.getBoundingClientRect(), name = `${id} : « ${e.textContent.trim()} »`;
          if (r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > bar + 1) out.push(`${name} sort de l'écran`);
          else if (!e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) out.push(`${name} est recouvert`);
        }
        if (document.documentElement.scrollWidth > innerWidth) out.push(`${id} : débordement horizontal`);
        return out;
      }, id));
      if (shots) await page.screenshot({ path: join(shots, `${width}x${height}-${i + 1}-${id}.png`) });
    }
  } catch (e) { errors.push(e.message); }
  await page.close();
  return errors;
};

let browser;
try {
  if (shots) mkdirSync(shots, { recursive: true });
  // require et non import : Playwright est installé globalement, le dépôt n'a pas de dépendances
  browser = await createRequire(import.meta.url)('playwright').chromium.launch();
  for (let i = 0; i < SIZES.length; i += 3) {
    const batch = SIZES.slice(i, i + 3), results = await Promise.all(batch.map(s => visit(browser, s)));
    results.forEach((errors, j) => report(`parcours ${batch[j].join('x')}`, errors));
  }
} catch (e) { report('navigateur', [e.message.split('\n')[0]]); }
await browser?.close();
server.close();
console.log(failed ? `\n${failed} contrôle(s) en échec` : '\nTout est bon');
process.exitCode = failed ? 1 : 0;
