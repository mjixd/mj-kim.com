const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function browser({host = 'mj-kim.com', excluded = false, hash = '#/work/samsung'} = {}) {
  let now = 0;
  const listeners = new Map();
  const timers = new Map();
  const scripts = [];
  let nextTimer = 1;
  const on = (type, fn) => {
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(fn);
  };
  const document = {
    visibilityState: 'visible', hidden: false, focused: true,
    hasFocus() { return this.focused; },
    referrer: 'https://example.org/referral', title: 'Loading',
    documentElement: {scrollHeight: 2000, clientHeight: 500, scrollTop: 0},
    body: {scrollHeight: 2000},
    addEventListener: on,
    querySelector: () => null, querySelectorAll: () => [],
    createElement: () => ({}),
    head: {appendChild: s => scripts.push(s), append: s => scripts.push(s)},
  };
  const location = {hostname: host, origin: `https://${host}`, pathname: '/', hash,
    href: `https://${host}/${hash}`, search: '', protocol: 'https:'};
  const storage = new Map(excluded ? [['mj-analytics-excluded', '1']] : []);
  const window = {
    document, location, URL, URLSearchParams, console, innerHeight: 500, scrollY: 0, pageYOffset: 0,
    localStorage: {getItem: k => storage.get(k) ?? null, setItem: (k,v) => storage.set(k,String(v))},
    performance: {now: () => now}, addEventListener: on, removeEventListener() {},
    setInterval: (fn, delay) => {const id = nextTimer++; timers.set(id,{fn,delay}); return id;},
    clearInterval: id => timers.delete(id),
    setTimeout: fn => {const id = nextTimer++; timers.set(id,{fn,delay:0}); return id;},
    clearTimeout: id => timers.delete(id),
    requestAnimationFrame: fn => { fn(now); return 1; }, cancelAnimationFrame() {},
  };
  window.window = window;
  window.self = window;
  const context = vm.createContext(window);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../analytics.js'), 'utf8'), context);
  const emit = (type, fields = {}) => (listeners.get(type) || []).forEach(fn => fn({type,...fields}));
  const events = name => Array.from(window.dataLayer || []).map(args => Array.from(args))
    .filter(args => args[0] === 'event' && (!name || args[1] === name))
    .map(args => JSON.parse(JSON.stringify({name: args[1], ...args[2]})));
  const api = window.PortfolioAnalytics;
  return {window, document, scripts, storage, api, emit, events, context,
    advance: ms => {now += ms;}, tick: () => [...timers.values()].forEach(t => t.fn()),
    route: (route, title) => {api.beginRoute(); api.endRoute(route, title);},
    scroll: y => {window.scrollY = window.pageYOffset = y; document.documentElement.scrollTop = y; emit('scroll');},
  };
}

test('deep link emits one committed view with correct title and no automatic pageview', () => {
  const b = browser();
  assert.equal(b.events('page_view').length, 0);
  b.route('/work/samsung', 'Samsung | MJ');
  const [view] = b.events('page_view');
  assert.equal(b.events('page_view').length, 1);
  assert.equal(view.page_path, '/work/samsung');
  assert.equal(view.page_title, 'Samsung | MJ');
  assert.equal(view.page_location, 'https://mj-kim.com/work/samsung');
  assert.equal(view.page_referrer, b.document.referrer);
  assert.equal(view.project_id, 'samsung');
  const config = Array.from(b.window.dataLayer).map(a => Array.from(a)).find(a => a[0] === 'config');
  assert.equal(config[2].send_page_view, false);
  assert.equal(b.scripts.length, 1);
});

test('same route rendering dedupes and back navigation starts a fresh visit', () => {
  const b = browser();
  b.route('/', 'Home'); b.route('/', 'Home');
  b.route('/about', 'About'); b.route('/work/samsung', 'Samsung'); b.route('/about', 'About');
  const views = b.events('page_view');
  assert.deepEqual(views.map(v => v.page_path), ['/', '/about', '/work/samsung', '/about']);
  assert.equal(views[1].page_referrer, 'https://mj-kim.com/');
  assert.equal(views[3].page_referrer, 'https://mj-kim.com/work/samsung');
});

