'use strict';

const $ = s => document.getElementById(s);
let pages = [],
  index = 0,
  selected = '',
  bits = [0, 0, 0],
  position = 0,
  relative = false,
  ctx = null,
  nodes = [],
  playing = false,
  loading = false,
  epoch = 0;
const page = () => pages[index];
const labels = {
  "profiles": "Hear amp vs. receiver",
  "thd": "Hear different distortion levels",
  "snr": "Hear SNR differences",
  "tone": "Hear DAC filter differences",
  "nos": "Hear oversampling vs. NOS",
  "crossover": "Hear crossover distortion",
  "load": "Hear amps under different speaker loads",
  "bass": "Hear damping factor differences",
  "overload": "Hear power limits on musical peaks",
  "stereo": "Hear changes to the stereo image",
  "start": "Hear a small volume difference",
  "mask": "Same gear change, different music",
  "stack": "Hear small gear changes together",
  "transparency": "Is your system revealing enough? (guide)",
  "room": "Gear changes vs. listening position",
  "context": "Hear headphone amp matching"
};
const cats = {
  'profiles': 'AMPLIFIER COMPARISON',
  'thd': 'DISTORTION',
  'snr': 'BACKGROUND NOISE',
  'tone': 'DAC FILTERS',
  'nos': 'DAC DESIGN',
  'crossover': 'LOW VOLUME',
  'load': 'AMP AND SPEAKER MATCHING',
  'bass': 'BASS CONTROL',
  'overload': 'POWER AND DYNAMICS',
  'stereo': 'STEREO SOUND',
  'start': 'VOLUME MATCHING',
  'mask': 'THE MUSIC ITSELF',
  'stack': 'SMALL CHANGES TOGETHER',
  'room': 'SPEAKERS AND ROOM',
  'context': 'YOUR LISTENING SETUP',
  'transparency': 'TRY IT ON YOUR OWN GEAR'
};
const figs = {
  'tone': '03_filter_responses',
  'context': '07_headphone_impedance'
};
function button(label, active, onClick) {
  let b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.setAttribute('aria-pressed', String(active));
  b.onclick = onClick;
  return b;
}
function row(title, choices) {
  let d = document.createElement('div');
  if (title) {
    let h = document.createElement('h3');
    h.textContent = title;
    d.append(h);
  }
  let r = document.createElement('div');
  r.className = 'options';
  r.append(...choices);
  d.append(r);
  return d;
}
const loadNames = {
  '8': '8 Ω (fixed)',
  '4': '4 Ω (fixed)',
  moderate: 'Speaker-like · dips to 5.2 Ω',
  demanding: 'Speaker-like · dips to 3.1 Ω',
  severe: 'Speaker-like · dips to 2.2 Ω'
};
const driveNames = {
  quiet: 'Quiet',
  normal: 'Everyday',
  near: 'Loud',
  high: 'Very loud',
  very_high: 'Maximum test drive'
};
// Display labels only: keep original option keys and audio routes unchanged.
const optionNames = {
  profiles: {
    'A · 0.001% THD / 95 dB SNR': 'Amp A · 0.001% THD / 95 dB SNR',
    'B · 0.1% THD / 83 dB SNR': 'Amp B · 0.1% THD / 83 dB SNR'
  },
  thd: {
    'Linear reference': 'No added distortion (reference)'
  },
  tone: {
    'Reference': 'DAC A · Reference filter',
    'Slow DAC model': 'DAC B · Slow filter',
    '14 kHz low-pass': 'Larger treble change (14 kHz)',
    '8 kHz low-pass': 'Much larger treble change (8 kHz)'
  },
  nos: {
    'Reference reconstruction': 'Oversampling reference',
    'Ideal NOS-style treble drop': 'Non-oversampling (NOS) example'
  },
  crossover: {
    'Reference': 'No added distortion',
    '0.01% calibration': 'Small distortion (0.01% THD)',
    '0.1% calibration': 'More distortion (0.1% THD)'
  },
  bass: {
    '0.05 Ω (DF 160 at 8 Ω)': 'Amp A · Higher damping factor (160)',
    '1 Ω (DF 8 at 8 Ω)': 'Amp B · Lower damping factor (8)'
  },
  stereo: {
    'One channel 0.6 dB lower': 'Right side a little quieter (0.6 dB)',
    'Strong channel leakage': 'Left and right mixed together a little'
  },
  start: {
    'Original': 'Original volume'
  }
};
const optionLabel = (k, p = page()) => optionNames[p.id]?.[k] || k;
const effectNames = {
  'DAC filter': 'Different DAC filter',
  'Amplifier distortion': 'Amp distortion',
  'Output noise': 'Added background noise'
};
const effectLabel = n => effectNames[n] || n;
const positionNames = ['Starting spot (0 inches)', '2 inches over', '4 inches over'];
const pilotDriveLabel = d => page().id === 'load' ? {
  quiet: 'Quiet',
  normal: 'Everyday',
  near: 'Intermediate',
  high: 'Loud',
  very_high: 'Very loud'
}[d] : driveNames[d];
const ampLabel = (a, p = page()) => p.controls.kind === 'power' ? a === 'A' ? '50 W amp (A)' : '150 W amp (B)' : {
  A: 'Compact amp (A)',
  C: 'Integrated amp (C)',
  B: 'Dedicated power amp (B)'
}[a];
function displayName() {
  if (page().mode === 'headphone') {
    const [z, h, r] = selected.split(':');
    return z + ' Ω headphones · ' + page().controls.types.find(x => x[0] === h)[1] + ' · ' + page().controls.outputs.find(x => x[0] === r)[1];
  }
  if (page().mode === 'musiccontext') {
    const [k, v] = selected.split(':');
    return page().controls.passages.find(x => x[0] === k)[1] + ' · ' + page().controls.versions.find(x => x[0] === v)[1];
  }
  if (page().mode === 'capability') {
    let [l, d, a] = selected.split(':');
    return ampLabel(a) + ' · ' + loadNames[l] + ' · ' + pilotDriveLabel(d);
  }
  if (page().mode === 'room') return positionNames[position] + ' · ' + (bits.some(Boolean) ? page().controls.effects.filter((_, i) => bits[i]).map(effectLabel).join(' + ') : 'electronics unchanged');
  return page().mode === 'stack' ? bits.some(Boolean) ? page().controls.effects.filter((_, i) => bits[i]).map(effectLabel).join(' + ') : 'Original' : optionLabel(selected);
}

