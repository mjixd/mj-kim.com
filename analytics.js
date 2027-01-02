/* Route-owned measurement. GA history pageviews must be OFF for this stream. */
(() => {
  const measurementId = 'G-Y7QXE047WL';
  const exclusionKey = 'mj-analytics-excluded';
  let enabled = ['mj-kim.com', 'www.mj-kim.com'].includes(location.hostname);
  try { enabled = enabled && localStorage.getItem(exclusionKey) !== '1'; } catch (_) { enabled = false; }
  // Keep campaign attribution without sending arbitrary query strings to GA.
  const campaign = new URLSearchParams();
  for (const [key, value] of new URLSearchParams(location.search)) {
    if (/^utm_(source|medium|campaign|id|term|content|source_platform|creative_format|marketing_tactic)$/.test(key)) campaign.append(key, value);
  }
  let entryReferrer = document.referrer;
  try {
    const entry = JSON.parse(sessionStorage.getItem('portfolio-entry'));
    sessionStorage.removeItem('portfolio-entry');
    if (entry && '#' + entry.path === location.hash) entryReferrer = entry.referrer;
  } catch {}
  let page = null, transitioning = false, started = null, opened = null, departed = false;
  let depths = new Set();
  const active = () => enabled && !transitioning && !departed && document.visibilityState === 'visible' && document.hasFocus();
  const emit = (name, values = {}) => {
    if (enabled && page) window.gtag('event', name, {...page, ...values, send_to: measurementId});
  };
  // Send only new intervals. Rounded endpoints keep millisecond totals additive.
  const clock = () => Math.round(performance.now());
  function flush(event) {
    if (!enabled || !page) return;
    const now = clock();
    const elapsed = opened === null ? 0 : Math.max(0, now - opened);
    const focused = started === null ? 0 : Math.max(0, now - started);
    if (elapsed || focused) emit('page_timing', {
      page_elapsed_sec: elapsed / 1000, page_active_sec: focused / 1000
    });
    if (focused) emit('project_engagement', {active_time_ms: focused});
    opened = transitioning || departed ? null : now;
    started = event?.type !== 'blur' && active() ? now : null;
    for (const [card, timer] of timers) recordCardTime(card, timer, now);
  }
  // A quick pass may precede a sustained view on a later scroll.
  const passed = new Set(), viewed = new Set(), timers = new Map(), played = new Set();
  let cards = [];
  function cardFields(card) {
    const {cardId, cardPosition} = card.dataset;
    return {project_id:cardId, card_id:cardId, card_position:Number(cardPosition), content_group:cardPosition + ' · ' + cardId};
  }
  function visibleEnough(element) {
    const rect = element.getBoundingClientRect();
    const top = document.getElementById('nav')?.getBoundingClientRect().bottom || 0;
    const visible = Math.min(rect.bottom, innerHeight) - Math.max(top, rect.top);
    return rect.height > 0 && visible >= Math.min(rect.height, innerHeight) / 2;
  }
  function recordCardTime(card, timer, now) {
    const ms = now - timer.last;
    if (ms > 0) emit('project_card_timing', {...cardFields(card), card_visible_sec: ms / 1000});
    timer.last = now;
  }
  function stopCard(card, timer, scrolling) {
    clearTimeout(timer.handle);
    timers.delete(card);
    const now = clock();
    recordCardTime(card, timer, now);
    const id = card.dataset.cardId;
    if (scrolling && !viewed.has(id) && !passed.has(id) && now - timer.start < 1000) {
      passed.add(id);
      emit('project_card_pass', cardFields(card));
    }
  }
  function stopCards() {
    for (const [card, timer] of timers) stopCard(card, timer, false);
  }
  function checkCards(scrolling) {
    if (!cards.length) return;
    if (!active()) return stopCards();
    for (const card of cards) {
      const timer = timers.get(card);
      if (!card.isConnected || !visibleEnough(card)) {
        if (timer) stopCard(card, timer, scrolling);
      } else if (!timer) {
        const start = clock();
        const entry = {start, last:start};
        timers.set(card, entry);
        const id = card.dataset.cardId;
        if (viewed.has(id)) continue;
        entry.handle = setTimeout(() => {
          if (timers.get(card) !== entry) return;
          if (!active() || !card.isConnected || !visibleEnough(card)) return stopCard(card, entry, false);
          viewed.add(id);
          emit('project_card_view', cardFields(card));
        }, 1000);
      }
    }
  }
  function recordVideo(video) {
    if (!active() || !video.isConnected || video.paused) return;
    const id = (video.currentSrc || video.src || '').split('?')[0].split('/').pop();
    if (!id || played.has(id) || !visibleEnough(video)) return;
    played.add(id);
    emit('video_play', {video_title:id, playback_type:video.controls ? 'controls_available' : 'automatic'});
  }
  let videos = [];
  function checkVisible(event) {
    checkCards(event?.type === 'scroll');
    for (const video of videos) recordVideo(video);
  }
  window.PortfolioAnalytics = {
    beginRoute() {
      transitioning = true;
      stopCards();
      flush();
      cards = [];
      videos = [];

    },
    endRoute(path, title) {
      transitioning = false;
      departed = false;
      if (!enabled) return;
      if (!page || page.page_path !== path || page.page_title !== title) {
        const referrer = page ? page.page_location : entryReferrer;
        page = {page_path: path, page_title: title,
          page_location: location.origin + path + (!page && campaign.size ? '?' + campaign : ''), page_referrer: referrer,
          project_id: path.startsWith('/work/') ? path.slice(6) : path === '/about' ? 'about' : 'home'};
        passed.clear();
        viewed.clear();
        played.clear();
        depths = new Set();
        window.gtag('config', measurementId, {...page, send_page_view: false});
        emit('page_view');
      }
      opened = clock();
      started = active() ? opened : null;
      cards = path === '/' ? Array.from(document.querySelectorAll?.('[data-card-id]') || []) : [];
      videos = Array.from(document.querySelectorAll?.('main video') || []);
      checkVisible();
    }
  };
  window['ga-disable-' + measurementId] = !enabled;
  if (!enabled) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', measurementId, {send_page_view: false,
    linker: {domains: ['mj-kim.com', 'yonguk.net']}});
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  document.head.appendChild(script);
  function trackAction(event) {
    if (!page || !enabled || transitioning || (event.type === 'auxclick' && event.button !== 1)) return;
    const target = event.target.closest?.('a[href], [data-copy-email]');
    if (!target) return;
    if (target.dataset.cardId) emit('project_card_click', cardFields(target));
    else if (target.hasAttribute('data-copy-email') || target.protocol === 'mailto:') {
      emit('contact_click', {contact_method:target.protocol === 'mailto:' ? 'email' : 'copy'});
    } else if (target.origin === location.origin && /^\/(tokenproof|hello-w-play)\/?$/.test(target.pathname)) {
      emit('prototype_open', {prototype_id:target.pathname.split('/')[1]});
    } else if (['www.youtube.com','youtu.be'].includes(target.hostname)) {
      emit('video_link_click', {video_title:target.textContent.trim().slice(0,90)});
    }
  }
  document.addEventListener('click', trackAction, true);
  document.addEventListener('auxclick', trackAction, true);
  document.addEventListener('playing', e => {
    if (e.target.tagName === 'VIDEO') recordVideo(e.target);
  }, true);
  document.addEventListener('load', e => {
    const frame = e.target;
    if (frame.tagName !== 'IFRAME' || !frame.contentDocument) return;
    const id = new URL(frame.src).pathname.split('/')[1];
    if (!['tokenproof','hello-w-play'].includes(id)) return;
    const onUse = event => {
      if (!event.isTrusted || !frame.isConnected || event.key === 'Tab') return;
      frame.contentDocument.removeEventListener('pointerdown', onUse, true);
      frame.contentDocument.removeEventListener('keydown', onUse, true);
      emit('prototype_interaction', {prototype_id:id});
    };
    frame.contentDocument.addEventListener('pointerdown', onUse, true);
    frame.contentDocument.addEventListener('keydown', onUse, true);
  }, true);
  window.addEventListener('scroll', checkVisible, {passive:true});
  window.addEventListener('resize', checkVisible);
  window.addEventListener('blur', stopCards);
  window.addEventListener('focus', checkVisible);
  document.addEventListener('visibilitychange', checkVisible);
  const timer = setInterval(() => { if (active()) flush(); }, 15000);
  window.addEventListener('blur', flush);
  window.addEventListener('focus', flush);
  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', () => { departed = true; stopCards(); flush(); });
  window.addEventListener('pageshow', () => { departed = false; flush(); checkVisible(); });
  window.addEventListener('storage', event => {
    if (event.key === exclusionKey && event.newValue === '1') {
      enabled = false;
      window['ga-disable-' + measurementId] = true;
      started = null;
      opened = null;
      stopCards();
      clearInterval(timer);
    }
  });
  window.addEventListener('scroll', () => {
    if (!page || !active() || window.scrollY <= 0) return;
    const height = Math.max(document.documentElement.scrollHeight, document.body?.scrollHeight || 0);
    if (height <= window.innerHeight) return;
    const bottom = window.scrollY + window.innerHeight;
    const percent = bottom >= height - 2 ? 100 : Math.min(100, bottom / height * 100);
    for (const depth of [25, 50, 75, 90, 100]) {
      if (percent >= depth && !depths.has(depth)) {
        depths.add(depth);
        emit('scroll_depth', {percent_scrolled: depth});
      }
    }
  }, {passive: true});
})();
