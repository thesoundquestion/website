import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const base = process.env.TSQ_PREVIEW_URL || 'http://127.0.0.1:8766';
const browser = await chromium.launch({
  ...(process.env.TSQ_CHROMIUM ? {executablePath: process.env.TSQ_CHROMIUM} : {channel:'chrome'}),
  headless:true, args:['--no-sandbox']
});
const url = base + '/labs/four-speaker-test/';
try {
  for (const [name, viewport] of [['desktop',{width:1365,height:900}],['mobile',{width:390,height:844}]]) {
    const context = await browser.newContext({viewport,isMobile:name==='mobile',hasTouch:name==='mobile'});
    const page = await context.newPage();
    const errors = [];
    const tracks = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.ok() && new URL(response.url()).pathname.endsWith('.flac')) tracks.add(new URL(response.url()).pathname);
    });
    await context.route('**/*', route => route.request().url().startsWith(base+'/') ? route.continue() : route.abort());
    await page.addInitScript(() => {
      // Reproduce a high-resolution desktop output device. Decoding through this
      // context would exceed the player's 128 MiB cap even at 96 kHz.
      const NativeAudioContext = window.AudioContext;
      window.AudioContext = class extends NativeAudioContext {
        constructor(options) { super({...options,sampleRate:192000}); window.outputRate = this.sampleRate; }
      };
      window.decodedRates = [];
      const decode = BaseAudioContext.prototype.decodeAudioData;
      BaseAudioContext.prototype.decodeAudioData = function (...args) {
        window.decodedRates.push(this.sampleRate);
        return decode.apply(this,args);
      };
      window.timedStarts = [];
      window.gainChanges = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.timedStarts.push(args);
        return start.apply(this,args);
      };
      const ramp = AudioParam.prototype.linearRampToValueAtTime;
      AudioParam.prototype.linearRampToValueAtTime = function (...args) {
        window.gainChanges.push(args);
        return ramp.apply(this,args);
      };
    });
    assert.equal((await page.goto(url)).status(),200);
    const seek = page.locator('#speaker-seek');
    const play = page.locator('#speaker-play');
    const status = page.locator('#speaker-status');
    const stage = page.locator('#speaker-stage');
    assert.match(await stage.getAttribute('aria-label'),/Speaker A, Identity hidden/);
    assert.equal(await page.locator('#speaker-identities').evaluate(node=>node.open),false);
    assert.ok(await page.getByText('Paradigm Phantom V1',{exact:false}).first().isHidden());
    assert.deepEqual(await page.locator('[data-mode]').evaluateAll(nodes=>nodes.map(node=>node.dataset.mode)),['matched','reference','original']);
    assert.equal(await page.locator('[data-mode="matched"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.getByText('Forward / midrange presence',{exact:true}).isHidden(),true);
    assert.ok(await page.locator('#speaker-reveal-image').isHidden());
    assert.equal(await page.locator('#speaker-reveal-image').getAttribute('src'),null);
    assert.equal(tracks.size,0);
    // Direct Play must work even when the first media download fails.
    assert.equal(await play.isEnabled(),true);
    let failedOnce = false;
    await page.route('**/assets/speaker-comparison/speaker-a.flac*', route => {
      if (!failedOnce) { failedOnce = true; return route.fulfill({status:503,body:'temporary failure'}); }
      return route.continue();
    });
    await play.click();
    await page.getByRole('button',{name:'Recordings ready'}).waitFor({timeout:60000});
    await page.waitForFunction(()=>document.querySelector('#speaker-play').textContent==='Pause');
    assert.equal(failedOnce,true);
    assert.equal(await page.evaluate(()=>window.outputRate),192000);
    assert.deepEqual(await page.evaluate(()=>window.decodedRates),[48000,48000,48000,48000]);
    await play.click();
    await page.evaluate(()=>{window.timedStarts=[];window.gainChanges=[];});
    assert.equal(tracks.size,4);
    await seek.fill('36');
    assert.equal(Number(await seek.inputValue()),36);
    await play.focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(()=>document.querySelector('#speaker-play').textContent==='Pause');
    const initial = await page.evaluate(()=>window.timedStarts);
    assert.equal(initial.length,4);
    assert.ok(initial.every(args=>args[0]===initial[0][0] && args[1]===36 && args[2]===24));
    await page.getByRole('button',{name:'C',exact:true}).click();
    await page.getByRole('button',{name:'2. Narrow-band match (2–4 kHz)',exact:true}).click();
    assert.equal(await page.evaluate(()=>window.timedStarts.length),4);
    assert.ok(Number(await seek.inputValue())>=36);
    const ramps = await page.evaluate(()=>window.gainChanges.slice(-4));
    assert.equal(ramps.filter(([gain])=>gain>0).length,1);
    assert.ok(ramps[2][0]>0);
    assert.match(await status.innerText(),/Speaker C.*Playing/);
    await play.click();
    await seek.fill('50');
    assert.equal(Number(await seek.inputValue()),50);
    await page.getByRole('button',{name:'Restart'}).click();
    assert.equal(Number(await seek.inputValue()),0);
    await page.getByRole('button',{name:'Reveal speaker identities'}).click();
    assert.match(await stage.getAttribute('aria-label'),/Speaker C, PSB Image B5/);
    assert.match(await page.locator('#speaker-reveal-caption').innerText(),/Forward \/ midrange presence/);
    assert.match(await page.locator('#speaker-reveal-image').getAttribute('src'),/reveal-c\.webp$/);
    await page.waitForFunction(()=>document.querySelector('#speaker-reveal-image').complete&&document.querySelector('#speaker-reveal-image').naturalWidth>0);
    await page.getByRole('button',{name:'Hide speaker identities'}).click();
    assert.match(await stage.getAttribute('aria-label'),/Identity hidden/);
    assert.ok(await page.locator('#speaker-reveal-image').isHidden());
    assert.equal(await page.locator('#speaker-reveal-image').getAttribute('src'),null);
    const native = page.locator('#speaker-sequence');
    await page.getByText('Play the original one-minute Episode 4 sequence',{exact:true}).click();
    await native.evaluate(video=>video.play());
    await page.waitForFunction(()=>document.querySelector('#speaker-sequence').currentTime>0);
    assert.equal(await native.evaluate(audio=>audio.duration),60);
    assert.equal(tracks.size,5);
    assert.equal(await play.innerText(),'Play');
    await play.click();
    await page.waitForFunction(()=>document.querySelector('#speaker-sequence').paused);
    await play.click();
    const overflow = await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
    assert.equal(overflow,false);
    assert.deepEqual(errors,[]);
    await page.getByRole('link',{name:/Explore the graphs/}).click();
    assert.equal(await page.locator('#speaker-results').evaluate(node=>node.open),false);
    await page.getByText('Reveal the models, measurements and listening observations',{exact:true}).click();
    assert.equal(await page.locator('[data-trace]').count(),8);
    assert.equal(await page.locator('#speaker-results').evaluate(node=>node.open),true);
    const trace=page.locator('#speaker-results [data-trace]').first();
    const compensated=await trace.getAttribute('d');
    await page.getByRole('button',{name:'Raw measurements',exact:true}).click();
    assert.equal(await trace.getAttribute('d'),await trace.getAttribute('data-raw-d'));
    assert.notEqual(await trace.getAttribute('d'),compensated);
    await page.getByRole('button',{name:'Compensated (experimental)',exact:true}).click();
    assert.equal(await trace.getAttribute('d'),compensated);
    const legends=page.locator('.speaker-graph-legend');
    assert.equal(await legends.count(),2);
    const charts=page.locator('#speaker-results svg:has([data-trace])');
    for(let i=0;i<2;i++) {
      const controls=legends.nth(i);
      const chart=charts.nth(i);
      const b=controls.locator('[data-speaker-trace="Edifier MR3"]');
      await b.focus();
      await page.keyboard.press('Space');
      assert.equal(await b.getAttribute('aria-pressed'),'false');
      assert.equal(await chart.locator('[data-trace="Edifier MR3"]').evaluate(node=>getComputedStyle(node).visibility),'hidden');
      await controls.locator('[data-speaker-trace="Paradigm Titan V3"]').click();
      assert.equal(await chart.locator('.speaker-trace-hidden').count(),2);
      assert.equal(await charts.nth(1-i).locator('.speaker-trace-hidden').count(),0);
      await controls.getByRole('button',{name:'Show all',exact:true}).click();
      assert.equal(await chart.locator('.speaker-trace-hidden').count(),0);
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    assert.deepEqual(errors,[]);
    assert.equal((await page.goto(base+'/decoder/speaker-frequency-response/')).status(),200);
    const lesson=page.locator('#episode-four-measured-response');
    await lesson.locator('[data-speaker-trace="Edifier MR3"]').waitFor();
    assert.equal(await lesson.locator('svg[data-lesson-external-legend] [data-trace]').count(),4);
    assert.equal(await lesson.locator('.dl-trace-controls').count(),0);
    const lessonTrace=lesson.locator('[data-trace="Edifier MR3"]');
    const lessonComp=await lessonTrace.getAttribute('d');
    await lesson.getByRole('button',{name:'Raw measurements',exact:true}).click();
    assert.equal(await lessonTrace.getAttribute('d'),await lessonTrace.getAttribute('data-raw-d'));
    assert.notEqual(await lessonTrace.getAttribute('d'),lessonComp);
    const lessonButton=lesson.locator('[data-speaker-trace="Edifier MR3"]');
    await lessonButton.focus();
    await page.keyboard.press('Space');
    assert.equal(await lessonButton.getAttribute('aria-pressed'),'false');
    assert.equal(await lessonTrace.evaluate(node=>getComputedStyle(node).visibility),'hidden');
    await lesson.getByRole('button',{name:'Show all',exact:true}).click();
    assert.equal(await lessonTrace.evaluate(node=>getComputedStyle(node).visibility),'visible');
    await lesson.getByRole('button',{name:'Compensated (experimental)',exact:true}).click();
    assert.equal(await lessonTrace.getAttribute('d'),lessonComp);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
    assert.deepEqual(errors,[]);
    // Check every introductory card against the verified published timestamp on both viewports.
    const lessonVideos={"sound-basics":[["qDj_hrahKY0",181]],"speaker-frequency-response":[["Upj9HAdvTaw",433]],"bass-extension":[["oTBRGEuTIM4",471]],"speaker-dispersion":[["oTBRGEuTIM4",666]],"lossy-lossless":[["qDj_hrahKY0",570]],"recording-sources":[["VIFmp2jt7Xc",118]],"mixing-soundstage":[["oTBRGEuTIM4",163],["VIFmp2jt7Xc",850]],"mastering-dynamic-range":[["VIFmp2jt7Xc",1173]]};
    for(const [slug,expected] of Object.entries(lessonVideos)){
      assert.equal((await page.goto(base+'/decoder/'+slug+'/')).status(),200);
      const cards=page.locator('.tsq-lesson-video');
      assert.equal(await cards.count(),expected.length);
      for(let i=0;i<expected.length;i++){
        const [id,start]=expected[i];const card=cards.nth(i);
        await card.locator('img').evaluate(img=>img.decode());
        assert.equal(await card.locator('img').evaluate(img=>img.naturalWidth),480);
        assert.equal(await card.locator('img').evaluate(img=>img.naturalHeight),270);
        assert.equal(await card.locator('.tsq-lesson-video-thumb').getAttribute('href'),'https://www.youtube.com/watch?v='+id+'&t='+start+'s');
        assert.equal(await card.getByRole('link',{name:/Watch discussion/}).getAttribute('href'),'https://www.youtube.com/watch?v='+id+'&t='+start+'s');
        assert.equal(await card.getByRole('link',{name:/Full episode/}).getAttribute('href'),'https://www.youtube.com/watch?v='+id);
        assert.ok(await card.isVisible());
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,slug);
      assert.deepEqual(errors,[]);
    }
    await context.close();
    console.log('FOUR_SPEAKER_BROWSER_OK '+name+' 4 synchronized tracks, 3 modes, original 60 s master, keyboard, reveal and plots');
  }
} finally {
  await browser.close();
}
