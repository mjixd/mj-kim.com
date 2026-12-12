const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8789/';
// Editorial contract, independent of the production arrays and indices.
const approved = [
  'AI-native Product Designer', 'Systems-minded Product Designer',
  'Systems-minded Design Strategist', 'AI-native Design Strategist',
  'AI-native Design Engineer', 'Design-to-code Design Engineer',
  'Design-to-code Builder', 'AI-native Builder', 'AI-native Product Lead',
  'Strategic Product Lead', 'Strategic Design Lead', 'AI-native Design Lead'
];

(async () => {
  const browser = await pw.chromium.launch({ headless: true });
  try {
    for (const reduced of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      if (process.env.HTML_FIXTURE) await page.route(base, route => route.fulfill({ contentType: 'text/html', body: readFileSync(process.env.HTML_FIXTURE, 'utf8') }));
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.clock.install();
      await page.clock.pauseAt(new Date(Date.now() + 1000));
      await page.goto(base + '#/');
      await page.evaluate(() => {
        window.phraseSamples = [];
        const start = performance.now();
        function sample() {
          const slots = [...document.querySelectorAll('#morph .slot')].map(slot => [...slot.querySelectorAll('.l')].filter(layer => layer.textContent).map(layer => layer.textContent));
          window.phraseSamples.push({ slots, spoken: document.querySelector('#morphText').textContent });
          if (performance.now() - start < 28000) requestAnimationFrame(sample);
        }
        sample();
      });
      await page.clock.runFor(28100);
      const samples = await page.evaluate(() => window.phraseSamples);
      const changes = [];
      for (const { slots, spoken } of samples) {
        assert.ok(approved.includes(spoken), `Invalid accessible phrase: ${spoken}`);
        assert.ok(slots.filter(words => words.length > 1).length <= 1, 'Only one slot may transition at a time');
        for (const prefix of slots[0]) for (const role of slots[1]) {
          assert.ok(approved.includes(`${prefix} ${role}`), `Invalid transition combination: ${prefix} ${role}`);
        }
        if (changes.at(-1) !== spoken) changes.push(spoken);
      }
      assert.deepEqual(changes.slice(0, 13), [...approved, approved[0]], 'Complete cycle and wrap use the approved order');
      await page.evaluate(() => { location.hash = '#/about'; });
      await page.clock.runFor(100);
      await page.evaluate(() => { location.hash = '#/'; });
      await page.clock.runFor(100);
      assert.equal(await page.locator('#morphText').innerText(), approved[0], 'Reentry resets to a valid initial pair');
      assert.deepEqual(errors, []);
      console.log(`PASS: ${reduced ? 'reduced' : 'normal'} motion, ${samples.length} transition samples, all 12 pairs and wrap, route reentry`);
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
