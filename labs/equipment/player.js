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
  "start": "Mystery Gear Change",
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
  'start': 'MYSTERY COMPARISON',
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
    'Original': 'A',
    '0.5 dB louder': 'B'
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
const isFixedVolume = (key = selected) => page()?.id === 'overload' && (key.startsWith('fixed_') || key.startsWith('army_1812:'));
const fixedVolumeAvailable = p => p.id === 'overload' && p.controls.passages.filter(([k]) => k !== 'army_1812').every(([k]) => p.controls.powers.every(w => p.controls.amps.every(([a]) => Object.hasOwn(p.options, 'fixed_' + k + ':' + w + '_' + a))));
// Playback matching is a listening control, not a change to the modeled electrical drive.
const listeningNotes = {
  profiles: 'Same music and nearly identical playback levels. Only the modeled distortion and noise change.',
  thd: 'Same excerpt and simulated drive. Only the modeled distortion changes; matching loudness helps isolate it.',
  snr: 'The guitar stays at the same level. Only the amount of added noise changes.',
  tone: 'Same recording, different filters. Match loudness first so overall level does not influence your comparison.',
  nos: 'Same recording, different conversion responses. Playback levels are matched for you.',
  crossover: 'Same bass passage, different amounts of modeled output-stage error. This does not change your actual listening volume.',
  load: 'Same music and simulated volume when comparing amps at one speaker setting. Changing speaker load or simulated volume changes the electrical demand, not your own volume knob.',
  bass: 'Same music and speaker model. Only the amplifier output resistance changes.',
  overload: 'Watch the amp results as you change the music, volume or amp. More watts only matter here if the smaller amp runs out of room.',
  stereo: 'Same recording, different channel balance or channel mixing. Listen for where sounds appear rather than which version is louder.',
  start: 'Make up your own mind before opening the reveal.',
  mask: 'The opening, full band and Karma are brought to comparable listening loudness on purpose. Switch between equipment versions within each passage, then try the same comparison on another passage. This tests audibility, not the original song’s dynamics.',
  stack: 'Same music and playback level. Switch each change on or off to hear how they add up.',
  room: 'Same music and electronics choices at each measured position. Matching loudness helps compare the change in sound; it does not recreate the natural level change when you move.',
  context: 'Same music and voltage-divider model; different headphone and jack impedances. Match loudness to compare tonal balance, then restore the modeled level difference to hear attenuation.'
};
const fixedMatchedTopics = new Set(['profiles','nos','stack']);
const estimatedSpl = watts => watts > 0 ? (88 + 10 * Math.log10(watts) - 20 * Math.log10(3) + 3).toFixed(1) + ' dB SPL' : '—';
const mysterySong = key => key.startsWith('karma:') ? 'karma' : 'seas';
const mysteryVersion = key => key === '0.5 dB louder' || key === 'karma:B' ? 'B' : 'A';
const mysteryKey = (song, version) => song === 'karma' ? 'karma:' + version : version === 'A' ? 'Original' : '0.5 dB louder';
function displayName() {
  if (page().id === 'start') return page().controls.songs.find(([k]) => k === mysterySong(selected))[1] + ' · ' + mysteryVersion(selected);
  if (page().mode === 'headphone') {
    const [z, h, r] = selected.split(':');
    return z + ' Ω headphones · ' + page().controls.types.find(x => x[0] === h)[1] + ' · ' + page().controls.outputs.find(x => x[0] === r)[1];
  }
  if (page().mode === 'musiccontext') {
    const [k, v] = selected.split(':');
    const label = page().controls.passages.find(x => x[0] === k.replace(/^fixed_/, ''))[1];
    if (isFixedVolume()) {
      const [w, a] = v.split('_');
      return label + ' · ' + w + ' W reference · ' + page().controls.amps.find(x => x[0] === a)[1];
    }
    return label + ' · ' + page().controls.versions.find(x => x[0] === v)[1];
  }
  if (page().mode === 'capability') {
    let [l, d, a] = selected.split(':');
    return ampLabel(a) + ' · ' + loadNames[l] + ' · ' + pilotDriveLabel(d);
  }
  if (page().mode === 'room') return positionNames[position] + ' · ' + (bits.some(Boolean) ? page().controls.effects.filter((_, i) => bits[i]).map(effectLabel).join(' + ') : 'electronics unchanged');
  return page().mode === 'stack' ? bits.some(Boolean) ? page().controls.effects.filter((_, i) => bits[i]).map(effectLabel).join(' + ') : 'Original' : optionLabel(selected);
}
function update() {
  const p = page();
  $('selected').textContent = displayName();
  $('matched').setAttribute('aria-pressed', String(!relative));
  $('relative').setAttribute('aria-pressed', String(relative));
  $('gainHelp').textContent = p.id === 'overload' ? 'The watts tell you what we’re asking of the model. We take that volume increase back out for playback. Keep level differences lets you hear the level change caused by the model itself.' : p.mode === 'musiccontext' ? 'Start at equal loudness. Keep level differences lets you hear any volume change caused by the equipment example, not the original loudness difference between songs.' : p.mode === 'capability' ? 'These settings simulate turning up the amp, not your own stereo. Playback levels are kept comparable. Keep level differences restores volume changes caused by the example, not the simulated volume setting itself.' : 'Start at equal loudness. Keep level differences lets you hear any volume difference that was part of the example.';
  const fixed = isFixedVolume();
  $('gain').hidden = fixed || p.id === 'start' || p.id === 'snr' || fixedMatchedTopics.has(p.id);
  if (fixedMatchedTopics.has(p.id) || p.id === 'snr') $('gainHelp').textContent = '';
  $('comparisonNote').textContent = p.id === 'overload' && !fixedVolumeAvailable(p) ? 'Each musical excerpt is independently adjusted to the same average power. This illustrates peak headroom, not the original level differences within a song.' : listeningNotes[p.id] || '';
  if (p.id === 'mask') $('gainHelp').textContent = 'Equal loudness matches the equipment versions. Keep level differences restores only the modeled equipment-related change. The original song-to-song or opening-to-full-band level differences are not restored in this experiment.';
  if (p.id === 'start') $('gainHelp').textContent = '';
  if (p.id === 'overload' && !fixed) $('gainHelp').textContent = 'Equal loudness matches the amp versions for listening. Keep level differences restores only the level lost due to the modeled amp limit, not the original passage levels. The selected watts do not change your stereo volume.';
  $('powerSummary').hidden = !['overload','load','context'].includes(p.id);
  $('powerHeading').textContent = p.id === 'context' ? 'What reaches the headphones?' : 'Can the amp keep up?';
  $('powerOutcome').textContent = '';
  $('powerMetrics').textContent = '';
  $('powerNote').textContent = '';
  if (fixed) $('gainHelp').textContent = 'Playback preserves relative passage levels and modeled amp limits. The simulated wattage does not turn up your actual stereo.';
  let a = p.options[selected];
  let metric = '';
  $('outcome').textContent = '';
  if (p.mode === 'capability') {
    let m = JSON.parse(a.detail);
    $('outcome').textContent = m.limited_scored ? 'The model encountered a voltage or current limit.' : 'The model stayed within both limits.';
    const mean = (m.mean_power_w[0] + m.mean_power_w[1]) / 2;
    $('powerOutcome').textContent = m.limited_scored ? 'This amp runs out of room on some peaks.' : 'This amp can keep up at this setting.';
    $('powerMetrics').textContent = [
      'Average power delivered: ' + mean.toFixed(2) + ' W/ch',
      'Peak voltage needed: ' + m.requested_peak_v.toFixed(1) + ' V',
      'Peak voltage at the speaker: ' + m.peak_terminal_v.toFixed(1) + ' V',
      'Peak current delivered: ' + m.peak_current_a.toFixed(2) + ' A',
      'Signal samples affected by a limit: ' + (100 * m.limited_fraction).toFixed(3) + '%',
      ...(m.limited_scored ? ['Limit reached: ' + [m.current_limited_scored ? 'current' : '', m.voltage_limited_scored ? 'voltage / power' : ''].filter(Boolean).join(' and ')] : [])
    ].join('\n');
    $('powerNote').textContent = 'These are the modeled electrical results, not measurements of your speakers or your listening volume. A little voltage can also be lost through the amp’s output resistance.';
    metric = 'Requested peak: ' + m.requested_peak_v.toFixed(2) + ' V\nDelivered peak: ' + m.peak_terminal_v.toFixed(2) + ' V\nPeak current: ' + m.peak_current_a.toFixed(2) + ' A\nMean real power L/R: ' + m.mean_power_w.map(x => x.toFixed(1)).join(' / ') + ' W\nLimited internal channel samples: ' + (100 * m.limited_fraction).toFixed(3) + '%\nCurrent-limited samples: ' + m.current_limited_scored + '\nVoltage/capability-limited samples: ' + m.voltage_limited_scored;
  }
  if (p.id === 'overload') {
    let m = JSON.parse(a.detail);
    $('outcome').textContent = m.limited_samples ? 'Some requested peaks exceed this modeled voltage ceiling.' : 'All requested peaks fit within this modeled voltage ceiling.';
    const requested = m.requested_mean_w.toFixed(2), delivered = m.delivered_mean_w.toFixed(2);
    const peakLoss = Math.max(0, -m.peak_loss_db);
    const powerLines = [
      ...(fixed ? ['Volume setting: ' + (m.reference_mean_w ?? m.requested_mean_w) + ' W/ch reference'] : []),
      'Average power requested: ' + requested + ' W/ch  (roughly ' + estimatedSpl(m.requested_mean_w) + ')',
      'Average power delivered: ' + delivered + ' W/ch  (roughly ' + estimatedSpl(m.delivered_mean_w) + ')',
      'Amp power needed for the loudest peak: ' + m.peak_sine_equiv_w.toFixed(1) + ' W burst',
      'Level lost on the loudest peak: ' + peakLoss.toFixed(2) + ' dB',
      'Signal samples affected by the limit: ' + (100 * m.limited_fraction).toFixed(4) + '%'
    ];
    $('powerOutcome').textContent = m.limited_samples ? 'This amp runs out of headroom on some peaks.' : 'This amp can reproduce every requested peak.';
    $('powerMetrics').textContent = powerLines.join('\n');
    $('powerNote').textContent = 'Estimated average loudness assumes two 88 dB (1 W/1 m) speakers at 3 m in free field. This is not your playback volume. Peak watts are equivalent sine-burst watts, not continuous output.';
    metric = powerLines.join('\n') + '\nCrest factor: ' + m.crest_db.toFixed(2) + ' dB';
  }
  if (p.mode === 'headphone') {
    let m = JSON.parse(a.detail);
    const attenuation = -m.at_1khz_db;
    const bass = m.relative_100hz_db;
    $('powerOutcome').textContent = Math.abs(bass) < .05 ? 'Almost no change in bass relative to the midrange.' : 'The jack changes the balance between bass and midrange.';
    $('powerMetrics').textContent = [
      'Signal level lost at 1 kHz: ' + Math.max(0,attenuation).toFixed(2) + ' dB',
      'Bass at 100 Hz relative to 1 kHz: ' + (bass > 0 ? '+' : '') + bass.toFixed(2) + ' dB'
    ].join('\n');
    $('powerNote').textContent = 'These figures show the electrical change caused by the jack. Equal loudness removes overall level differences for listening; it does not remove the change in tonal balance. The actual sound of your headphones also depends on their sensitivity and response.';
    metric = 'Voltage change at 100 Hz: ' + m.at_100hz_db.toFixed(3) + ' dB\nVoltage change at 1 kHz: ' + m.at_1khz_db.toFixed(3) + ' dB\n100 Hz relative to 1 kHz: ' + m.relative_100hz_db.toFixed(3) + ' dB';
  }
  $('metrics').textContent = metric;
}
function drawOptions() {
  const p = page(),
    el = $('options');
  el.replaceChildren();
  if (p.mode === 'discussion') {
    $('comparisonNote').textContent = '';
    for (const id of ['metrics', 'outcome', 'selected']) $(id).textContent = '';
    return;
  }
  if (p.id === 'start') {
    const song = mysterySong(selected), version = mysteryVersion(selected);
    const chooseSong = k => {
      if (k === song) return;
      const resume = playing || loading;
      stop();
      select(mysteryKey(k, version));
      if (resume) play();
    };
    el.append(row('1. Choose the music', p.controls.songs.map(([k,label]) => button(label, k === song, () => chooseSong(k)))), row('2. Compare the two versions', ['A','B'].map(v => button(v, v === version, () => select(mysteryKey(song,v))))));
    update();
    return;
  } else if (p.mode === 'headphone') {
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
    const [key, v] = selected.split(':');
    const [w, a] = v.split('_');
    const k = key.replace(/^fixed_/, '');
    const prefix = kk => kk === 'army_1812' ? kk : 'fixed_' + kk;
    const choosePassage = kk => {
      if (k === kk && key === prefix(kk)) return;
      const resume = playing || loading;
      stop();
      relative = false;
      select(prefix(kk) + ':' + v);
      if (resume) play();
    };
    el.append(row('1. Choose the music', p.controls.passages.map(([kk, label]) => button(label, k === kk, () => choosePassage(kk)))), row('2. Simulated volume (full-band / 1812 average reference, 8 Ω)', p.controls.powers.map(ww => button(ww + ' W', w === ww, () => select(prefix(k) + ':' + ww + '_' + a)))), row('3. Amp burst power (8 Ω)', p.controls.amps.map(([aa, label]) => button(label, a === aa, () => select(prefix(k) + ':' + w + '_' + aa)))));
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
  const restart = (playing || loading) && (page().id === 'start' ? mysterySong(selected) !== mysterySong(page().base) : page().mode === 'musiccontext' && selected.split(':')[0] !== page().base.split(':')[0]);
  if (restart) stop();
  if (isFixedVolume(page().base)) relative = false;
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
  const pairs = (window.TSQEquipmentTrials || []).filter(t => t.experiment === p.id);
  const requested = new URLSearchParams(location.search).get('abx');
  const returning = pairs.find(t => t.id === requested);
  selected = returning?.options[0] || p.base;
  $('blind').hidden = !pairs.length;
  $('blindPairs').replaceChildren(...pairs.map(t => {
    const li = document.createElement('li'), link = document.createElement('a');
    link.href = '/labs/abx/?test=' + t.id + '&mode=training#abx-tests';
    link.textContent = t.label;
    if (t === returning) link.textContent += ' (your comparison)';
    li.append(link);
    return li;
  }));
  bits = [0, 0, 0];
  position = 0;
  $('category').textContent = cats[p.id];
  for (let k of ['title', 'sub', 'how', 'stat', 'listen', 'technical', 'question', 'purpose', 'method', 'validation']) $(k).textContent = p[k];
  // The subtitle describes the actual audio comparison, not just the buying question.
  $('title').textContent = p.mode === 'discussion' ? 'A guide to testing your own setup' : labels[p.id];
  for (const d of $('lesson').querySelectorAll('details')) d.open = d.id === 'downloads' && !!preload;
  $("blind").open = Boolean(returning);
  const reveal = $('changeReveal');
  const mystery = p.id === 'start';
  $('lesson').classList.toggle('mystery-comparison', mystery);
  $('title').hidden = mystery;
  $('lessonEyebrow').hidden = mystery;
  reveal.hidden = !p.reveal;
  $('revealSummary').textContent = mystery ? 'Reveal the gear change' : 'Reveal what changed between versions';
  $('revealPrompt').textContent = mystery ? 'Made up your mind? Here is what we changed.' : 'Have a listen first, then see what we actually changed in each example.';
  realWorld(p);
  $('technicalDetails').hidden = mystery;
  if (mystery) $('realWorld').hidden = true;
  reveal.ontoggle = () => {
    if (page().id !== 'start') return;
    $('technicalDetails').hidden = !reveal.open;
    $('realWorld').hidden = !reveal.open || !page().real_world;
    if (!reveal.open) {
      $('technicalDetails').open = false;
      $('realWorld').open = false;
    }
  };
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
const assets = list => [...new Map(list.flatMap(p => Object.entries(p.options).filter(([k]) => p.id !== 'overload' || k.startsWith('fixed_') || k.startsWith('army_1812:')).map(([, a]) => a)).map(a => [a.sha256, a])).values()];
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
const level = a => common * (page().id === 'overload' && selected.startsWith('army_1812:') ? 10 ** ((page().controls.armyReferenceGainDb - a.trim) / 20) : (page().id === 'start' || page().id === 'snr' || (relative && !fixedMatchedTopics.has(page().id))) ? 10 ** (-a.trim / 20) : 1);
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