// Show modeled signal results alongside the selection. Raw measurements remain
// in the technical section. Never use these numbers as a listener score.
const num = (n, decimals = 2) => Number(n).toLocaleString('en-CA', {maximumFractionDigits: decimals});
const db = n => (Math.abs(n) < .005 ? '0' : (n > 0 ? '+' : '−') + num(Math.abs(n), 2)) + ' dB';
// Same illustrative free-field stereo estimate as the Lab's existing real-world notes.
// 88 dB SPL at 1 W / 1 m, 3 m listening distance, +3 dB for two speakers.
const roughSPL = watts => num(88 + 10 * Math.log10(watts) - 20 * Math.log10(3) + 3, 1) + ' dB SPL';
const pct = n => n === 0 ? '0%' : n * 100 < .01 ? '< 0.01%' : num(n * 100, 2) + '%';
function resultPair(name, value, explanation) {
  const item = document.createElement('div'), term = document.createElement('dt'), val = document.createElement('dd'), note = document.createElement('small');
  term.textContent = name; val.textContent = value; note.textContent = explanation;
  item.append(term, val, note); $('resultNumbers').append(item);
}
function resultBar(name, value, maximum, unit, limited = false) {
  const item = document.createElement('div'), label = document.createElement('div'), text = document.createElement('span'), number = document.createElement('strong'), track = document.createElement('div'), fill = document.createElement('div');
  item.className = 'result-bar'; label.className = 'result-bar-label'; text.textContent = name; number.textContent = num(value) + ' ' + unit;
  label.append(text, number); track.className = 'result-track'; track.setAttribute('aria-hidden', 'true');
  fill.className = 'result-fill' + (limited ? ' limited' : ''); fill.style.width = (maximum > 0 ? Math.min(100, Math.max(0, 100 * value / maximum)) : 0) + '%';
  track.append(fill); item.append(label, track); $('resultBars').append(item);
}
function playerResults(p, a) {
  const box = $('playerResults'), summary = $('resultSummary'), note = $('resultNote');
  box.hidden = !a?.detail || !['load', 'overload', 'context'].includes(p.id);
  $('resultBars').replaceChildren(); $('resultNumbers').replaceChildren();
  summary.textContent = ''; note.textContent = '';
  if (box.hidden) return;
  const m = JSON.parse(a.detail);
  let limited = false;
  if (p.id === 'overload') {
    limited = m.limited_samples > 0;
    summary.textContent = limited ? 'The amp runs out of power on musical peaks.' : 'The amp can reproduce the peaks at this setting.';
    const scale = Math.max(m.peak_sine_equiv_w, m.burst_w);
    resultBar('Power needed for the loudest peak', m.peak_sine_equiv_w, scale, 'W');
    resultBar('Short-burst power available from the amp', m.burst_w, scale, 'W', limited);
    resultPair('Average power requested', num(m.requested_mean_w) + ' W/ch', 'Rough listening level: ' + roughSPL(m.requested_mean_w) + ' before any limiting.');
    resultPair('Average power delivered', num(m.delivered_mean_w) + ' W/ch', 'Rough listening level: ' + roughSPL(m.delivered_mean_w) + ' after any limiting.');
    resultPair('Level lost at the loudest peak', num(Math.max(0, -m.peak_loss_db)) + ' dB', 'How much quieter the biggest electrical peak becomes.');
    resultPair('Signal affected by clipping', pct(m.limited_fraction), 'Share of internal audio samples limited, across both channels.');
    resultPair('Peak-to-average level', num(m.crest_db) + ' dB', 'How far the loudest peak rises above the average signal.');
    note.textContent = 'Rough SPL assumes two 88 dB-sensitive speakers (1 W at 1 metre), about 10 feet away, with no room reflections and +3 dB for the pair. Your speakers and room will change the result. These are average, unweighted estimates, not measured sound levels or safe-listening recommendations. The electrical model uses 8 Ω; your own stereo’s volume is independent. Peak power is expressed as an equivalent sine-wave rating so it can be compared with the amp’s short-burst rating. Equal loudness changes playback gain, not these results.';
  } else if (p.id === 'load') {
    limited = m.limited_scored > 0;
    summary.textContent = limited ? 'The amp cannot deliver the entire requested signal into this speaker load.' : 'The amp stays within its modeled limits at this setting.';
    const scale = Math.max(m.requested_peak_v, m.peak_terminal_v);
    resultBar('Peak voltage the music asks for', m.requested_peak_v, scale, 'V');
    resultBar('Peak voltage delivered to the speaker', m.peak_terminal_v, scale, 'V', limited);
    resultPair('Average power delivered', m.mean_power_w.map(v => num(v)).join(' / ') + ' W', 'Left / right channel power into this load.');
    resultPair('Peak current delivered', num(m.peak_current_a) + ' A', 'The highest current the model supplies.');
    resultPair('Signal affected by limiting', pct(m.limited_fraction), 'Share of internal channel samples that hit a limit.');
    resultPair('What limits the output?', !limited ? 'Neither limit reached' : [m.voltage_limited_scored ? 'Voltage / power capability' : '', m.current_limited_scored ? 'Current' : ''].filter(Boolean).join(' and '), 'The fitted electrical boundary, not a real amp protection rating.');
    note.textContent = 'These results describe the selected speaker load and simulated volume. They are not measurements of the amplifier or speaker in your room. The small voltage drop even without limiting comes from the modeled output resistance.';
  } else {
    const bass = Math.abs(m.relative_100hz_db) >= .005;
    const levelLoss = Math.abs(m.at_1khz_db) >= .005;
    summary.textContent = bass ? 'The headphone output changes both signal level and bass balance.' : levelLoss ? 'The headphone output reduces signal level without a bass-to-midrange change at the displayed precision.' : 'There is no level or bass-balance change at these two frequencies at the displayed precision.';
    resultPair('Bass signal level (100 Hz)', db(m.at_100hz_db), 'Compared with an ideal 0 Ω headphone output.');
    resultPair('Midrange signal level (1 kHz)', db(m.at_1khz_db), 'Compared with an ideal 0 Ω headphone output.');
    resultPair('Bass relative to midrange', db(m.relative_100hz_db), 'Positive means more bass relative to the middle, not extra absolute output.');
    note.textContent = 'These are electrical signal changes, not measured headphone sound or a clipping test. Equal loudness compensates for overall level differences; the numbers still describe the selected electrical model.';
  }
  summary.dataset.limited = String(limited);
}

