/* Route-owned measurement. GA history pageviews must be OFF for this stream. */
(() => {
  const measurementId = 'G-Y7QXE047WL';
  const exclusionKey = 'mj-analytics-excluded';
  let enabled = ['mj-kim.com', 'www.mj-kim.com'].includes(location.hostname);
  try { enabled = enabled && localStorage.getItem(exclusionKey) !== '1'; } catch (_) { enabled = false; }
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
  window.PortfolioAnalytics = {
    beginRoute() {
      flush();
      transitioning = true;
      started = null;
    },
    endRoute(path, title) {
      transitioning = false;
      departed = false;
      if (!enabled) return;
      if (!page || page.page_path !== path || page.page_title !== title) {
        const referrer = page ? page.page_location : document.referrer;
        page = {page_path: path, page_title: title,
          page_location: location.origin + '/#' + path, page_referrer: referrer,
          project_id: path.startsWith('/work/') ? path.slice(6) : path === '/about' ? 'about' : 'home'};
        depths = new Set();
        pending = 0;
        window.gtag('config', measurementId, {...page, send_page_view: false});
        emit('page_view');
      }
      started = active() ? performance.now() : null;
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
  const timer = setInterval(flush, 15000);
  window.addEventListener('blur', flush);
  window.addEventListener('focus', flush);
  document.addEventListener('visibilitychange', flush);
  window.addEventListener('pagehide', () => { departed = true; flush(); });
  window.addEventListener('pageshow', () => { departed = false; flush(); });
  window.addEventListener('storage', event => {
    if (event.key === exclusionKey && event.newValue === '1') {
      enabled = false;
      window['ga-disable-' + measurementId] = true;
      started = null;
      pending = 0;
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
