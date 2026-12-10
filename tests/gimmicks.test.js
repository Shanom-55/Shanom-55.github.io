/* jsdom smoke test — boba gimmick pack (gimmicks.js).
   Loads the real index.html + script.js + gimmicks.js, stubs Firestore /
   AudioContext / matchMedia / canvas, then fires real events at each gimmick.
   Run: node gimmicks.test.js   (or `npm test` in this folder) */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { JSDOM, VirtualConsole } = require('jsdom');

const ROOT = path.join(__dirname, '..');
const LOCAL = ['firebase-config.js', 'script.js', 'gimmicks.js'];

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name + (extra !== undefined ? '   -> ' + extra : '')); }
};
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const vc = new VirtualConsole();
vc.on('jsdomError', e => console.log('  [jsdomError] ' + e.message.split('\n')[0]));
vc.on('error', (...a) => console.log('  [console.error] ' + a.join(' ')));

const dom = new JSDOM(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), {
  url: 'https://shanom.local/index.html',
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    window.matchMedia = (q) => ({
      matches: /\(pointer:\s*fine\)/.test(q), // fine pointer ON, reduced-motion OFF
      media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, onchange: null,
    });
    window.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} };
    window.requestAnimationFrame = (cb) => setTimeout(() => cb(window.performance.now()), 16);
    window.cancelAnimationFrame = (id) => clearTimeout(id);

    const param = () => ({ setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
    window.__osc = 0;
    window.AudioContext = class {
      constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
      resume() { this.state = 'running'; return Promise.resolve(); }
      createOscillator() {
        const w = window;
        return { type: 'sine', frequency: param(), connect(n) { return n; }, start() { w.__osc++; }, stop() {} };
      }
      createGain() { return { gain: param(), connect(n) { return n; } }; }
    };

    Object.defineProperty(window, 'innerWidth', { value: 1200, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 800, configurable: true });

    window.HTMLCanvasElement.prototype.getContext = () => ({
      clearRect() {}, save() {}, restore() {}, beginPath() {}, arc() {}, fill() {},
      drawImage() {}, createRadialGradient: () => ({ addColorStop() {} }),
      set fillStyle(v) {}, get fillStyle() { return ''; }, globalAlpha: 1, filter: '',
    });

    window.__gsap = { registered: [], timelines: 0, fromCalls: 0, fromToCalls: 0, toCalls: 0, quickToCalls: 0, batchCalls: 0, refreshes: 0 };
    const makeTl = () => {
      window.__gsap.timelines++;
      const tl = {
        from() { window.__gsap.fromCalls++; return tl; },
        to() { window.__gsap.toCalls++; return tl; },
        fromTo() { window.__gsap.fromToCalls++; return tl; },
      };
      return tl;
    };
    window.ScrollTrigger = {
      batch(targets, cfg) {
        window.__gsap.batchCalls++;
        if (cfg && cfg.onEnter) cfg.onEnter(targets);
        return [];
      },
      refresh() { window.__gsap.refreshes++; },
    };
    window.gsap = {
      registerPlugin(...p) { window.__gsap.registered.push(...p); },
      timeline: makeTl,
      from() { window.__gsap.fromCalls++; return {}; },
      to() { window.__gsap.toCalls++; return {}; },
      fromTo() { window.__gsap.fromToCalls++; return {}; },
      set() { return {}; },
      killTweensOf() {},
      quickTo() { window.__gsap.quickToCalls++; return () => {}; },
      matchMedia() {
        return {
          add(conds, fn) {
            const evaluated = {};
            for (const [k, q] of Object.entries(conds)) evaluated[k] = window.matchMedia(q).matches;
            fn({ conditions: evaluated });
          },
          revert() {},
        };
      },
    };

    window.firebase = {
      initializeApp() {}, auth: () => ({}),
      firestore: () => ({
        collection: () => ({
          get: () => Promise.resolve({
            forEach(cb) {
              cb({ id: 'w1', data: () => ({ type: 'music', title: 'Boba Core', genre: 'Artcore', orderIndex: 1, youtube: 'https://youtu.be/dQw4w9WgXcQ' }) });
              cb({ id: 'w2', data: () => ({ type: 'lyrics', title: 'Night Motion', orderIndex: 2 }) });
            },
          }),
        }),
      }),
    };
  },
});

