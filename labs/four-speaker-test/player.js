(() => {
  'use strict';

  const by = id => document.getElementById(id);
  const letters = ['A', 'B', 'C', 'D'];
  const labels = {matched: 'Loudness matched', original: 'Original levels', reference: 'Narrow-band match (2–4 kHz)'};
  const names = {A: 'Paradigm Phantom V1', B: 'Edifier MR3', C: 'PSB Image B5', D: 'Paradigm Titan V3'};
  const profiles = {"A":"Warm / full-bodied","B":"Relatively neutral / balanced","C":"Forward / midrange presence","D":"Recessed lower mids / lifted upper treble"};
  const root = '/assets/speaker-comparison/';
  const duration = 60;
  const recordingSampleRate = 48000;
  const buttons = [...document.querySelectorAll('[data-speaker]')];
  const modes = [...document.querySelectorAll('[data-mode]')];
  const ui = {
    stage: by('speaker-stage'), letter: by('speaker-letter'),
    identity: by('speaker-identity'), status: by('speaker-status'),
    reveal: by('speaker-reveal'), identities: by('speaker-identities'),
    transport: by('speaker-transport'), prepare: by('speaker-prepare'),
    play: by('speaker-play'), reset: by('speaker-reset'),
    seek: by('speaker-seek'), time: by('speaker-time'), sequence: by('speaker-sequence')
  };
  if (Object.values(ui).some(element => !element)) return;

  let selected = 'A', mode = 'matched', manifest = null, ctx = null;
  let buffers = null, nodes = [], gains = [], offset = 0, startedAt = 0;
  let running = false, starting = false, raf = 0, controller = null;

  function validate(data) {
    const validPath = (clip, name) => clip?.path === root + name + '.flac' &&
      Number.isInteger(clip.bytes) && clip.bytes > 0 && clip.bytes <= 12 * 1024 ** 2;
    if (data?.durationSeconds !== duration || data.sampleRate !== recordingSampleRate || data.commonPlaybackGainDb !== 8 ||
        !validPath(data.sequence, 'episode-sequence')) return false;
    return letters.every(letter => {
      const clip = data.speakers?.[letter];
      return validPath(clip, 'speaker-' + letter.toLowerCase()) &&
        clip.gainDb?.original === 0 && Object.keys(labels).every(key =>
          Number.isFinite(clip.gainDb[key]) && clip.gainDb[key] <= 0 && clip.gainDb[key] >= -30);
    });
  }

  function visual() {
    const name = ui.identities.open ? names[selected] : 'Identity hidden';
    ui.stage.setAttribute('aria-label', 'Speaker ' + selected + ', ' + name);
    ui.letter.textContent = selected;
    ui.identity.textContent = ui.identities.open ? name + ' · ' + profiles[selected] : name;
    ui.stage.classList.toggle('is-revealed', ui.identities.open);
    const artwork = by('speaker-reveal-image');
    const caption = by('speaker-reveal-caption');
    const note = by('speaker-art-note');
    if (artwork && caption && note) {
      artwork.hidden = !ui.identities.open;
      caption.hidden = !ui.identities.open;
      note.hidden = !ui.identities.open;
      if (ui.identities.open) {
        artwork.src = root + 'reveal-' + selected.toLowerCase() + '.webp';
        artwork.alt = names[selected] + ', illustrated Episode 4 reveal card';
        caption.textContent = 'Speaker ' + selected + ' · ' + name + ' · ' + profiles[selected];
      } else {
        artwork.removeAttribute('src');
        artwork.alt = '';
        caption.textContent = '';
      }
    }
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.speaker === selected));
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    ui.reveal.setAttribute('aria-expanded', String(ui.identities.open));
    ui.reveal.textContent = ui.identities.open ? 'Hide speaker identities' : 'Reveal speaker identities';
  }

  function status(message) {
    ui.status.textContent = message ?? ('Speaker ' + selected + ' · ' + labels[mode] +
      (running ? ' · Playing' : buffers ? ' · Ready' : ' · Press Play to listen'));
  }

  function position() {
    return running ? Math.max(0, Math.min(duration, offset + ctx.currentTime - startedAt)) : offset;
  }

  function clock(seconds) {
    return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
  }

  function setTransport() {
    const seconds = position();
    ui.seek.value = String(seconds);
    ui.seek.setAttribute('aria-valuetext', clock(seconds) + ' of 1:00');
    ui.time.textContent = clock(seconds) + ' / 1:00';
    ui.play.textContent = running ? 'Pause' : 'Play';
    ui.play.disabled = starting || Boolean(controller);
    ui.reset.disabled = !buffers;
    ui.seek.disabled = !buffers;
  }

  function target(letter) {
    return letter === selected
      ? 10 ** ((manifest.commonPlaybackGainDb + manifest.speakers[letter].gainDb[mode]) / 20) : 0;
  }

  function switchGain() {
    if (!running) return;
    const now = Math.max(ctx.currentTime, startedAt);
    for (const [i, node] of gains.entries()) {
      const gain = node.gain;
      if (gain.cancelAndHoldAtTime) gain.cancelAndHoldAtTime(now);
      else {
        const value = gain.value;
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(value, now);
      }
      gain.linearRampToValueAtTime(target(letters[i]), now + .005);
    }
  }

  function stopNodes() {
    cancelAnimationFrame(raf);
    for (const node of nodes) {
      node.onended = null;
      try { node.stop(); } catch {}
      node.disconnect();
    }
    for (const node of gains) node.disconnect();
    nodes = [];
    gains = [];
  }

  function pause() {
    if (running) offset = position();
    running = false;
    stopNodes();
    setTransport();
    status();
  }

  function tick() {
    setTransport();
    if (running) raf = requestAnimationFrame(tick);
  }

  async function play() {
    if (running || starting || controller) return;
    if (!buffers && !(await prepare())) return;
    if (running || starting) return;
    starting = true;
    setTransport();
    ui.sequence.pause();
    try {
      await ctx.resume();
      if (!ui.sequence.paused) return;
      if (offset >= duration - .001) offset = 0;
      startedAt = ctx.currentTime + .025;
      const at = startedAt;
      for (const [i, buffer] of buffers.entries()) {
        const node = ctx.createBufferSource();
        const gain = ctx.createGain();
        node.buffer = buffer;
        gain.gain.setValueAtTime(target(letters[i]), at);
        node.connect(gain).connect(ctx.destination);
        nodes.push(node);
        gains.push(gain);
      }
      nodes[0].onended = () => {
        offset = duration;
        pause();
        status('End of excerpt. Press Play to listen again.');
      };
      for (const node of nodes) node.start(at, offset, duration - offset);
      running = true;
      status();
      tick();
    } catch {
      pause();
      status('Playback could not start. Try Play again.');
    } finally {
      starting = false;
      setTransport();
    }
  }

  // A failed or stale cached response must not permanently disable playback.
  async function readMedia(url, signal, cache, type) {
    const request = new AbortController();
    const abort = () => request.abort();
    if (signal.aborted) abort();
    signal.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(abort, 20000);
    try {
      const response = await fetch(url, {signal: request.signal, cache});
      if (!response.ok) throw Error('HTTP ' + response.status);
      return await response[type]();
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
    }
  }

  async function retry(label, signal, load) {
    let failure;
    for (const cache of ['default', 'reload']) {
      if (signal.aborted) throw Error('Loading cancelled');
      try { return await load(cache); }
      catch (error) {
        failure = error;
        console.warn('Speaker comparison: ' + label + ' (' + cache + ')', error);
        if (cache === 'default' && !signal.aborted) status('Retrying ' + label + '…');
      }
    }
    throw Error(label + ': ' + (failure?.message || 'Could not load'));
  }

  async function prepare() {
    if (buffers) return true;
    if (controller) return false;
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      status('This browser cannot switch recordings in sync. You can still play the original sequence below.');
      return false;
    }
    controller = new AbortController();
    const {signal} = controller;
    ui.prepare.disabled = true;
    ui.prepare.textContent = 'Loading recordings…';
    setTransport();
    let downloaded = 0, decoded = 0;
    const loaded = [];
    try {
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      // decodeAudioData resamples to its context rate. Decode at the recording's
      // native 48 kHz regardless of the listener's 96/192 kHz output device.
      ctx ??= new Audio(Offline ? {latencyHint: 'interactive'} : {latencyHint: 'interactive', sampleRate: recordingSampleRate});
      // Resume directly from the click, before waiting for network requests.
      await ctx.resume();
      if (!manifest) {
        status('Checking the comparison recordings…');
        manifest = await retry('recording information', signal, async cache => {
          const data = await readMedia(root + 'manifest.json', signal, cache, 'json');
          if (!validate(data)) throw Error('Invalid media catalog');
          return data;
        });
      }
      const decoder = Offline ? new Offline(2, 1, recordingSampleRate) : ctx;
      if (decoder.sampleRate !== recordingSampleRate) throw Error('48 kHz decoding unavailable');
      for (const [i, letter] of letters.entries()) {
        status('Loading recording ' + (i + 1) + ' of 4…');
        const clip = manifest.speakers[letter];
        const url = clip.path + (typeof clip.sha256 === 'string' ? '?v=' + encodeURIComponent(clip.sha256) : '');
        const buffer = await retry('recording ' + (i + 1) + ' of 4', signal, async cache => {
          const raw = await readMedia(url, signal, cache, 'arrayBuffer');
          if (raw.byteLength !== clip.bytes) throw Error('Incomplete recording');
          const audio = await decoder.decodeAudioData(raw);
          if (audio.sampleRate !== recordingSampleRate || audio.numberOfChannels !== 2 || Math.abs(audio.duration - duration) > .001)
            throw Error('Unexpected audio format');
          return audio;
        });
        downloaded += clip.bytes;
        decoded += buffer.length * buffer.numberOfChannels * 4;
        if (downloaded > 32 * 1024 ** 2 || decoded > 128 * 1024 ** 2) throw Error('Audio memory limit');
        loaded.push(buffer);
      }
      if (signal.aborted) return false;
      buffers = loaded;
      ui.prepare.textContent = 'Recordings ready';
      status();
      return true;
    } catch (error) {
      console.warn('Speaker comparison loading failed', error);
      manifest = null;
      ui.prepare.textContent = 'Retry loading';
      const reason = error?.message || 'Unknown audio error';
      status('Could not load recordings (' + reason + '). Press Play to retry, or use the original sequence below.');
      return false;
    } finally {
      controller = null;
      ui.prepare.disabled = Boolean(buffers);
      setTransport();
    }
  }

  for (const button of buttons) button.addEventListener('click', () => {
    selected = button.dataset.speaker;
    visual();
    switchGain();
    if (!controller) status();
  });
  for (const button of modes) button.addEventListener('click', () => {
    mode = button.dataset.mode;
    visual();
    switchGain();
    if (!controller) status();
  });
  ui.reveal.addEventListener('click', () => { ui.identities.open = !ui.identities.open; visual(); });
  ui.identities.addEventListener('toggle', visual);
  ui.prepare.addEventListener('click', prepare);
  ui.play.addEventListener('click', () => running ? pause() : play());
  ui.reset.addEventListener('click', () => {
    const resume = running;
    pause();
    offset = 0;
    setTransport();
    if (resume) play();
  });
  ui.seek.addEventListener('input', () => {
    const next = Number(ui.seek.value);
    const resume = running;
    pause();
    offset = next;
    setTransport();
    if (resume && offset < duration) play();
  });
  ui.sequence.addEventListener('play', pause);
  window.addEventListener('pagehide', () => { controller?.abort(); pause(); });

  visual();
  setTransport();
  ui.transport.hidden = false;
  status();
})();
