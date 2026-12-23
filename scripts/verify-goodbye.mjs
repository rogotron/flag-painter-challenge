import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { countryFacts } from '../src/data/countryFacts.js';
import { goodbyeRecordings } from '../src/data/goodbyeRecordings.js';
import { planSpeech } from '../src/audio/speechPlan.js';
import { flags } from '../src/data/flags.js';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'msedge',headless:true});
try {
for (const mobile of [false,true]) {
  const context = await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:1000},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?3:1});
  await context.addInitScript(() => {
    window.played = []; window.spoken = []; window.paused = []; window.audioMode = 'success';
    window.Audio = class extends EventTarget {
      constructor(src) { super(); this.src=src;this.currentTime=0; }
      play() { window.played.push(this.src); if(window.audioMode==='error')return Promise.reject(new Error('offline')); if(window.audioMode==='success')this.timer=setTimeout(()=>this.onended?.(),20); return Promise.resolve(); }
      pause() { clearTimeout(this.timer); window.paused.push(this.src); }
    };
    window.SpeechSynthesisUtterance = class { constructor(text){this.text=text;} };
    Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],cancel(){},speak(u){if(u.volume===0)return;window.spoken.push({text:u.text,lang:u.lang,rate:u.rate});}}});
  });
  const page = await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173/');
  const click = locator => mobile?locator.tap():locator.click();
  for (const flag of flags) {
    const fact=countryFacts[flag.id];assert.ok(fact?.goodbye,flag.id);
    await click(page.locator('.country-card').filter({has:page.getByText(flag.name,{exact:true})}));
    const rows=page.locator('.country-fact-list > div');
    const hello=rows.filter({has:page.locator('dt').filter({hasText:`Hello in ${fact.language}`})});
    const bye=rows.filter({has:page.locator('dt').filter({hasText:`Goodbye in ${fact.language}`})});
    assert.equal(await hello.locator('dd span').innerText(),fact.hello);
    assert.equal(await bye.locator('dd span').innerText(),fact.goodbye);
    assert.equal(await bye.evaluate(el=>el.previousElementSibling.querySelector('dt').textContent.trim()),`Hello in ${fact.language}`);
    const style=async row=>row.evaluate(el=>['dt','dd','button'].map(s=>{let c=getComputedStyle(el.querySelector(s));return [c.fontFamily,c.fontSize,c.fontWeight,c.lineHeight,c.margin,c.width,c.height,c.gap]}));
    // Text wrapping may alter element height; compare the shared typography and button dimensions.
    const hs=await style(hello),bs=await style(bye);
    for(let i=0;i<3;i++) assert.deepEqual(hs[i].slice(0,5),bs[i].slice(0,5));
    assert.deepEqual(hs[2],bs[2]);
    await page.evaluate(()=>{window.played=[];window.spoken=[]});
    await click(bye.locator('button'));
    const clips=goodbyeRecordings[flag.id]?.clips;
    if(clips) {
      await page.waitForFunction(n=>window.played.length===n,clips.length);
      assert.deepEqual(await page.evaluate(()=>window.played),clips.map(c=>c.src));
      assert.equal(await bye.locator('.recording-credit a').count(),clips.length);
    } else {
      assert.deepEqual(await page.evaluate(()=>window.spoken),planSpeech(flag.id,'goodbye',[]).map(({text,lang})=>({text,lang,rate:0.78})));
      assert.equal(await bye.locator('.recording-credit').count(),0);
    }
    await click(page.getByRole('button',{name:'Back to country select'}));
  }
  // Real event paths: switching/replaying cancels an active clip; a failed clip falls back.
  await click(page.locator('.country-card').filter({has:page.getByText('Canada',{exact:true})}));
  const hello=page.locator('.country-fact-list > div').filter({hasText:'Hello in'}).locator('button');
  const bye=page.locator('.country-fact-list > div').filter({hasText:'Goodbye in'}).locator('button');
  await page.evaluate(()=>{window.audioMode='hold';window.played=[];window.paused=[]});
  await click(hello);await click(bye);await click(bye);
  assert.equal(await page.evaluate(()=>window.paused.length),2);
  await click(page.getByRole('button',{name:'Back to country select'}));
  assert.equal(await page.evaluate(()=>window.paused.length),3);
  await click(page.locator('.country-card').filter({has:page.getByText('France',{exact:true})}));
  await page.evaluate(()=>{window.audioMode='error';window.spoken=[]});
  await click(page.getByRole('button',{name:'Hear Au revoir',exact:true}));
  await page.waitForFunction(()=>window.spoken.length===1);
  assert.deepEqual(await page.evaluate(()=>window.spoken),[{text:'Au revoir',lang:'fr-FR',rate:0.78}]);
  await click(page.getByRole('button',{name:'Hear Bonjour',exact:true}));
  await page.waitForFunction(()=>window.spoken.length===2);
  assert.equal((await page.evaluate(()=>window.spoken))[1].text,'Bonjour');
  assert.deepEqual(errors,[]);
  console.log(`${mobile?'Mobile touch 390px':'Desktop 1440px'}: ${flags.length} countries, row styles/order, audio routing, bilingual sequence, cancellation, repeat and failure fallback PASS`);
  await context.close();
}
const unsupported = await browser.newContext();
await unsupported.addInitScript(() => {
  delete window.SpeechSynthesisUtterance;
});
const unsupportedPage = await unsupported.newPage();
await unsupportedPage.goto(process.env.APP_URL || 'http://127.0.0.1:5173/');
await unsupportedPage.locator('.country-card').filter({
  has: unsupportedPage.getByText('Bangladesh', { exact: true })
}).click();
await unsupportedPage.getByRole('button', { name: 'Hear Bhalo thakben' }).click();
assert.equal(
  await unsupportedPage.locator('.speech-status[role="status"]').innerText(),
  'Browser voice pronunciation is not supported in this browser.'
);
console.log('Missing browser speech support: clear status message PASS');
await unsupported.close();
} finally {
await browser.close();
}