function update() {
  const p = page();
  $('selected').textContent = displayName();
  $('matched').setAttribute('aria-pressed', String(!relative));
  $('relative').setAttribute('aria-pressed', String(relative));
  $('gainHelp').textContent = p.id === 'overload' ? 'The watts tell you what we’re asking of the model. We take that volume increase back out for playback. Keep level differences lets you hear the level change caused by the model itself.' : p.mode === 'musiccontext' ? 'Start at equal loudness. Keep level differences lets you hear any volume change caused by the equipment example, not the original loudness difference between songs.' : p.mode === 'capability' ? 'These settings simulate turning up the amp, not your own stereo. Playback levels are kept comparable. Keep level differences restores volume changes caused by the example, not the simulated volume setting itself.' : 'Start at equal loudness. Keep level differences lets you hear any volume difference that was part of the example.';
  let a = p.options[selected];
  let metric = '';
  $('outcome').textContent = '';
  if (p.mode === 'capability') {
    let m = JSON.parse(a.detail);
    $('outcome').textContent = m.limited_scored ? 'The model encountered a voltage or current limit.' : 'The model stayed within both limits.';
    metric = 'Requested peak: ' + m.requested_peak_v.toFixed(2) + ' V\nDelivered peak: ' + m.peak_terminal_v.toFixed(2) + ' V\nPeak current: ' + m.peak_current_a.toFixed(2) + ' A\nMean real power L/R: ' + m.mean_power_w.map(x => x.toFixed(1)).join(' / ') + ' W\nLimited internal channel samples: ' + (100 * m.limited_fraction).toFixed(3) + '%\nCurrent-limited samples: ' + m.current_limited_scored + '\nVoltage/capability-limited samples: ' + m.voltage_limited_scored;
  }
  if (p.id === 'overload') {
    let m = JSON.parse(a.detail);
    $('outcome').textContent = m.limited_samples ? 'Some requested peaks exceed this modeled voltage ceiling.' : 'All requested peaks fit within this modeled voltage ceiling.';
    metric = 'Requested mean power: ' + m.requested_mean_w.toFixed(2) + ' W/channel\nDelivered mean power: ' + m.delivered_mean_w.toFixed(2) + ' W/channel\nCrest factor: ' + m.crest_db.toFixed(2) + ' dB\nRequired peak (sine-equivalent): ' + m.peak_sine_equiv_w.toFixed(2) + ' W\nPeak loss: ' + m.peak_loss_db.toFixed(3) + ' dB\nLimited internal channel samples: ' + (100 * m.limited_fraction).toFixed(4) + '%';
  }
  if (p.mode === 'headphone') {
    let m = JSON.parse(a.detail);
    metric = 'Voltage change at 100 Hz: ' + m.at_100hz_db.toFixed(3) + ' dB\nVoltage change at 1 kHz: ' + m.at_1khz_db.toFixed(3) + ' dB\n100 Hz relative to 1 kHz: ' + m.relative_100hz_db.toFixed(3) + ' dB';
  }
  $('metrics').textContent = metric;
  playerResults(p, a);
}
function drawOptions() {
  const p = page(),
    el = $('options');
  el.replaceChildren();
  if (p.mode === 'discussion') {
    playerResults(p, null);
    for (const id of ['metrics', 'outcome', 'selected']) $(id).textContent = '';
    return;
  }
  if (p.mode === 'headphone') {
    const [z, h, r] = selected.split(':');
    const shapeNote = document.createElement('p');
    shapeNote.className = 'muted';
    shapeNote.textContent = 'Varies: like the Sennheiser HD 600, which rises from around 300 to 500 Ω near 100 Hz. Nearly constant: like the HiFiMAN Sundara or Audeze LCD2 Classic. Look up an impedance-versus-frequency graph for your exact headphones; the ohm rating alone cannot tell you. These are examples of the two behaviours, not simulations of those products.';
    const note = document.createElement('p');
    note.className = 'muted';
    note.textContent = 'At the same electrical power (1 mW), ' + z + ' Ω needs ' + Math.sqrt(Number(z) * .001).toFixed(3) + ' V and ' + (1000 * Math.sqrt(.001 / Number(z))).toFixed(2) + ' mA. Sensitivity determines actual loudness. This is not a playback level setting.';
    el.append(row('Headphone impedance (the rating on the box)', p.controls.impedances.map(([key, label]) => button(label, z === key, () => select(key + ':' + h + ':' + r)))), note, row('How the headphone impedance behaves', p.controls.types.map(([key, label]) => button(label, h === key, () => select(z + ':' + key + ':' + r)))), shapeNote, row('Headphone jack or amp output impedance', p.controls.outputs.map(([key, label]) => button(label, r === key, () => select(z + ':' + h + ':' + key)))));
    update();
    return;
  }
  if (p.id === 'overload') {
    const [k, v] = selected.split(':');
    const [w, a] = v.split('_');
    el.append(row('1. Choose the music', p.controls.passages.map(([kk, label]) => button(label, k === kk, () => {
      if (k === kk) return;
      const resume = playing || loading;
      stop();
      select(kk + ':' + v);
      if (resume) play();
    }))), row('2. Listening volume (average watts per channel, 8 Ω)', p.controls.powers.map(ww => button(ww + ' W', w === ww, () => select(k + ':' + ww + '_' + a)))), row('3. Choose an amp (short-burst power, 8 Ω)', p.controls.amps.map(([aa, label]) => button(label, a === aa, () => select(k + ':' + w + '_' + aa)))));
  } else if (p.mode === 'musiccontext') {
    const [k, v] = selected.split(':');
    el.append(row('1. Choose a musical passage', p.controls.passages.map(([key, label]) => button(label, k === key, () => {
      if (key === k) return;
      const resume = playing || loading;
      stop();
      select(key + ':' + v);
      if (resume) play();
    }))), row('2. Compare the same passage', p.controls.versions.map(([key, label]) => button(label, v === key, () => select(k + ':' + key)))));
  } else if (p.mode === 'room') {
    el.append(row('Where you are listening from', p.controls.positions.map((cm, i) => button(positionNames[i], position === i, () => {
      position = i;
      select(position + ':' + bits.join(''));
    }))), row('Changes to the gear', p.controls.effects.map((n, i) => button(effectLabel(n), !!bits[i], () => {
      bits[i] = 1 - bits[i];
      select(position + ':' + bits.join(''));
    }))));
  } else if (p.mode === 'stack') {
    el.append(row('Changes to the gear', p.controls.effects.map((n, i) => button(effectLabel(n), !!bits[i], () => {
      bits[i] = 1 - bits[i];
      select(bits.join(''));
    }))));
  } else if (p.mode === 'capability') {
    const [l, d, a] = selected.split(':');
    const keys = Object.keys(p.options);
    const available = (ll, dd) => keys.includes(ll + ':' + dd + ':A') && keys.includes(ll + ':' + dd + ':B');
    let loads = Object.keys(loadNames).filter(ll => Object.keys(driveNames).some(dd => available(ll, dd)));
    const loadNote = document.createElement('p');
    loadNote.className = 'muted';
    loadNote.textContent = p.controls.kind === 'current' ? 'Fixed means the same impedance at every frequency. The speaker-like examples change with frequency; the number shown is the lowest impedance, not a nominal rating.' : 'These examples use a fixed 8 or 4 ohm load to compare the amps fairly.';
    const levelNote = document.createElement('p');
    levelNote.className = 'muted';
    levelNote.textContent = 'Think of turning up the volume on the same stereo. You do not need to turn up your own speakers. Available settings depend on the speaker selected.';
    el.append(row('Speaker impedance', loads.map(ll => button(loadNames[ll], ll === l, () => select(ll + ':' + (available(ll, d) ? d : 'normal') + ':' + a)))), loadNote, row('Listening volume (simulated)', Object.keys(driveNames).filter(dd => available(l, dd)).map(dd => button(pilotDriveLabel(dd), dd === d, () => select(l + ':' + dd + ':' + a)))), levelNote, row('Which amp are you using?', (p.id === 'load' ? ['A', 'C', 'B'] : ['A', 'B']).map(aa => button(ampLabel(aa), aa === a, () => select(l + ':' + d + ':' + aa)))));
  } else {
    let teaching = p.teaching || [],
      normal = Object.keys(p.options).filter(k => !teaching.includes(k));
    el.append(row(teaching.length ? 'Compare the gear examples' : '', normal.map(k => button(optionLabel(k), selected === k, () => select(k)))));
    if (teaching.length) {
      let t = document.createElement('p');
      t.className = 'muted';
      t.textContent = 'These examples make the mechanism easier to explore. They are not a test of how good your hearing is.';
      let d = row('Teaching examples', teaching.map(k => button(optionLabel(k), selected === k, () => select(k))));
      d.className = 'teaching';
      d.insertBefore(t, d.children[1]);
      el.append(d);
    }
  }
  update();
}
function reset() {
  const restart = page().mode === 'musiccontext' && (playing || loading) && selected.split(':')[0] !== page().base.split(':')[0];
  if (restart) stop();
  bits = [0, 0, 0];
  position = 0;
  select(page().base);
  if (restart) play();
}
function realWorld(p) {
  $('realWorld').hidden = !p.real_world;
  $('realWorldList').replaceChildren();
  $('realWorldSources').replaceChildren();
  if (!p.real_world) return;
  for (const item of p.real_world.entries) {
    const h = document.createElement('h3'),
      t = document.createElement('p');
    h.textContent = item.heading;
    t.textContent = item.text;
    $('realWorldList').append(h, t);
  }
  if (p.real_world.sources.length) {
    const h = document.createElement('h3');
    h.textContent = 'Real equipment and further reading';
    $('realWorldSources').append(h);
    for (const item of p.real_world.sources) {
      const a = document.createElement('a');
      a.textContent = item.label;
      a.href = item.url.replace('yamaha-a-s3200-integrated', 'yamaha-s3200-integrated');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      $('realWorldSources').append(a);
    }
  }
}
function show(i) {
  stop();
  index = i;
  $('jump').value = String(i);
  history.replaceState(null, '', '#' + pages[i].id);
  $('downloads').hidden = pages[i].mode === 'discussion' && !preload;
  refreshSizes();
  relative = false;
  let p = page();
  selected = p.base;
  bits = [0, 0, 0];
  position = 0;
  $('category').textContent = cats[p.id];
  for (let k of ['title', 'sub', 'how', 'stat', 'listen', 'technical', 'question', 'purpose', 'method', 'validation']) $(k).textContent = p[k];
  // The subtitle describes the actual audio comparison, not just the buying question.
  $('title').textContent = p.mode === 'discussion' ? 'A guide to testing your own setup' : labels[p.id];
  for (const d of $('lesson').querySelectorAll('details')) d.open = d.id === 'downloads' && !!preload;
  const reveal = $('changeReveal');
  reveal.hidden = !p.reveal;
  realWorld(p);
  $('revealList').replaceChildren();
  if (p.reveal) {
    for (const item of p.reveal) {
      let line = document.createElement('p'),
        label = document.createElement('strong');
      label.textContent = item.label + ' · ';
      line.append(label, document.createTextNode(item.description));
      $('revealList').append(line);
    }
  }
  $('notice').textContent = p.notice || 'You may hear a difference, or you may not.';
  $('nav').replaceChildren();
  const sections = [['Hear what equipment can change', ['profiles', 'thd', 'snr', 'tone', 'nos', 'crossover', 'load', 'bass', 'overload', 'stereo', 'start']], ['What affects what you hear?', ['mask', 'stack', 'transparency', 'room', 'context']]];
  for (let [name, ids] of sections) {
    let group = document.createElement('section');
    group.className = 'navgroup';
    let h = document.createElement('h3');
    h.textContent = name;
    group.append(h);
    let n = document.createElement('div');
    n.className = 'navbuttons';
    for (let id of ids) {
      let j = pages.findIndex(q => q.id === id);
      n.append(button(labels[id], j === i, () => show(j)));
    }
    group.append(n);
    $('nav').append(group);
  }
  $('prev').disabled = i === 0;
  $('next').disabled = i === pages.length - 1;
  $('playbackControls').hidden = p.mode === 'discussion';
  $('transport').hidden = p.mode === 'discussion';
  $('listenHeading').textContent = p.mode === 'discussion' ? 'How to test it on your own gear' : 'Listen for yourself';
  $('methodHeading').textContent = p.mode === 'discussion' ? 'How we would test it' : 'How we made the listening comparison';
  let f = figs[p.id];
  $('graphic').classList.toggle('hide', !f);
  if (f) {
    $('graphic').src = './graphics/' + f + '.png';
    $('graphic').alt = p.id === 'tone' ? 'Filter response versus frequency. The teaching filters reduce treble earlier than the two DAC examples.' : 'Headphone load impedance versus frequency. The variable 32 ohm example peaks at 64 ohms near 100 Hz.';
  }
  drawOptions();
  $('status').textContent = p.mode === 'discussion' ? '' : 'Ready. Press Play to hear the comparison.';
}
$('play').onclick = play;
$('stop').onclick = stop;
$('reset').onclick = reset;
$('matched').onclick = () => {
  relative = false;
  update();
  if (playing) adjust();
};
$('relative').onclick = () => {
  relative = true;
  update();
  if (playing) adjust();
};
$('prev').onclick = () => show(index - 1);
$('next').onclick = () => show(index + 1);