test('scroll thresholds are once per visit and require route-owned scroll events', () => {
  const b = browser(); b.route('/work/samsung', 'Samsung');
  b.scroll(1500); b.scroll(1500); b.scroll(0);
  assert.deepEqual(b.events('scroll_depth').map(e => e.percent_scrolled), [25,50,75,90,100]);
  b.api.beginRoute(); b.scroll(1500); b.api.endRoute('/about', 'About'); b.tick();
  assert.equal(b.events('scroll_depth').length, 5, 'prior page bottom cannot create new-route depth');
  b.scroll(500);
  assert.deepEqual(b.events('scroll_depth').slice(5).map(e => e.percent_scrolled), [25,50]);
  assert.ok(b.events('scroll_depth').slice(5).every(e => e.page_path === '/about'));
  b.route('/work/samsung', 'Samsung'); b.scroll(1500);
  assert.equal(b.events('scroll_depth').filter(e => e.page_path === '/work/samsung').length, 10);
});

test('short pages do not manufacture scroll-depth events', () => {
  const b = browser(); b.document.documentElement.scrollHeight = b.document.body.scrollHeight = 400;
  b.route('/', 'Home'); b.scroll(0); b.tick();
  assert.equal(b.events('scroll_depth').length, 0);
});

test('visible focused time belongs to outgoing page and repeated lifecycle flush does not duplicate', () => {
  const b = browser(); b.route('/work/samsung', 'Samsung');
  b.advance(1200); b.document.focused = false; b.emit('blur');
  b.advance(8000); b.emit('blur'); b.document.visibilityState = 'hidden'; b.document.hidden = true; b.emit('visibilitychange');
  b.advance(3000); b.document.visibilityState = 'visible'; b.document.hidden = false; b.emit('visibilitychange');
  b.advance(1000); b.document.focused = true; b.emit('focus');
  b.advance(700); b.route('/about', 'About');
  b.advance(500); b.emit('pagehide'); b.emit('pagehide');
  const events = b.events('project_engagement');
  const total = route => events.filter(e => e.page_path === route).reduce((n,e) => n + e.active_time_ms, 0);
  assert.equal(total('/work/samsung'), 1900);
  assert.equal(total('/about'), 500);
  assert.ok(events.every(e => e.active_time_ms > 0));
});

test('periodic engagement reports deltas, not cumulative totals', () => {
  const b = browser(); b.route('/', 'Home');
  b.advance(15000); b.tick(); b.advance(15000); b.tick(); b.advance(1000); b.route('/about', 'About');
  assert.equal(b.events('project_engagement').reduce((n,e) => n+e.active_time_ms,0), 31000);
  assert.ok(b.events('project_engagement').every(e => e.page_path === '/'));
});

for (const options of [{excluded:true}, {host:'localhost'}, {host:'127.0.0.1'}, {host:'[::1]'}, {host:'preview.example.org'}]) {
  test(`excluded/test browser sends and loads nothing: ${JSON.stringify(options)}`, () => {
    const b = browser(options); b.route('/work/samsung', 'Samsung'); b.scroll(1500); b.advance(15000); b.tick(); b.emit('pagehide');
    assert.equal(b.scripts.length, 0); assert.equal(b.events().length, 0);
    assert.equal((b.window.dataLayer || []).length, 0);
  });
}

test('cross-tab explicit exclusion drops pending time and stops subsequent tracking', () => {
  const b = browser(); b.route('/', 'Home'); b.advance(1200);
  b.storage.set('mj-analytics-excluded', '1');
  b.emit('storage', {key:'mj-analytics-excluded', newValue:'1'});
  const count = b.events().length;
  b.route('/about', 'About'); b.scroll(1500); b.advance(15000); b.tick(); b.emit('pagehide');
  assert.equal(b.events().length, count);
  assert.equal(b.window['ga-disable-G-Y7QXE047WL'], true);
});


