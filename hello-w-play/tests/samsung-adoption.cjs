// Independent UI contract: simultaneous cohorts, native stage controls, permanent evidence.
const assert = require('node:assert/strict');
const pw = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8789/';
const title = 'From a two-week pilot to app-wide adoption';
const checks = [];
const check = (name,pass,actual) => checks.push({name,pass:!!pass,actual});
const compact = text => text.replace(/,/g,'').replace(/\s+/g,' ');
async function inspect(page,width,theme) {
  const label=width+' '+theme;
  const root=page.locator('.samsung-adoption');
  const pilot=root.locator('.adoption-chart').filter({has:page.getByRole('heading',{name:'Pilot widgets',exact:true})});
  const app=root.locator('.adoption-chart').filter({has:page.getByRole('heading',{name:'App-wide cleanup',exact:true})});
  check(label+' two visible charts',await pilot.isVisible()&&await app.isVisible());
  check(label+' no scope tabs',await root.locator('button[data-series], [role="tab"]').count()===0);
  const a=await pilot.boundingBox(),b=await app.boundingBox();
  check(label+' responsive layout',width>820?Math.abs(a.y-b.y)<2&&b.x>=a.x+a.width:Math.abs(a.x-b.x)<2&&b.y>=a.y+a.height,{a,b});
  const appInitial=await app.getByRole('status').innerText();
  for(const [name,percent,evidence] of [
    ['Before PoC','0%',['0 token references','119 hard-coded']],
    ['After PoC','52.0%',['64 token references','59 hard-coded']],
    ['Dec 9, 2026','97.8%',['88 token references','2 hard-coded']]
  ]) {
    const button=pilot.getByRole('button').filter({hasText:name}).filter({hasText:percent});
    await button.focus();await page.keyboard.press('Space');
    check(label+' keyboard pilot '+name,await button.getAttribute('aria-pressed')==='true');
    const text=await pilot.getByRole('status').innerText();
    check(label+' pilot evidence '+name,evidence.every(term=>text.includes(term)),text);
    check(label+' pilot selection leaves app unchanged',await app.getByRole('status').innerText()===appInitial);
  }
  const pilotSelected=await pilot.getByRole('status').innerText();
  for(const [name,percent] of [['Oct 29, 2026','79.5%'],['Dec 9, 2026','90.2%']]) {
    const button=app.getByRole('button').filter({hasText:name}).filter({hasText:percent});
    await button.click();
    check(label+' app selection '+name,await button.getAttribute('aria-pressed')==='true');
    const text=await app.getByRole('status').innerText();
    check(label+' app evidence '+name,text.includes(name==='Dec 9, 2026'?'7,710 token references and 842 hard-coded values':percent),text);
    check(label+' app selection leaves pilot unchanged',await pilot.getByRole('status').innerText()===pilotSelected);
  }
  check(label+' rounded bar tops',await root.locator('.adoption-fill').evaluateAll(es=>es.every(e=>{
    const s=getComputedStyle(e);return s.borderTopLeftRadius==='13px'&&s.borderTopRightRadius==='13px';
  })));
  const table=root.getByRole('table').first(),evidence=compact(await table.innerText());
  check(label+' evidence visible without hover',await table.isVisible());
  for(const value of ['0%','52.0%','97.8%','79.5%','90.2%','10.7','179','1147','405','742']) check(label+' evidence '+value,evidence.includes(value),evidence);
  check(label+' main evidence excludes same-day baseline',!evidence.includes('82.4%'));
  check(label+' latest audit scope qualified',/latest[^.]*179|179[^.]*latest/i.test(evidence),evidence);
  const timeline=root.locator('section.adoption-timeline');
  check(label+' permanent timeline',await timeline.isVisible()&&await root.locator('details,summary').count()===0);
  check(label+' six visible timeline rows',await timeline.locator('tbody tr').count()===6&&await timeline.locator('tbody tr').last().isVisible());
  const history=compact(await timeline.innerText());
  check(label+' historical same-day comparison retained',history.includes('82.4%')&&history.includes('90.2%'));
  const wip=await timeline.locator('tbody tr').last().innerText();
  check(label+' WIP not completed',wip.includes('WIP')&&wip.includes('146')&&/expected|planned/i.test(wip)&&!wip.includes('Pending'),wip);
  const all=await root.innerText();
  check(label+' expansion and six-week scope explicit',/expand/i.test(all)&&/approximately six weeks/i.test(all));
  check(label+' no page overflow',await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
(async()=>{
  const browser=await pw[process.env.BROWSER_ENGINE||'chromium'].launch({headless:true});
  const errors=[];
  try {
    for(const width of [1440,320]) {
      const page=await browser.newPage({viewport:{width,height:1000},reducedMotion:'reduce'});
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(base+'#/work/samsung');
      for(const theme of ['light','dark']) {
        await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
        await inspect(page,width,theme);
      }
      await page.evaluate(()=>location.hash='#/about');
      await page.getByRole('heading',{name:'About',exact:true}).waitFor();
      await page.evaluate(()=>location.hash='#/work/samsung');
      await page.getByRole('heading',{name:title,exact:true}).waitFor();
      check(width+' revisit mounts two charts only',await page.locator('.samsung-adoption .adoption-chart').count()===2);
      await page.close();
    }
  } finally {await browser.close();}
  check('no browser exceptions',errors.length===0,errors);
  const failures=checks.filter(c=>!c.pass);
  console.log(JSON.stringify({checks:checks.length,failures},null,2));
  assert.equal(failures.length,0,'Adoption chart contract failures');
})().catch(error=>{console.error(error);process.exitCode=1;});
