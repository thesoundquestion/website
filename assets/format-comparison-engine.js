/* The Sound Question: buffered, synchronized format comparison.
 * All three approved versions of ONE short song are decoded before playback.
 * Once ready, all sources share the AudioContext clock; switching only changes
 * gain, not sources, seek position, or network requests. No libraries or APIs.
 *
 * Graceful fallback belongs to the page controller: FLAC decode/CORS/network
 * or memory failures must not leave visitors without an ordinary <audio> player.
 */
(() => {
  'use strict';
  const FORMATS = Object.freeze(['lossless', '128', '320']);
  const FADE_SECONDS = 0.004;
  const START_LEAD = 0.025;
  // Approved Formats and ABX sources are native 44.1 kHz. Decode there,
  // independent of the output device's rate (including 96/192 kHz).
  const DECODE_SAMPLE_RATE = 44100;
  // 40 s × 3 stereo buffers at 44.1 kHz is about 40.4 MiB.
  const MAX_DOWNLOAD_BYTES = 14 * 1024 * 1024;
  const MAX_DECODED_BYTES = 48 * 1024 * 1024;

  class SynchronizedFormatBuffers {
    constructor({ onProgress = () => {}, onEnded = () => {} } = {}) {
      this.onProgress = onProgress;
      this.onEnded = onEnded;
      this.context = null;
      this.buffers = null;
      this.originals = null;
      this.sources = null;
      this.gains = null;
      this.abort = null;
      this.version = 0;
      this.song = null;
      this.format = 'lossless';
      this.volumes = null;
      this.duration = 0;
      this.offset = 0;
      this.startedAt = 0;
      this.startedOffset = 0;
      this.running = false;
    }

    static supported() {
      return Boolean(window.AudioContext || window.webkitAudioContext) &&
        typeof window.fetch === 'function';
    }

    // Call during the listener's Prepare tap, BEFORE any awaits or downloads.
    // That preserves mobile browsers' user-gesture permission for Web Audio.
    unlock() {
      if (!SynchronizedFormatBuffers.supported()) return false;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!this.context) this.context = new Ctor(Offline ? { latencyHint: 'interactive' } :
        { latencyHint: 'interactive', sampleRate: DECODE_SAMPLE_RATE });
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
      return true;
    }

    async prepare(song, urls, volumes, expectedFrames, expectedHashes) {
      if (!SynchronizedFormatBuffers.supported()) {
        throw new Error('Synchronized audio is not supported in this browser.');
      }
      this.clear();
      const token = this.version;
      this.song = song;
      this.volumes = { ...volumes };
      this.unlock();
      const resumePromise = this.context.resume();
      const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const decoder = Offline ? new Offline(2, 1, DECODE_SAMPLE_RATE) : this.context;
      if (decoder.sampleRate !== DECODE_SAMPLE_RATE) throw new Error('44.1 kHz decoding unavailable.');
      this.abort = new AbortController();
      const signal = this.abort.signal;
      // ABX supplies only two distinct recordings: the third format alias is
      // intentionally identical to B. Reuse the SAME decoded AudioBuffer.
      // Downloading/decoding B twice inflated memory and byte accounting and
      // could trigger native <audio> fallback, leaking X's identity through
      // a gap when changing recordings.
      const uniqueUrls = [...new Set(FORMATS.map(format => urls[format]))];
      const decodedByUrl = new Map();
      let downloaded = 0, downloadedBytes = 0, decodedBytes = 0;
      const uniqueTracks = await Promise.all(uniqueUrls.map(async (url, index) => {
        const res = await fetch(url, { signal, cache: 'force-cache' });
        if (!res.ok) throw new Error('HTTP ' + res.status + ' for audio preparation');
        const declared = Number(res.headers?.get?.('content-length') || 0);
        if (declared > MAX_DOWNLOAD_BYTES) throw new Error('Too much audio to prepare.');
        const bytes = await res.arrayBuffer();
        downloadedBytes += bytes.byteLength;
        if (downloadedBytes > MAX_DOWNLOAD_BYTES) throw new Error('Too much audio to prepare.');
        if (signal.aborted) throw new Error('Audio preparation was cancelled.');
        if (expectedHashes) {
          const digest = await crypto.subtle.digest('SHA-256', bytes);
          const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
          if (hex !== expectedHashes[index]) throw new Error('Comparison audio changed.');
        }
        downloaded++;
        if (token === this.version) this.onProgress(downloaded, uniqueUrls.length);
        const decoded = await decoder.decodeAudioData(bytes);
        if (decoded.sampleRate !== DECODE_SAMPLE_RATE || decoded.numberOfChannels !== 2 || decoded.length < DECODE_SAMPLE_RATE) {
          throw new Error('Invalid stereo comparison source.');
        }
        if (expectedFrames && Math.abs(decoded.length - expectedFrames * decoded.sampleRate / 44100) > 1) {
          throw new Error('Unexpected comparison length.');
        }
        decodedBytes += decoded.length * decoded.numberOfChannels * 4;
        if (decodedBytes > MAX_DECODED_BYTES) throw new Error('Decoded audio exceeds the preparation limit.');
        return [url, decoded];
      }));
      for (const [url, buffer] of uniqueTracks) decodedByUrl.set(url, buffer);
      const tracks = FORMATS.map(format => [format, decodedByUrl.get(urls[format])]);
      if (expectedFrames && (uniqueTracks.length !== 2 ||
          uniqueTracks[0][1].length !== uniqueTracks[1][1].length)) {
        throw new Error('Comparison recordings are not aligned.');
      }
      await resumePromise;
      if (token !== this.version || signal.aborted) return false;
      this.buffers = new Map(tracks);
      this.originals = FORMATS.map(key => [this.buffers.get(key), this.volumes[key]]);
      // Use the shared excerpt duration, not one decoder's MP3 padding.
      this.duration = Math.min(Number(urls.duration) || Infinity,
        ...tracks.map(([, buffer]) => buffer.duration));
      if (!Number.isFinite(this.duration) || this.duration <= 0) {
        throw new Error('Invalid comparison duration.');
      }
      this.abort = null;
      this.offset = 0;
      return true;
    }

    // Each visible label owns a separate gain path, even when X shares PCM.
    // Remap only between rounds. No new decode, request or comparison on tap.
    assignTrial(swapped, answer) {
      if (this.running || !this.originals) throw new Error('Stop before assigning a trial');
      const a = swapped ? 1 : 0, b = 1 - a;
      [a, b, answer === 'A' ? a : b].forEach((index, i) => {
        const [buffer, volume] = this.originals[index];
        this.buffers.set(FORMATS[i], buffer);
        this.volumes[FORMATS[i]] = volume;
      });
    }

    isReady() { return Boolean(this.buffers); }
    isPlaying() { return this.running; }
    position() {
      if (!this.running || !this.context) return this.offset;
      return Math.max(0, Math.min(this.duration,
        this.startedOffset + Math.max(0, this.context.currentTime - this.startedAt)));
    }

    select(format) {
      if (!FORMATS.includes(format)) throw new Error('Unknown audio format');
      this.format = format;
      if (!this.running || !this.gains || !this.context) return;
      // A tap inside the start lead must supersede the scheduled initial gain.
      const now = this.context.currentTime;
      // Explicit anchors prevent a ramp from starting at the previous event
      // (possibly seconds ago). If interrupted, continue from the precise
      // intermediate mix on every path, including an identical X.
      const at = Math.max(now, this.startedAt);
      for (const [key, node] of this.gains) {
        const {from, to, time} = this.fades.get(key);
        const fraction = Math.min(1, Math.max(0, (at - time) / FADE_SECONDS));
        const current = from + (to - from) * fraction;
        const target = key === format ? this.volumes[key] : 0;
        const initial = now <= this.startedAt;
        const start = initial ? target : current;
        node.gain.cancelScheduledValues(at);
        node.gain.setValueAtTime(start, at);
        if (!initial) node.gain.linearRampToValueAtTime(target, at + FADE_SECONDS);
        this.fades.set(key, {from:start, to:target, time:at});
      }
    }

    play() {
      if (!this.isReady()) return false;
      if (this.running) return true;
      if (this.offset >= this.duration - 0.03) this.offset = 0;
      // A resume request on direct user interaction is required on mobile.
      if (this.context.state !== 'running') this.context.resume().catch(() => {});
      this._stopNodes();
      const at = Math.max(0, Math.min(this.offset, this.duration - 0.03));
      const start = this.context.currentTime + START_LEAD;
      const nodes = new Map();
      const gains = new Map();
      this.fades = new Map();
      const token = this.version;
      for (const format of FORMATS) {
        const source = this.context.createBufferSource();
        source.buffer = this.buffers.get(format);
        const gain = this.context.createGain();
        const level = format === this.format ? this.volumes[format] : 0;
        gain.gain.setValueAtTime(level, start);
        this.fades.set(format, {from:level, to:level, time:start});
        source.connect(gain);
        gain.connect(this.context.destination);
        nodes.set(format, source);
        gains.set(format, gain);
      }
      this.sources = nodes;
      this.gains = gains;
      this.startedAt = start;
      this.startedOffset = at;
      this.running = true;
      // All three sources start with the same offset and audio clock time.
      for (const source of nodes.values()) source.start(start, at, this.duration - at);
      nodes.get('lossless').onended = () => {
        if (token !== this.version || !this.running || this.sources !== nodes) return;
        this.offset = this.duration;
        this.running = false;
        this._stopNodes();
        this.onEnded();
      };
      return true;
    }

    pause() {
      if (!this.running) return;
      this.offset = this.position();
      this.running = false;
      this._stopNodes();
    }

    seek(seconds) {
      const next = Math.max(0, Math.min(Number(seconds) || 0, this.duration));
      const resume = this.running;
      if (resume) this.pause();
      this.offset = next;
      if (resume && next < this.duration) this.play();
    }

    clear() {
      this.version++;
      if (this.abort) this.abort.abort();
      this.abort = null;
      this.running = false;
      this._stopNodes();
      this.buffers = null;
      this.originals = null;
      this.duration = 0;
      this.offset = 0;
      this.song = null;
      this.volumes = null;
    }

    _stopNodes() {
      if (this.sources) for (const source of this.sources.values()) {
        source.onended = null;
        try { source.stop(); } catch (_) { /* source already ended */ }
        try { source.disconnect(); } catch (_) {}
      }
      if (this.gains) for (const gain of this.gains.values()) {
        try { gain.disconnect(); } catch (_) {}
      }
      this.sources = null;
      this.gains = null;
    }

    dispose() {
      this.clear();
      const ctx = this.context;
      this.context = null;
      if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
    }

    // Read-only test diagnostics. No recordings or private data are exposed.
    debug() {
      return { song: this.song, format: this.format, ready: this.isReady(),
        playing: this.isPlaying(), position: this.position(), duration: this.duration,
        sources: this.sources ? this.sources.size : 0 };
    }
  }
  window.TSQFormatBuffers = SynchronizedFormatBuffers;
})();