test('real router wires rendered titles and canonical project paths to analytics', () => {
  const b = browser();
  const noop = () => {};
  Object.assign(b.window, {
    stopMorph:noop, stopCarousel:noop, stopSlideVideos:noop, stopSolutionStory:noop,
    bindSlideVideos:noop, bindCarousel:noop, syncHeaderRole:noop,
    DominoZoom:{cleanup:noop}, DominoBackground:{cleanup:noop}, SiriStory:{cleanup:noop}, SamsungStory:{cleanup:noop},
    CASES:[{slug:'samsung'}, {slug:'domino-mvp'}],
    history:{replaceState:(_s,_t,url) => {b.window.location = new URL(url, b.window.location.origin);}},
    renderHome:() => {b.document.title = 'Home';},
    renderAbout:() => {b.document.title = 'About';},
    renderCase:slug => {b.document.title = ['samsung','domino-mvp'].includes(slug) ? slug : 'Home';},
  });
  const html = fs.readFileSync(path.join(__dirname, '../index.html'),'utf8');
  const routeSource = html.match(/function portfolioPath\(\)\{[\s\S]*?(?=window\.addEventListener\('popstate', route\);)/);
  assert.ok(routeSource, 'router entrypoint remains identifiable');
  vm.runInContext(routeSource[0], b.context);
  for (const hash of ['#/work/samsung', '#/about', '#/work/samsung', '#/work/domino-mydata/deck/2', '#/work/not-a-project']) {
    b.window.location.hash = hash;
    vm.runInContext('route()', b.context);
  }
  assert.deepEqual(b.events('page_view').map(e => [e.page_path,e.page_title]), [
    ['/work/samsung','samsung'], ['/about','About'], ['/work/samsung','samsung'], ['/work/domino-mvp','domino-mvp'], ['/','Home'],
  ]);
});

test('entrypoint owns only one analytics initialization and preferences never load tracking', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'),'utf8');
  assert.equal((html.match(/src=["']\/?analytics\.js(?:\?[^"']*)?["']/g) || []).length, 1);
  assert.doesNotMatch(html, /googletagmanager\.com|gtag\s*\(|dataLayer\s*=/, 'legacy inline initialization bypasses exclusion and duplicates pageviews');
  const prefs = fs.readFileSync(path.join(__dirname, '../analytics-preferences.html'),'utf8');
  assert.match(prefs, /name="robots"[^>]*content="[^"]*noindex/);
  assert.doesNotMatch(prefs, /googletagmanager\.com|src=["'][^"']*analytics\.js|gtag\s*\(/);
});

test('BFCache departure excludes absent time and restored focus resumes once', () => {
  const b = browser(); b.route('/about', 'About');
  b.advance(500); b.emit('pagehide', {persisted:true});
  b.advance(60000); b.tick(); b.emit('pageshow', {persisted:true});
  b.advance(700); b.emit('pagehide', {persisted:true});
  assert.equal(b.events('project_engagement').reduce((n,e) => n + e.active_time_ms, 0),1200);
  assert.equal(b.events('page_view').length,1);
});

test('same-route render retains scroll deduplication and elapsed engagement', () => {
  const b = browser(); b.route('/about','About'); b.scroll(1500); b.advance(300);
  b.route('/about','About'); b.scroll(1500); b.advance(400); b.emit('pagehide');
  assert.equal(b.events('page_view').length,1);
  assert.equal(b.events('scroll_depth').length,5);
  assert.equal(b.events('project_engagement').reduce((n,e) => n + e.active_time_ms, 0),700);
});

test('preference controls persist browser-specific exclusion and inclusion', () => {
  const html = fs.readFileSync(path.join(__dirname, '../analytics-preferences.html'),'utf8');
  const elements = new Map(['state','exclude','include'].map(id => [id,{textContent:'', addEventListener(_type,fn){this.click=fn;}}]));
  const storage = new Map();
  const context = vm.createContext({document:{getElementById:id=>elements.get(id)},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});
  vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],context);
  elements.get('exclude').click(); assert.equal(storage.get('mj-analytics-excluded'),'1');
  elements.get('include').click(); assert.equal(storage.get('mj-analytics-excluded'),'0');
});

test('timing deltas preserve fractions across tab changes, repeat exposure and exit', () => {
  const b = browser();
  let top = 0;
  const card = {dataset:{cardId:'meta', cardPosition:'3'}, isConnected:true,
    getBoundingClientRect:()=>({top, bottom:top+400, height:400})};
  b.document.getElementById = () => null;
  b.document.querySelectorAll = q => q === '[data-card-id]' ? [card] : [];
  b.route('/', 'Home');
  b.advance(350); top = 600; b.scroll(10);
  b.advance(150); top = 0; b.scroll(0);
  b.advance(15000); b.tick();
  b.advance(250); b.document.focused = false; b.emit('blur');
  b.advance(5000); b.document.focused = true; b.emit('focus');
  b.advance(1250); b.route('/about','About');
  b.advance(900); b.emit('pagehide'); b.emit('pagehide');
  const totals = key => Math.round(b.events('page_timing').filter(e=>e.page_path==='/')
    .reduce((sum,e)=>sum+e[key],0)*1000);
  assert.equal(totals('page_elapsed_sec'),22000);
  assert.equal(totals('page_active_sec'),17000);
  const times = b.events('project_card_timing');
  assert.deepEqual(times.map(e=>e.card_visible_sec),[0.35,15,0.25,1.25]);
  assert.ok(times.every(e=>e.project_id==='meta' && e.page_path==='/'));
  assert.equal(b.events('project_card_view').length,1);
  assert.equal(b.events('page_timing').at(-1).page_elapsed_sec,0.9);
});
