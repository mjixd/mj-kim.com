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
  let page = null, transitioning = false, started = null, pending = 0, departed = false;
  let depths = new Set();
  const active = () => enabled && !transitioning && !departed && document.visibilityState === 'visible' && document.hasFocus();
  const emit = (name, values = {}) => {
    if (enabled && page) window.gtag('event', name, {...page, ...values, send_to: measurementId});
  };
  function flush() {
    const now = performance.now();
    if (started !== null) pending += Math.max(0, now - started);
    started = null;
    const elapsed = Math.floor(pending);
    if (elapsed > 0) {
      emit('project_engagement', {active_time_ms: elapsed});
      pending -= elapsed;
    }
    if (page && active()) started = now;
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
  function stopCards() {
    for (const timer of timers.values()) clearTimeout(timer.handle);
    timers.clear();
  }
  function checkCards(scrolling) {
    if (!cards.length) return;
    if (!active()) return stopCards();
    for (const card of cards) {
      if (viewed.has(card.dataset.cardId)) continue;
      const timer = timers.get(card);
      if (!visibleEnough(card)) {
        if (!timer) continue;
        clearTimeout(timer.handle);
        const id = card.dataset.cardId;
        if (scrolling && !passed.has(id) && performance.now() - timer.start < 1000) {
          passed.add(id);
          emit('project_card_pass', cardFields(card));
        }
        timers.delete(card);
      } else if (!timer) {
        timers.set(card, {start:performance.now(), handle:setTimeout(() => {
          timers.delete(card);
          if (!active() || !card.isConnected || !visibleEnough(card)) return;
          viewed.add(card.dataset.cardId);
          emit('project_card_view', cardFields(card));
        }, 1000)});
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
      flush();
      stopCards();
      cards = [];
      videos = [];
      transitioning = true;
      started = null;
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
        pending = 0;
        window.gtag('config', measurementId, {...page, send_page_view: false});
        emit('page_view');
      }
      started = active() ? performance.now() : null;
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
  const timer = setInterval(flush, 15000);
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
      pending = 0;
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
