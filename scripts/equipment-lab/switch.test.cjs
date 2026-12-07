// Run with Playwright installed and the staged site served on loopback.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--mute-audio']});
  try {
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:8796/labs/equipment/');
    await page.waitForSelector('#question:not(:empty)');
    const error = await page.evaluate(async () => {
      const c = new OfflineAudioContext(1,44100,44100);
      const buf = c.createBuffer(1,44100,44100), x = buf.getChannelData(0);
      for(let i=0;i<x.length;i++) x[i]=.25*Math.sin(i*.1);
      for(const start of [0,11025]){
        const source=c.createBufferSource(),gain=c.createGain();
        source.buffer=buf;
        gain.gain.value=start?0:1;
        source.connect(gain).connect(c.destination);
        source.start(start/44100,start/44100);
        if(!start) gain.gain.setValueAtTime(1,0);
        ramp({gain,target:start?0:1},start?1:0,.25);
      }
      const y=(await c.startRendering()).getChannelData(0);
      return y.reduce((m,v,i)=>Math.max(m,Math.abs(v-x[i])),0);
    });
    console.log('Maximum same-signal switch error',error);
    assert(error<1e-6);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
