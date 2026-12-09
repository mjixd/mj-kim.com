/* Measured CSS adoption. Pilot and app-wide samples remain separate. */
window.SamsungAdoption = (() => {
  const series = [
    { name: 'Pilot widgets', scope: 'Same two widgets · August–December 2026', change: '0% → 97.8%', points: [
      { label: 'Before PoC', value: 0, display: '0%', detail: 'Before the August 5–18 pilot: 0 token references and 119 hard-coded values across the two widgets.' },
      { label: 'After PoC', value: 52, display: '52.0%', detail: 'After the two-week pilot: 64 token references and 59 hard-coded values. Categories without pipeline tokens remained hard-coded.' },
      { label: 'Dec 9, 2026', value: 97.8, display: '97.8%', detail: 'The same two widgets after continued iteration: 88 token references and 2 hard-coded values.' }
    ]},
    { name: 'App-wide cleanup', scope: 'Oct 29–Dec 9, 2026 · Approximately six weeks', change: '+10.7 pp', points: [
      { label: 'Oct 29, 2026', value: 79.5, display: '79.5%', detail: 'Following the October 29 rollout, app-wide token adoption reached 79.5%. The app scope expanded between this audit and December 9.' },
      { label: 'Dec 9, 2026', value: 90.2, display: '90.2%', detail: 'By December 9: 90.2% adoption across 179 CSS files, with 7,710 token references and 842 hard-coded values. Up 10.7 percentage points since October 29 as the app scope expanded; 179 files describes the latest audit.' }
    ]}
  ];
  const timeline = [
    ['Jul 28–Aug 2', 'Delivered two engineering sessions on design tokens, workflow, and expected benefits.', 'Enablement', 'Shared foundation for token adoption and CDD'],
    ['Aug 5–18', 'Led a two-week design-token and CDD workflow PoC.', 'Pilot', 'Two widgets: 0% → 52.0%'],
    ['Oct 29', 'Drove broader implementation of the token system.', 'Adoption', '25.4% → 79.5%; hard-coded values −72.6%'],
    ['Oct 30', 'Clarified six implementation categories and expanded the token system.', 'Design decisions', 'Tokens 588 → 609; 405 code changes; hard-coded spacing −52%; font sizes −55%'],
    ['Dec 9', 'Directed adoption of existing tokens that remained unused in code.', 'Implementation alignment', '742 replacements; 82.4% → 90.2%; blur adoption 20% → 72%'],
    ['Dec 9 · WIP', 'Requested even-number sizing and removal of unnecessary monospace overrides.', 'Design decisions', '146 additional hard-coded values expected to be resolved']
  ];
  function chart(index) {
    const s = series[index];
    return `<div class="adoption-chart-heading"><div><h3>${s.name}</h3><p>${s.scope}</p></div><strong>${s.change}</strong></div>
      <div class="adoption-plot" role="group" aria-label="${s.name}: token adoption from 0 to 100 percent">
        <div class="adoption-scale" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
        <div class="adoption-bars">${s.points.map((p,i)=>`<button type="button" class="adoption-bar" data-point="${i}" aria-label="${p.label}: ${p.display} token adoption" aria-pressed="${i === s.points.length-1}" style="--value:${p.value}%"><span class="adoption-track"><span class="adoption-fill"><b>${p.display}</b></span></span><span class="adoption-stage">${p.label}</span></button>`).join('')}</div>
      </div><p class="adoption-hint">Select a stage to explore the evidence</p><p class="adoption-detail" role="status" aria-live="polite">${s.points.at(-1).detail}</p>`;
  }
  function render() {
    return `<div class="samsung-adoption">
      <div class="adoption-charts">${series.map((s,i)=>`<div class="adoption-chart" data-series="${i}">${chart(i)}</div>`).join('')}</div>
      <div class="adoption-table-scroll" tabindex="0" role="region" aria-label="Impact evidence table"><table><caption>Measured impact</caption><thead><tr><th scope="col">Metric</th><th scope="col">Value</th><th scope="col">Evidence</th></tr></thead><tbody>
        <tr><th scope="row">Pilot widget token adoption</th><td>0% → 52.0% → 97.8%</td><td>Same two widgets: before PoC, after PoC, and Dec 9</td></tr>
        <tr><th scope="row">App-wide token adoption</th><td>79.5% → 90.2%<br><small>+10.7 percentage points</small></td><td>Oct 29 → Dec 9 · Approximately six weeks. App scope expanded; the latest audit covers 179 CSS files</td></tr>
        <tr><th scope="row">Code changes driven by UX decisions</th><td>1,147</td><td>405 changes on Oct 30 + 742 replacements on Dec 9</td></tr>
      </tbody></table></div>
      <p class="adoption-method">Token adoption = token references ÷ (token references + hard-coded values). Code changes and replacements are distinct from the net reduction in hard-coded values. These measurements describe CSS token use.</p>
      <section class="adoption-timeline"><h3>UX contribution timeline</h3><p class="adoption-timeline-subtitle">July–December 2026</p><div class="adoption-timeline-preview"><div class="adoption-table-scroll" tabindex="0" role="region" aria-label="UX contribution timeline table"><table><caption>From enablement to adoption</caption><thead><tr><th scope="col">Date</th><th scope="col">UX contribution</th><th scope="col">Type</th><th scope="col">Results</th></tr></thead><tbody>${timeline.map((row,i)=>`<tr${i===5 ? ' hidden' : ''}><th scope="row">${row[0]}</th>${row.slice(1).map(cell=>`<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="adoption-timeline-request"><h4>An ongoing practice</h4><p>The work continues. Request the detailed timeline and latest results.</p><button type="button" data-copy-email aria-label="Copy email address to request the detailed timeline">Request details ↗</button></div></div><p class="adoption-method">Historical audits cover different code scopes as the app expanded. The charts keep the same-widget series separate from the app-wide trend across expanding scope. Further updates are in progress.</p></section>
    </div>`;
  }
  function mount() {
    const root = document.querySelector('.samsung-adoption');
    if (!root) return;
    root.addEventListener('click', e => {
      const control = e.target.closest('button[data-point]');
      if (!control || !root.contains(control)) return;
      const panel = control.closest('.adoption-chart');
      panel.querySelectorAll('[data-point]').forEach(b=>b.setAttribute('aria-pressed', String(b===control)));
      panel.querySelector('.adoption-detail').textContent = series[Number(panel.dataset.series)].points[Number(control.dataset.point)].detail;
    });
  }
  return { render, mount };
})();