// fake a 3000px-tall page so the scroll-straw math is testable
Object.defineProperty(dom.window.document.documentElement, 'scrollHeight', { value: 3000, configurable: true });

// run the real files as classic scripts, in the order index.html loads them
const ctx = dom.getInternalVMContext();
for (const name of LOCAL) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, name), 'utf8'), ctx, { filename: name });
}

(async () => {
  const { window } = dom;
  const { document } = window;
  await sleep(500); // let script.js finish its async firestore render
  const count = (sel) => document.querySelectorAll(sel).length;

  console.log('\n=== baseline (script.js still healthy) ===');
  check('2 work cards rendered from the firestore stub', count('.work-card') === 2, count('.work-card'));
  check('i18n applied (default en, nav = Home)', document.getElementById('nav-home').textContent === 'Home',
    document.getElementById('nav-home').textContent);
  check('gimmicks.js executed (GIMMICKS visible in global scope)',
    vm.runInContext('typeof GIMMICKS === "object" && GIMMICKS.bobaWord === true', ctx) === true);

  console.log('\n=== 1&2. straw + cursor trail are OFF by default ===');
  check('GIMMICKS shipped defaults: straw/trail false, sipLogo/clickSfx removed',
    vm.runInContext('JSON.stringify([GIMMICKS.scrollStraw, GIMMICKS.bobaTrail, GIMMICKS.sipLogo, GIMMICKS.clickSfx])', ctx) === '[false,false,null,null]');
  check('no .gx-straw injected', !document.querySelector('.gx-straw'));
  const mm = (x, y) => window.dispatchEvent(new window.MouseEvent('mousemove', { clientX: x, clientY: y, bubbles: true }));
  mm(100, 100); await sleep(70); mm(300, 300); await sleep(30);
  check('no cursor-trail pearls spawned', count('.gx-trail') === 0, count('.gx-trail'));
  check('gimmicks.css keeps .gx-hello on its own line (display: flex)',
    /\.gx-hello\s*\{\s*display:\s*flex;/.test(fs.readFileSync(path.join(ROOT, 'gimmicks.css'), 'utf8')));

  console.log('\n=== 5. time greeting ===');
  const hello = document.querySelector('.gx-hello');
  const heroTitle = document.querySelector('#hero .hero-title');
  check('.gx-hello injected before .hero-title', hello && hello.nextElementSibling === heroTitle);
  check('hello is the previous sibling of the hero title (own line via CSS flex)', !!hello && !!heroTitle);
  const h = new Date().getHours();
  const want = (h >= 5 && h < 11) ? '🌅' : ((h >= 11 && h < 16) ? '🌤️' : ((h >= 16 && h < 20) ? '🌇' : '🌙'));
  check('emoji matches the hour (' + h + 'h -> ' + want + ')',
    hello && hello.querySelector('.gx-hello-emoji').textContent === want, hello && hello.textContent);
  const enText = hello.textContent.trim();
  const langToggle = document.getElementById('langToggle');
  const langLabel = document.getElementById('langLabel');
  check('single lang toggle starts at EN', langLabel && langLabel.textContent === 'EN');
  langToggle.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(20);
  check('1st click toggles to TH and re-renders greeting',
    langLabel.textContent === 'TH' && hello.textContent.trim() !== enText,
    langLabel.textContent + ' | ' + enText + ' => ' + hello.textContent.trim());
  langToggle.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(20);
  check('2nd click toggles back to EN',
    langLabel.textContent === 'EN' && hello.textContent.trim() === enText,
    langLabel.textContent + ' | ' + hello.textContent.trim());

  console.log('\n=== removed features: sfx, logo sip, rhythm mini-game ===');
  check('no .sfx-toggle injected', !document.querySelector('.sfx-toggle'));
  const logo = document.querySelector('.nav-logo');
  check('logo is a home link (<a href="#hero">) with no sip button role',
    logo.tagName === 'A' && logo.getAttribute('href') === '#hero' && logo.getAttribute('role') === null);
  logo.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(20);
  check('clicking logo does not trigger sip animation or pearl',
    !logo.classList.contains('gx-sipping') && count('.gx-sip-pearl') === 0);
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  check('index.html has no rhythm.js or rhythm.css',
    !htmlSrc.includes('rhythm.js') && !htmlSrc.includes('rhythm.css'));

  console.log('\n=== 4. type "boba" / tap footer cup ===');
  let rain = count('.gx-rain');
  const key = (k) => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true }));
  key('x'); 'boba'.split('').forEach(key);
  await sleep(30);
  check('typing b, o, b, a rains 30 more drops', count('.gx-rain') - rain === 30, '+' + (count('.gx-rain') - rain));
  check('rain toast shown', /boba|ฝนไข่มุก/i.test(document.querySelector('.gx-toast').textContent),
    document.querySelector('.gx-toast').textContent);
  rain = count('.gx-rain');
  const fb = document.querySelector('.footer-boba');
  for (let i = 0; i < 5; i++) fb.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(30);
  check('5 taps on the footer cup also rains (mobile fallback)', count('.gx-rain') - rain === 30,
    '+' + (count('.gx-rain') - rain));

  console.log('\n=== 6. avatar click bounce kept, emoji pop removed ===');
  const avatar = document.querySelector('.hero-avatar');
  avatar.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: 900, clientY: 300 }));
  await sleep(20);
  check('clicking avatar keeps .gx-pet bounce', avatar.classList.contains('gx-pet'));
  check('clicking avatar spawns 0 .gx-pop emoji', count('.gx-pop') === 0, count('.gx-pop'));

  console.log('\n=== no audio + works tabs unaffected ===');
  document.getElementById('nav-about').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  document.querySelector('.tab-btn').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(20);
  check('no WebAudio oscillators created anywhere', window.__osc === 0, window.__osc);
  document.querySelector('[data-tab="lyrics"]').dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
  await sleep(20);
  const shown = [...document.querySelectorAll('.work-card')].filter(c => c.style.display !== 'none');
  check('lyrics tab shows only the lyrics card', shown.length === 1 && shown[0].dataset.tab === 'lyrics',
    shown.map(c => c.dataset.tab).join(','));

  console.log('\n=== GSAP animations + performance guards ===');
  const jsSrc = fs.readFileSync(path.join(ROOT, 'script.js'), 'utf8');
  const cssSrc = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  check('index.html loads GSAP and ScrollTrigger',
    htmlSrc.includes('gsap.min.js') && htmlSrc.includes('ScrollTrigger.min.js'));
  check('ScrollTrigger registered with gsap.registerPlugin',
    window.__gsap.registered.includes(window.ScrollTrigger));
  check('GSAP timelines created (hero + about + follow)', window.__gsap.timelines >= 3, window.__gsap.timelines);
  check('hero parallax uses gsap.quickTo (x & y)', window.__gsap.quickToCalls === 2, window.__gsap.quickToCalls);
  check('initial work cards use ScrollTrigger.batch + refresh',
    window.__gsap.batchCalls >= 1 && window.__gsap.refreshes >= 1,
    `batch=${window.__gsap.batchCalls}, refresh=${window.__gsap.refreshes}`);
  check('tab switch animates cards with gsap.fromTo', window.__gsap.fromToCalls >= 1, window.__gsap.fromToCalls);
  check('boba canvas draws cached sprites (drawImage), no per-frame ctx.filter',
    jsSrc.includes('drawImage(this.sprite') && !jsSrc.includes('ctx.filter ='));
  check('canvas loop pauses on hidden tab', jsSrc.includes('visibilitychange'));
  check('hero parallax uses gsap.quickTo', jsSrc.includes('gsap.quickTo'));
  check('prefers-reduced-motion handled via gsap.matchMedia', jsSrc.includes('gsap.matchMedia'));
  check('YouTube iframes lazy-load', jsSrc.includes('loading=\"lazy\"'));
  check('no backdrop-filter declaration left in style.css', !/backdrop-filter\s*:/.test(cssSrc));

  console.log('\n' + (fail === 0 ? 'ALL PASS' : 'FAILURES') + '  —  ' + pass + ' passed, ' + fail + ' failed');
  window.close();
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
