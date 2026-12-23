// Independent observable contract, drafted before product edits. The public
// Tokenproof app must do real local validation and preserve human-review limits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const playwright = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PORTFOLIO_URL || 'http://127.0.0.1:8791/';
const engine = process.env.TEST_BROWSER || 'chromium';
const out = process.env.TEST_OUTPUT || path.join(require('node:os').tmpdir(), 'samsung-prototype-' + engine);
const checks=[], errors=[], requests=[];
function check(name, pass, actual) { checks.push({name,pass:Boolean(pass),actual}); if(process.env.TEST_VERBOSE)console.log(pass?'PASS':'FAIL',name); }
async function ready(frame) {
  await frame.waitForFunction(() => /^\d+$/.test(document.querySelector('#score')?.textContent||'') && !document.querySelector('#analyze')?.disabled);
}
async function value(frame, property, selector=".metric-card") {
  return frame.frameLocator('#liveFrame').locator(selector).first().evaluate((el,p)=>getComputedStyle(el)[p],property);
}
async function clickControl(frame, selector) {
  // Center embedded controls in the host viewport before a real pointer click.
  // Native iframe auto-scrolling can place them beneath the fixed portfolio nav.
  await frame.locator('#toast').waitFor({state:'hidden'});
  const point=await frame.locator(selector).evaluate(el=>{
    const host=window.frameElement;
    if(!host)return null;
    parent.scrollBy({top:host.getBoundingClientRect().top+el.getBoundingClientRect().top+el.getBoundingClientRect().height/2-parent.innerHeight/2,behavior:'instant'});
    const bounds=el.getBoundingClientRect(),outer=host.getBoundingClientRect();
    const x=outer.left+bounds.left+bounds.width/2,y=outer.top+bounds.top+bounds.height/2;
    if(parent.document.elementFromPoint(x,y)!==host||!el.contains(document.elementFromPoint(bounds.left+bounds.width/2,bounds.top+bounds.height/2)))throw Error('Control is obscured: '+el.id);
    return {x,y};
  });
  if(point)await frame.page().mouse.click(point.x,point.y);
  else await frame.locator(selector).click();
}
async function exercise(frame,label) {
  await ready(frame);
  const controls=frame.locator('#tokenControls select');
  const options=await controls.evaluateAll(selects=>
    selects.map(s=>Array.from(s.options).filter(o=>!o.disabled||o.value).map(o=>[o.value,o.label])));
  check(label+': one Spacing control combines padding and gap',options.length===6&&
    options.filter(group=>group.some(([key])=>key.startsWith('spacing/'))).length===1&&
    await controls.nth(3).getAttribute('aria-label').then(name=>/^Spacing\b/i.test(name)));
  for(const [index,group] of [[0,'bg'],[1,'fg']]){
    const colors=options[index];
    check(label+': only semantic/'+group+' colors with short labels',
      colors.every(([key,text])=>text.startsWith(group+'/')&&key==='semantic/'+text)&&
      ['primary','secondary',...(group==='bg'?['elevated','dimmed']:['positive'])].every(name=>colors.some(([,text])=>text===group+'/'+name)),colors);
  }
  const radiusScale=[...Array.from({length:24},(_,i)=>'radius/'+(2*i+2)),'radius/full'];
  const spacing=['spacing/2',...Array.from({length:50},(_,i)=>'spacing/'+(4*i+4))];
  for(const [index,scale] of [[2,radiusScale],[3,spacing]]){
    const choices=options[index];
    check(label+': exact ordered scale for token '+index,
      choices.length===scale.length&&choices.every(([key,text],i)=>
        key===scale[i]&&text===(key==='radius/full'?'radius/999 full':key)),choices);
  }
  const sizes=options[4].map(([,text])=>Number(text.replace(/px$/,'')));
  check(label+': numeric Typography sizes from 10 to 48 including 36',
    sizes[0]===10&&sizes.at(-1)===48&&sizes.includes(36)&&sizes.every((size,i)=>Number.isInteger(size)&&(!i||size>sizes[i-1])),sizes);
  check(label+': three named weights',options[5].map(([,text])=>text).join(',')==='Regular (400),Semibold (600),Bold (700)',options[5]);
  const gap=()=>value(frame,'rowGap','.metrics');
  const type=async()=>Promise.all(['fontSize','fontWeight'].map(p=>value(frame,p,'.metric-value:not(.target-value)')));
  const initialType=await type();
  check(label+': independent default spacing',await gap()==='12px'&&await value(frame,'paddingTop')==='20px');
  const baseline=Number(await frame.locator('#score').textContent());
  const initialRadius=await value(frame,'borderRadius'),initialPadding=await value(frame,'paddingTop');
  check(label+': baseline has real rendered dashboard and bounded score',baseline>0&&baseline<=100&&initialRadius==='6px',{baseline,initialRadius,initialPadding});
  await clickControl(frame,'[data-tab="css"]');
  const source=await frame.locator('#editor').inputValue();
  await frame.locator('#token-2').selectOption('radius/24');
  await frame.waitForFunction(()=>!document.querySelector('#tokenEvidence').hidden&&document.querySelector('#tokenEvidence').textContent.includes('radius/24'));
  await ready(frame);
  const changed=Number(await frame.locator('#score').textContent()),radius=await value(frame,'borderRadius');
  check(label+': changing radius updates real preview',radius==='24px'&&radius!==initialRadius,{radius,initialRadius});
  const changedSource=await frame.locator('#editor').inputValue();
  check(label+': source records selected token',changedSource!==source&&changedSource.includes('border-radius: var(--radius-24)'),changedSource.slice(-300));
  check(label+': mismatch lowers score and produces evidence',changed<baseline&&(await frame.locator('#results').innerText()).includes('FAILED'),{baseline,changed});
  await clickControl(frame,'#analyze');await ready(frame);
  check(label+': repeated QA is deterministic',Number(await frame.locator('#score').textContent())===changed);
  await controls.nth(3).selectOption('spacing/8');
  await frame.waitForFunction(()=>document.querySelector('#tokenEvidence').textContent.includes('spacing/8'));await ready(frame);
  check(label+': source records numeric padding',(await frame.locator('#editor').inputValue()).includes('padding: var(--spacing-8)'));
  check(label+': second independent token changes preview and worsens conformance',await value(frame,'paddingTop')==='8px'&&Number(await frame.locator('#score').textContent())<changed,{padding:await value(frame,'paddingTop'),score:await frame.locator('#score').textContent()});
  check(label+': spacing also updates metrics gap',await gap()==='8px');
  async function choose(index,token){
    await controls.nth(index).selectOption(token);
    await ready(frame);
  }
  for(const [index,selector,property,names] of [
    [0,'.metric-card','backgroundColor',['bg/elevated','bg/dimmed']],
    [1,'.scene-nav input:checked + span','color',['fg/positive']]
  ]){
    const seen=new Set([await value(frame,property,selector)]);
    for(const name of names){
      await choose(index,'semantic/'+name);
      const color=await value(frame,property,selector);
      check(label+': '+name+' renders a distinct color',!seen.has(color),color);
      seen.add(color);
    }
  }
  for(const [size,weight,expected] of [[10,'regular','400'],[48,'bold','700'],[36,'semibold','600']]){
    await choose(4,'font/size/'+size);
    await choose(5,'font/weight/'+weight);
    const actual=await type();
    check(label+': preview renders '+size+'px '+weight,actual[0]===size+'px'&&actual[1]===expected,actual);
  }
  await clickControl(frame,'#restore');
  await frame.waitForFunction(()=>document.querySelector('#tokenEvidence').textContent.includes('Baseline restored'));await ready(frame);
  await clickControl(frame,'#analyze');await ready(frame);
  check(label+': restore and re-QA return original rendered values and score',Number(await frame.locator('#score').textContent())===baseline&&await value(frame,'borderRadius')===initialRadius&&await value(frame,'paddingTop')===initialPadding,{score:await frame.locator('#score').textContent(),radius:await value(frame,'borderRadius'),padding:await value(frame,'paddingTop')});
  check(label+': restore resets gap and typography',await gap()==='12px'&&(await type()).join()===initialType.join());
  const results=await frame.locator('#results').innerText(),coverage=await frame.locator('.coverage').innerText();
  check(label+': unresolved human judgments remain REVIEW after restore',results.includes('REVIEW')&&results.includes('human review')&&coverage.includes('full WCAG compliance'),{results:results.slice(0,300),coverage});
}
(async () => {
  fs.mkdirSync(out, {recursive:true});
  const browser = await playwright[engine].launch({headless:true,...(process.env.BROWSER_EXECUTABLE?{executablePath:process.env.BROWSER_EXECUTABLE}:{})});
  try {
    for(const width of [1440,390]) {
      const page=await browser.newPage({viewport:{width,height:900}});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>{if(/\/api\/|__agent|__project|localhost|figma-bridge/.test(r.url()))requests.push(r.url());});
      await page.goto(base+'#/work/samsung');
      const scene=page.locator('[data-samsung-governance]');await scene.waitFor();
      assert.equal(await scene.locator('iframe').count(),1,'Automation-boundary section must embed a working prototype instead of static screenshots');
      await scene.scrollIntoViewIfNeeded();
      const surface=scene.locator('iframe');await surface.scrollIntoViewIfNeeded();
      const info=await scene.evaluate(root=>({text:root.textContent,background:getComputedStyle(root).backgroundColor,overflow:document.documentElement.scrollWidth>innerWidth+1,rect:root.getBoundingClientRect().toJSON(),width:innerWidth,images:[...root.querySelectorAll('img')].map(i=>i.src)}));
      check(width+': black section and automation explanations survive',info.background==='rgb(0, 0, 0)'&&info.text.includes('Defining the automation boundary.')&&info.text.includes('human')&&info.text.includes('baseline'),info);
      check(width+': original deck screenshots replaced without page overflow',!info.images.some(s=>/EN.*0[89]/.test(decodeURI(s)))&&!info.overflow&&Math.abs(info.rect.x)<2&&Math.abs(info.rect.width-width)<2,info);
      const link=scene.locator('a[target="_blank"]');
      check(width+': full-view prototype link is keyboard reachable and matches embedded app',await link.count()===1&&await link.getAttribute('href')===await surface.getAttribute('src')&&await link.isVisible());
      const frame=await (await surface.elementHandle()).contentFrame();
      await exercise(frame,width+' embedded');
      await page.waitForTimeout(150);
      const geometry=await frame.evaluate(()=>({viewport:innerHeight,height:document.documentElement.scrollHeight,width:innerWidth,scrollWidth:document.documentElement.scrollWidth}));
      check(width+': embedded app grows to content without nested page scrolling',geometry.height<=geometry.viewport+2&&geometry.scrollWidth<=geometry.width+1,geometry);
      const heightBefore=await surface.evaluate(f=>f.getBoundingClientRect().height);await page.waitForTimeout(250);
      check(width+': automatic frame height settles',Math.abs(await surface.evaluate(f=>f.getBoundingClientRect().height)-heightBefore)<2,{heightBefore,heightAfter:await surface.evaluate(f=>f.getBoundingClientRect().height)});
      await surface.scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,width+'-embedded.png')});
      const fullURL=await link.evaluate(a=>a.href);
      const full=await browser.newPage({viewport:{width,height:900}});full.on('pageerror',e=>errors.push(e.message));await full.goto(fullURL);await ready(full);
      check(width+': standalone app fits viewport and exposes token controls',await full.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)&&await full.locator('#token-2').isVisible());
      if(width===390)await exercise(full,'390 full view');
      await full.screenshot({path:path.join(out,width+'-full.png')});await full.close();
      // Leaving and revisiting the route must release the old app and mount one fresh instance.
      await page.evaluate(()=>location.hash='#/about');await scene.waitFor({state:'detached'});
      await page.evaluate(()=>location.hash='#/work/samsung');await scene.waitFor();
      check(width+': route reentry creates exactly one prototype',await scene.locator('iframe').count()===1);
      await scene.scrollIntoViewIfNeeded();await surface.scrollIntoViewIfNeeded();
      const replacement=await (await surface.elementHandle()).contentFrame();await ready(replacement);
      check(width+': route reentry resets previous experiment',await replacement.locator('#token-2').inputValue()==='radius/6');
      await page.close();
    }
    check('no uncaught browser errors',errors.length===0,errors);
    check('public app does not call private local services',requests.length===0,requests);
  } finally { await browser.close(); }
  const files=['samsung-governance.js','samsung-governance.css','tokenproof/index.html','tokenproof/public.css','tokenproof/public.js','hello-w-play/tests/samsung-prototype.cjs'];
  const hashes=Object.fromEntries(files.map(file=>[file,crypto.createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../..',file))).digest('hex')]));
  const failures=checks.filter(c=>!c.pass);fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({engine,hashes,checks,failures},null,2));
  console.log(`${checks.length} checks, ${failures.length} failures`,failures.map(c=>c.name));if(failures.length)process.exitCode=1;
})().catch(error => { fs.writeFileSync(path.join(out,'failure.json'),JSON.stringify({checks,errors,error:error.message},null,2)); console.error(error.message); process.exitCode = 1; });
