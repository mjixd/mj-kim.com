const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = 'https://mj-kim.com';
const root = path.resolve(__dirname, '..');
let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE }); });
after(async () => { await browser?.close(); });

async function open(t, url) {
  const page = await browser.newPage({ reducedMotion: 'reduce', serviceWorkers: 'block' });
  t.after(() => page.close());
  page.setDefaultTimeout(4000);
  // Only serve real static documents, scripts and styles. Never contact GA or production.
  const documents = [];
  await page.context().route('**/*', route => {
    const request = route.request();
    const { origin: host, pathname } = new URL(request.url());
    if (host !== origin || !['document', 'script', 'stylesheet'].includes(request.resourceType())) {
      return route.abort();
    }
    const file = path.resolve(root, '.' + decodeURIComponent(pathname));
    if (file !== root && !file.startsWith(root + path.sep)) return route.abort();
    const match = [file, file + '.html', path.join(file, 'index.html')]
      .find(name => fs.statSync(name, { throwIfNoEntry: false })?.isFile());
    if (match && request.resourceType() === 'document') documents.push(match);
    return match ? route.fulfill({ path: match }) : route.fulfill({ status: 404 });
  });
  const response = await page.goto(origin + url, { referer: 'https://example.org/' });
  assert.equal(response.status(), 200, url);
  assert.match(fs.readFileSync(documents[0], 'utf8'), /<meta name="robots" content="noindex/);
  await page.locator('main').waitFor({ state: 'attached' });
  assert.match(await page.locator('meta[name=robots]').getAttribute('content'), /\bnoindex\b/);
  return page;
}

function events(page, name) {
  return page.evaluate(name => window.dataLayer
    .filter(entry => entry[0] === 'event' && entry[1] === name)
    .map(entry => entry[2]), name);
}

for (const [url, expected, heading] of [
  ['/work/samsung', '/work/samsung', /AI Office/],
  ['/about', '/about', /About/],
  ['/#/work/domino-mydata', '/work/domino-mvp', /business strategy/],
  ['/#/work/samsung/deck/3', '/work/samsung', /AI Office/],
]) {
  test(url, async t => {
    const page = await open(t, url);
    assert.equal(page.url(), origin + expected);
    assert.match(await page.locator('h1').innerText(), heading);
    const views = await events(page, 'page_view');
    assert.equal(views.length, 1);
    assert.equal(views[0].page_location, origin + expected);
    assert.equal(views[0].page_path, expected);
    assert.equal(views[0].page_referrer, 'https://example.org/');
    assert.equal(views[0].project_id, expected.split('/').pop());
  });
}

async function openHomeCard(t) {
  const page = await open(t, '/');
  const card = page.locator('.strip').nth(1);
  const show = fraction => card.evaluate((element, fraction) => {
    const { top, height } = element.getBoundingClientRect();
    scrollBy({ top: Math.ceil(top - innerHeight + Math.min(height, innerHeight) * fraction), behavior: 'instant' });
  }, fraction);
  const views = async () => (await events(page, 'project_card_view')).filter(e => e.card_id === 'domino-mvp');
  await page.setViewportSize({ width: 1200, height: 420 });
  assert.ok(await card.evaluate(element => element.offsetHeight > innerHeight));
  return { page, card, show, views };
}

async function passes(page) {
  return (await events(page, 'project_card_pass')).filter(e => e.card_id === 'domino-mvp');
}

test('quick scroll passes once per home visit and still allows a later view', async t => {
  const { page, show, views } = await openHomeCard(t);
  const scroll = async fraction => {
    await show(fraction);
    await page.waitForTimeout(120);
  };
  await scroll(0.4);
  await scroll(0.2);
  await scroll(0.5);
  assert.deepEqual(await passes(page), []);
  await scroll(0.4);
  assert.equal((await passes(page))[0].project_id, "domino-mvp");
  assert.deepEqual((await passes(page)).map(e => [e.card_position, e.content_group]),
    [[2, '2 · domino-mvp']]);
  await scroll(0.6);
  await scroll(0.4);
  await page.waitForTimeout(1100);
  assert.equal((await passes(page)).length, 1);
  assert.deepEqual(await views(), []);
  await show(0.6);
  await page.waitForTimeout(1150);
  assert.equal((await views()).length, 1);
});

test('home card counts sustained visibility, then click and history visits', async t => {
  const { page, card, show, views } = await openHomeCard(t);
  await show(0.4);
  await page.waitForTimeout(1150);
  assert.equal((await views()).length, 0);
  await show(0.6);
  await page.waitForTimeout(750);
  assert.equal((await views()).length, 0);
  await page.waitForTimeout(450);
  const impressions = await views();
  assert.equal(impressions.length, 1);
  assert.equal(impressions[0].project_id, "domino-mvp");
  assert.equal(impressions[0].card_position, 2);
  await card.click();
  await page.waitForURL(origin + '/work/domino-mvp');
  const clicks = await events(page, 'project_card_click');
  assert.equal(clicks.length, 1);
  assert.equal(clicks[0].project_id, "domino-mvp");
  assert.equal(clicks[0].card_id, 'domino-mvp');
  assert.equal(clicks[0].card_position, 2);
  await page.goBack();
  await page.locator('.strip').first().waitFor();
  assert.equal(page.url(), origin + '/');
  await page.goForward();
  await page.locator('.pager').waitFor();
  assert.equal(page.url(), origin + '/work/domino-mvp');
  assert.deepEqual((await events(page, 'page_view')).map(e => e.project_id),
    ['home', 'domino-mvp', 'home', 'domino-mvp']);
});

test('video playback and contact are attributed to Samsung', async t => {
  const page = await open(t, '/#/work/samsung');
  // Simulate a playing video without fetching or decoding a media file.
  await page.locator('.prototype-video').evaluate(video => {
    video.scrollIntoView({ block: 'center', behavior: 'instant' });
    Object.defineProperty(video, 'paused', { value: false });
    video.dispatchEvent(new Event('playing'));
    video.dispatchEvent(new Event('playing'));
  });
  await page.locator('button[data-copy-email]').first().click();
  for (const name of ['video_play', 'contact_click']) {
    assert.deepEqual((await events(page, name)).map(e => e.project_id), ['samsung'], name);
  }
});

test('opening the Tokenproof prototype is attributed to Samsung', async t => {
  const page = await open(t, '/#/work/samsung');
  await page.evaluate(() => window.addEventListener('click', e => e.preventDefault(), { once: true }));
  await page.locator('a[href$="tokenproof/"]').first().click();
  assert.deepEqual((await events(page, 'prototype_open')).map(e => e.project_id), ['samsung']);
});

test('blur resets the card timer and renewed visibility counts once per home visit', async t => {
  const page = await open(t, '/');
  const show = () => page.locator('.strip').nth(1).evaluate(card =>
    card.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const groups = async () => (await events(page, 'project_card_view'))
    .filter(e => e.card_id === 'domino-mvp').map(e => e.content_group);
  await show();
  await page.waitForTimeout(600);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(600);
  assert.deepEqual(await groups(), []);
  assert.deepEqual(await passes(page), []);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(1150);
  assert.deepEqual(await groups(), ['2 · domino-mvp']);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(100);
  assert.deepEqual(await passes(page), []);
  await show();
  await page.waitForTimeout(1150);
  assert.deepEqual(await groups(), ['2 · domino-mvp']);
});

test('only the first interaction inside the real Tokenproof frame is counted', async t => {
  const page = await open(t, '/work/samsung');
  const frame = page.locator('iframe[src$="tokenproof/"]');
  await frame.scrollIntoViewIfNeeded();
  const button = frame.contentFrame().locator('button:visible').first();
  await button.waitFor({ timeout: 10000 });
  assert.deepEqual(await events(page, 'prototype_interaction'), []);
  await button.click();
  await button.click();
  const uses = await events(page, 'prototype_interaction');
  assert.deepEqual(uses.map(e => [e.project_id, e.prototype_id]), [['samsung', 'tokenproof']]);
});