// Only the selected loop is needed to start. Cache compressed files separately
// from the small set of decoded buffers retained for rapid A/B switching.
const cacheName = 'tsq-equipment-flac-v1',
  decoded = new Map(),
  transfers = new Map();
let preload = null,
  foreground = null,
  origin = 0,
  current = null,
  common = 1;
const mb = n => (n / 1e6).toFixed(1) + ' MB';
const assets = list => [...new Map(list.flatMap(p => Object.values(p.options)).map(a => [a.sha256, a])).values()];
const size = list => list.reduce((n, a) => n + a.bytes, 0);
function refreshSizes() {
  $('preTopic').textContent = 'This comparison · ' + mb(size(assets([page()])));
  $('preAll').textContent = 'Whole Lab · ' + mb(size(assets(pages)));
}
async function valid(a, b) {
  if (b.byteLength !== a.bytes) return false;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return Array.from(h, x => x.toString(16).padStart(2, '0')).join('') === a.sha256;
}
async function transfer(a, signal) {
  let cache;
  try {
    cache = await caches.open(cacheName);
  } catch {}
  const hit = await cache?.match(a.url);
  if (hit) {
    const b = await hit.arrayBuffer();
    if (await valid(a, b)) return {
      b,
      saved: true
    };
    await cache.delete(a.url);
  }
  const r = await fetch(a.url, {
    signal
  });
  if (!r.ok) throw Error('Audio request failed (' + r.status + ').');
  const b = await r.arrayBuffer();
  if (!(await valid(a, b))) throw Error('The recording failed its file check.');
  signal.throwIfAborted();
  if (cache) try {
    await cache.put(a.url, new Response(b, {
      headers: {
        'Content-Type': 'audio/flac'
      }
    }));
    return {
      b,
      saved: true
    };
  } catch {}
  return {
    b,
    saved: false
  };
}
async function obtain(a, signal) {
  signal.throwIfAborted();
  let job = transfers.get(a.url);
  if (!job) {
    const control = new AbortController();
    job = {
      control,
      users: 0,
      promise: transfer(a, control.signal)
    };
    transfers.set(a.url, job);
  }
  job.users++;
  let released = false;
  function release() {
    if (released) return;
    released = true;
    if (! --job.users) {
      transfers.delete(a.url);
      job.control.abort();
    }
  }
  signal.addEventListener('abort', release, {
    once: true
  });
  try {
    const result = await job.promise;
    signal.throwIfAborted();
    return result;
  } finally {
    signal.removeEventListener('abort', release);
    release();
  }
}
async function prepare(list, label) {
  if (preload) return;
  const job = preload = new AbortController(),
    bar = $('progress'),
    note = $('downloadStatus');
  const total = size(list);
  let done = 0,
    n = 0;
  bar.max = total;
  bar.value = 0;
  $('cancel').disabled = false;
  for (const id of ['preTopic', 'preAll', 'clear']) $(id).disabled = true;
  note.textContent = 'Preparing ' + label + '…';
  try {
    for (const a of list) {
      const {
        saved
      } = await obtain(a, job.signal);
      if (!saved) throw Error('Browser storage is unavailable or full. On-demand playback still works.');
      done += a.bytes;
      bar.value = done;
      n++;
      note.textContent = label + ' · ' + n + ' of ' + list.length + ' files · ' + mb(done) + ' of ' + mb(total);
    }
    note.textContent += ' · Ready';
  } catch (e) {
    note.textContent = (job.signal.aborted ? 'Cancelled.' : e.message) + ' ' + n + ' files saved.';
  } finally {
    preload = null;
    $('cancel').disabled = true;
    for (const id of ['preTopic', 'preAll', 'clear']) $(id).disabled = false;
  }
}
$('preTopic').onclick = () => prepare(assets([page()]), page().title);
$('preAll').onclick = () => prepare(assets(pages), 'Whole Lab');
$('cancel').onclick = () => preload?.abort();
$('clear').onclick = async () => {
  stop();
  decoded.clear();
  try {
    await caches.delete(cacheName);
    $('progress').value = 0;
    $('downloadStatus').textContent = 'Saved Lab audio cleared.';
  } catch {
    $('downloadStatus').textContent = 'Browser storage is unavailable.';
  }
};
async function buffer(a, signal) {
  let b = decoded.get(a.sha256);
  if (!b) {
    const data = await obtain(a, signal);
    b = await ctx.decodeAudioData(data.b.slice(0));
    signal.throwIfAborted();
    if (b.sampleRate !== 44100 || b.numberOfChannels !== 2 || b.length !== a.frames) throw Error('Unexpected recording format.');
  }
  decoded.delete(a.sha256);
  decoded.set(a.sha256, b);
  while (decoded.size > 4) decoded.delete(decoded.keys().next().value);
  return b;
}
const level = a => common * (relative ? 10 ** (-a.trim / 20) : 1);
function ramp(n, value, t) {
  const g = n.gain.gain;
  // Anchor both sides of the fade explicitly. An unanchored ramp can begin at the preceding event.
  g.setValueAtTime(n.target, t);
  n.target = value;
  n.until = t + .015;
  g.linearRampToValueAtTime(value, t + .015);
}
function adjust() {
  if (current) ramp(current, level(current.asset), Math.max(current.until, ctx.currentTime + .006));
}
function stop() {
  epoch++;
  foreground?.abort();
  foreground = null;
  for (const n of nodes) {
    try {
      n.source.stop();
    } catch {}
    n.source.disconnect();
    n.gain.disconnect();
  }
  nodes = [];
  current = null;
  playing = loading = false;
  origin = 0;
  $('play').disabled = false;
  $('stop').disabled = true;
  $('status').textContent = 'Stopped.';
}
async function play() {
  const a = page().options[selected];
  if (!a) return;
  const ticket = ++epoch;
  foreground?.abort();
  foreground = new AbortController();
  const signal = foreground.signal;
  loading = true;
  $('play').disabled = true;
  $('stop').disabled = false;
  $('status').textContent = current ? 'Loading your choice. The previous version is still playing.' : 'Loading ' + mb(a.bytes) + '…';
  try {
    ctx ??= new AudioContext({
      sampleRate: 44100
    });
    await ctx.resume();
    signal.throwIfAborted();
    if (ctx.sampleRate !== 44100) throw Error('This browser cannot open a 44.1 kHz audio context.');
    const b = await buffer(a, signal);
    if (ticket !== epoch) return;
    // Schedule on integer frames of one shared clock. Do not restart a loop
    // when a second version finishes downloading partway through a passage.
    const frame = Math.max(Math.ceil(ctx.currentTime * 44100) + 1323, Math.ceil((current?.until || 0) * 44100)),
      t = frame / 44100;
    if (!current) origin = frame;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    const n = {
      source,
      gain,
      asset: a,
      target: 0,
      key: selected,
      offset: (frame - origin) % b.length,
      frame
    };
    source.buffer = b;
    source.loop = true;
    source.connect(gain).connect(ctx.destination);
    gain.gain.value = 0;
    ramp(n, level(a), t);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      nodes = nodes.filter(x => x !== n);
    };
    source.start(t, n.offset / 44100);
    if (current) {
      ramp(current, 0, t);
      current.source.stop(t + .02);
    }
    nodes.push(n);
    current = n;
    playing = true;
    loading = false;
    $('status').textContent = 'Playing · ' + displayName();
  } catch (e) {
    if (ticket === epoch) {
      stop();
      $('status').textContent = e.message + ' Press Play to retry.';
    }
  }
}
function select(k) {
  if (!Object.hasOwn(page().options, k)) throw Error('Unknown choice');
  const old = document.activeElement;
  const idx = [...$('options').querySelectorAll('button')].indexOf(old);
  selected = k;
  drawOptions();
  if (idx >= 0) $('options').querySelectorAll('button')[idx]?.focus({
    preventScroll: true
  });
  if (playing || loading) play();
}
async function init() {
  const r = await fetch('./catalog.json', {
    cache: 'no-cache'
  });
  if (!r.ok) throw Error('Missing comparison catalog');
  const doc = await r.json();
  pages = doc.pages;
  common = doc.meta.common_gain;
  pages.forEach((p, i) => $('jump').add(new Option(i + 1 + '. ' + labels[p.id], i)));
  $('jump').onchange = () => show(Number($('jump').value));
  const route = () => show(Math.max(0, pages.findIndex(p => p.id === location.hash.slice(1))));
  $('backTopics').onclick = e => {
    e.preventDefault();
    $('topics').scrollIntoView();
    (getComputedStyle($('jump')).display === 'none' ? $('nav').querySelector('[aria-pressed=true]') : $('jump')).focus({
      preventScroll: true
    });
  };
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', () => {
    stop();
    preload?.abort();
  });
  for (const id of ['next', 'prev', 'nav']) $(id).addEventListener('click', () => {
    $('question').tabIndex = -1;
    $('question').focus({
      preventScroll: true
    });
    $('lesson').scrollIntoView({
      block: 'start'
    });
  });
  route();
}
init().catch(e => $('error').textContent = 'Unable to open this Lab. ' + e.message);
