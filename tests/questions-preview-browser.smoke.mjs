import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const catalogue=JSON.parse(readFileSync(new URL('../staging/questions/content.json',import.meta.url),'utf8'));
const total=catalogue.articles.length;
const url = process.env.TSQ_QUESTIONS_PREVIEW_URL || 'http://127.0.0.1:8767';
const browser = await chromium.launch({channel:'chrome',headless:true});
try{
  for(const width of [320,390,768,1365]){
    const page=await browser.newPage({viewport:{width,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(url+'/questions/');
    await page.locator('[data-controls]').waitFor({state:'visible'});
    assert.equal(await page.locator('[data-question]:visible').count(),total);
    await page.locator('#q-search').fill('do i need a stereo amplifier if i already have a receiver');
    assert.equal(await page.locator('[data-question]:visible').count(),1);
    await page.locator('#q-topic').selectOption('Speakers & Room');
    assert.equal(await page.locator('[data-question]:visible').count(),0);
    assert.ok(await page.locator('[data-empty]').isVisible());
    await page.locator('[data-reset]').click();
    assert.equal(await page.locator('[data-question]:visible').count(),total);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'q-search');
    await page.locator('#q-search').fill('does adding a subwoofer take work away from my speakers');
    assert.equal(await page.locator('[data-question]:visible').count(),1);
    await page.locator('[data-question]:visible h2 a').click();
    await page.locator('h1').waitFor();
    assert.match(await page.locator('h1').innerText(),/subwoofer/i);
    await page.locator('.q-evidence summary').click();
    assert.ok(await page.locator('#source-1').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
    await page.locator('.page-endnav-primary').click();
    assert.match(page.url(),/\/questions\/$/);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'index overflow '+width);
    assert.deepEqual(errors,[]);
    await page.close();
  }
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:390,height:900}});
  const page=await context.newPage();
  await page.goto(url+'/questions/');
  assert.equal(await page.locator('[data-question]:visible').count(),total);
  assert.equal(await page.locator('[data-controls]').isVisible(),false);
  await page.locator('[data-question] h2 a').first().click();
  assert.ok(await page.locator('.q-answer').isVisible());
  await context.close();
  console.log('PASS: four viewport widths, search, combined filter, reset, article, evidence, return and no-JS fallback');
}finally{await browser.close();}
