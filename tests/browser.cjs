// Run after node build.mjs. Requires Playwright and installed Google Chrome.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  const url=pathToFileURL(path.resolve('outputs/DeepSignal-2.0.html')).href;
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:850},offline:true});
    page.setDefaultTimeout(7500);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>{if(!r.url().startsWith('file:'))errors.push('external request '+r.url())});
    const click=s=>page.locator(s).click();
    const show=async s=>page.locator(s).waitFor({state:'visible'});
    const snap=async name=>{
      if(!process.env.GAME_SHOTS)return;
      fs.mkdirSync('work/screens',{recursive:true});
      await page.waitForTimeout(250);
      await page.screenshot({path:'work/screens/'+name+'.png',fullPage:true});
    };
    const finish=async (num,answer)=>{
      await click([4,6,7,8].includes(num)?'#lab-next':'#check');
      await page.locator('.answer').nth((answer+1)%3).click();
      assert.equal(await page.locator('#next').count(),0);
      await page.locator('.answer').nth(answer).click();
      await click('#next');
      console.log('passed',num);
    };
    await page.goto(url+'#04');
    await show('#ds-run');
    await snap('04');
    await click('#ds-run');await click('#ds-run');
    await click('#ds-again');
    await click('#ds-chain button:first-child');await click('#ds-out');
    await click('#manual');await show('#popTitle');await click('#close');
    await click('[data-depth="16"]');await click('#ds-act button:first-child');
    await click('#ds-run');await show('[data-use="0"]');
    await click('#lab-reset');assert.equal(await page.locator('[data-use]').count(),0);
    await page.goto(url.split('#')[0]+'?test=1');
    await click('#check');await show('#feedback');
    for(const [id,v] of [['wx','.50'],['bias','.1']])
      await page.locator('#'+id).evaluate((s,v)=>{s.value=v;s.dispatchEvent(new Event('input'))},v);
    await finish(1,1);
    await click('#single');await click('#reset');await click('#run');await finish(2,0);
    assert.ok(await page.locator('#arch button:last-child').isDisabled());
    await click('#run');await click('#expand');await click('#run');await finish(3,2);
    const train=async n=>{await click('#ds-run');await show('[data-use="'+n+'"]')};
    await train(0);await click('[data-use="0"]');assert.ok(await page.locator('#lab-next').isHidden());
    await click('[data-depth="8"]');await train(1);
    await click('[data-use="1"]');assert.ok((await page.textContent('#ds-coach')).includes('舱位'));
    await snap('04-compare');
    await click('[data-use="0"]');await click('#ds-skip button:last-child');await train(2);
    const results=await page.locator('.ds-grid:not(.ds-cols)').allTextContents();
    console.log(results);
    assert.ok(results[0].includes('73%100%')&&results[1].includes('60%80%')&&results[2].includes('100%100%'));
    assert.ok(await page.locator('#ds-map').evaluate(el=>el.clientHeight<470));
    await snap('04-residual');await click('[data-use="2"]');await finish(4,2);
    await click('#run');await click('#sample');await click('#sample');await click('#run');await finish(5,0);
    for(let i=0;i<3;i++)await click('[data-fix="'+i+'"]');
    await snap('06');await finish(6,0);
    for(const act of ['vertical','scan','pool','max','classify','pipe','cable'])await click('[data-vision="'+act+'"]');
    await snap('07');await finish(7,1);
    for(const act of ['dir2','dir0','next','write','hold','write','next','code2','code0','end'])await click('[data-ll="'+act+'"]');
    await snap('08');await finish(8,0);
    assert.equal(await page.textContent('#popTitle'),'八关全部通过！');
    await click('#again');assert.equal(await page.textContent('#count'),'0 / 8');
    for(const width of [390,320,1024,1440]){
      await page.setViewportSize({width,height:844});
      for(let i=0;i<8;i++){
        await click('[data-k="'+i+'"]');
        await page.waitForTimeout(90);
        let overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if(overflow>1)errors.push('horizontal overflow '+width+'px chapter '+(i+1)+' by '+overflow);
        if(width===390&&[3,5,6,7].includes(i))await snap('mobile-'+(i+1));
      }
    }
    assert.deepEqual(errors,[]);
    console.log('Chrome',browser.version(),'/ 8 stages, replay and 32 viewport checks OK');
  }catch(e){console.error(errors,e.message);process.exitCode=1}
  finally{await browser.close()}
})();
