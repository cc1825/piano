/* ============================================================
   audio.js — Web Audio 피아노 합성 엔진
   외부 음원 없이 배음 + ADSR + 해머 노이즈로 따뜻한 피아노 소리
   ============================================================ */

const A4 = 440;
export const midiToFreq = (m) => A4 * Math.pow(2, (m - 69) / 12);

export const KO_NAMES = ['도', '레', '미', '파', '솔', '라', '시'];
export const EN_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const PC_TO_INDEX = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const BLACK_PC = new Set([1, 3, 6, 8, 10]);

export const isBlackKey = (midi) => BLACK_PC.has(((midi % 12) + 12) % 12);
export const octaveOf = (midi) => Math.floor(midi / 12) - 1;

export function noteLabel(midi, style = 'ko') {
  const pc = ((midi % 12) + 12) % 12;
  if (pc in PC_TO_INDEX) {
    const idx = PC_TO_INDEX[pc];
    return style === 'en' ? EN_NAMES[idx] : KO_NAMES[idx];
  }
  // 검은 건반: 아래 흰 건반 이름 + ♯
  const below = (midi - 1 + 12) % 12;
  const idx = PC_TO_INDEX[below];
  const base = style === 'en' ? EN_NAMES[idx] : KO_NAMES[idx];
  return base + '♯';
}

export function fullNoteName(midi, style = 'ko') {
  return noteLabel(midi, style) + octaveOf(midi);
}

function makeNoiseBuffer(ctx, seconds = 1) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function makeReverbIR(ctx, seconds = 2.1, decay = 3.0) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
    }
  }
  return buf;
}

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.dry = null;
    this.wet = null;
    this.noiseBuf = null;
    this.voices = new Set();
    this.timers = new Set();
    this.intervals = new Set();
    this._seq = 0;
    this.unlocked = false;
  }

  get running() {
    return !!(this.ctx && this.ctx.state === 'running');
  }

  build() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.95;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 22;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.25;

    master.connect(comp);
    comp.connect(ctx.destination);

    const dry = ctx.createGain();
    dry.gain.value = 1;
    dry.connect(master);

    const conv = ctx.createConvolver();
    conv.buffer = makeReverbIR(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.17;
    dry.connect(conv);
    conv.connect(wet);
    wet.connect(master);

    this.master = master;
    this.dry = dry;
    this.wet = wet;
    this.noiseBuf = makeNoiseBuffer(ctx);
  }

  async unlock() {
    this.build();
    if (!this.ctx) return false;
    if (this.ctx.state !== 'running') {
      try { await this.ctx.resume(); } catch (e) { /* 무시 */ }
    }
    this.unlocked = this.ctx.state === 'running';
    return this.unlocked;
  }

  _later(fn, ms) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, Math.max(0, ms));
    this.timers.add(id);
    return id;
  }

  /** 한 음 재생 (midi, 시작시각, 길이, 세기) */
  play(midi, { at, dur = 1.5, vel = 0.8 } = {}) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, at ?? ctx.currentTime);
    return this._voice(midi, when, Math.max(0.12, dur), Math.max(0.05, Math.min(1, vel)));
  }

  /**
   * 건반을 누르고 있는 동안 소리 유지 (Day 15)
   * 해머가 현을 때린 뒤 소리는 자연스럽게 줄어들고, 누르고 있는 동안 댐퍼가 닿지 않아
   * 이어집니다. 떼면(release) 댐퍼가 내려앉으며 짧게 사라져요.
   */
  hold(midi, { vel = 0.82, release = 0.22 } = {}) {
    if (!this.ctx) return { release() {} };
    const ctx = this.ctx;
    const voice = this._voice(midi, ctx.currentTime, 12, Math.max(0.05, Math.min(1, vel)), { hold: true, release });
    return voice || { release() {} };
  }

  /** 화음을 동시에 (여러 음) */
  holdChord(midis, opts = {}) {
    const handles = (midis || []).map((m) => this.hold(m, opts));
    return {
      release(rel) {
        handles.forEach((h) => { try { h.release(rel); } catch (e) {} });
      },
    };
  }

  chord(midis, opts = {}) {
    (midis || []).forEach((m) => this.play(m, opts));
  }

  _voice(midi, when, dur, vel, opts = {}) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const held = !!opts.hold;
    const releaseSec = Math.max(0.06, opts.release ?? 0.22);

    const out = ctx.createGain();
    out.gain.value = 1;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = 0.5;
    filt.frequency.setValueAtTime(Math.min(11000, 2600 + f * 7), when);
    filt.frequency.exponentialRampToValueAtTime(Math.max(700, Math.min(4200, f * 6)), when + 0.55);
    filt.connect(out);
    out.connect(this.dry);
    out.connect(this.wet);

    // 배음 구성 (1배음 기본, 위로 갈수록 약하고 빨리 사라짐)
    const amps = [1, 0.46, 0.27, 0.16, 0.10, 0.06, 0.035];
    const decayScale = [1, 0.86, 0.72, 0.6, 0.5, 0.42, 0.35];
    const total = held ? 12 : Math.min(3.4, Math.max(0.28, dur * 1.05));
    const oscs = [];
    const gains = [];
    const basePeak = 0.125 * vel;

    for (let i = 0; i < amps.length; i++) {
      const partial = i + 1;
      const hf = f * partial;
      if (hf > 15000) break;
      const g = ctx.createGain();
      g.connect(filt);
      gains.push(g);
      const peak = basePeak * amps[i] * (partial === 1 ? 1 : 0.95);
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + 0.006);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.30), when + Math.min(0.30, total * 0.35));
      const end = held
        ? when + total
        : when + total * decayScale[i];
      if (held) {
        // 누르고 있는 동안: 아주 천천히 줄어들며 계속 울려요
        g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.20), when + total);
      } else {
        g.gain.exponentialRampToValueAtTime(0.0001, end);
      }
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = hf;
      o.detune.value = (i % 2 === 0 ? 1 : -1) * (1.2 + i * 0.4); // 살짝 어긋난 현의 느낌
      o.connect(g);
      o.start(when);
      o.stop(held ? when + total + 0.2 : end + 0.06);
      oscs.push(o);
    }

    // 해머 어택: 짧은 대역 노이즈
    if (this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(5200, Math.max(500, f * 3));
      bp.Q.value = 0.8;
      const ng = ctx.createGain();
      const nv = 0.045 * vel;
      ng.gain.setValueAtTime(0.0001, when);
      ng.gain.linearRampToValueAtTime(nv, when + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.055);
      src.connect(bp); bp.connect(ng); ng.connect(out);
      src.start(when, Math.random() * 0.4, 0.08);
    }

    const voice = { oscs, out, filt, gains, stopAt: when + total, released: false };
    this.voices.add(voice);
    const cleanup = () => {
      this.voices.delete(voice);
      try { out.disconnect(); } catch (e) {}
    };
    this._later(cleanup, (voice.stopAt - ctx.currentTime) * 1000 + 260);

    if (!held) return voice;

    voice.release = (rel = releaseSec) => {
      if (voice.released) return;
      voice.released = true;
      const now = ctx.currentTime;
      const sec = Math.max(0.05, rel);
      gains.forEach((g) => {
        try {
          if (typeof g.gain.cancelAndHoldAtTime === 'function') g.gain.cancelAndHoldAtTime(now);
          else { g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(0.0001, now); }
          g.gain.exponentialRampToValueAtTime(0.0001, now + sec);
        } catch (e) { /* 무시 */ }
      });
      oscs.forEach((o) => { try { o.stop(now + sec + 0.06); } catch (e) {} });
      this._later(() => {
        if (this.voices.has(voice)) cleanup();
      }, (sec + 0.25) * 1000);
    };
    return voice;
  }

  /** 리듬 클릭 (메트로놈) */
  click(at, strong = false, vel = 0.9) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, at ?? ctx.currentTime);
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(strong ? 1400 : 1000, when);
    o.frequency.exponentialRampToValueAtTime(strong ? 900 : 700, when + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime((strong ? 0.22 : 0.13) * vel, when + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    o.connect(g); g.connect(this.dry); g.connect(this.wet);
    o.start(when); o.stop(when + 0.12);
  }

  /** 손뼉 소리 */
  clap(at, vel = 0.9) {
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, at ?? ctx.currentTime);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.28 * vel, when + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
    src.connect(bp); bp.connect(g); g.connect(this.dry); g.connect(this.wet);
    src.start(when, 0.1, 0.2);
  }

  /**
   * 음 순서 재생
   * steps: [{ midi } | { midis } | { rest: true }, beats]
   */
  sequence(steps, { bpm = 90, onStep, onEnd, lead = 0.14, swingRestScale = 1 } = {}) {
    if (!this.ctx) return -1;
    const ctx = this.ctx;
    const spb = 60 / bpm;
    const t0 = ctx.currentTime + lead;
    const id = ++this._seq;
    let t = 0;
    let lastEnd = 0;

    steps.forEach((s, i) => {
      const beats = Math.max(0.0625, s.beats ?? 1);
      const at = t0 + t;
      if (s.midi != null || s.midis) {
        const midis = s.midis || [s.midi];
        const dur = Math.max(0.1, beats * spb * (s.gate ?? 0.94));
        midis.forEach((m) => this.play(m, { at, dur, vel: s.vel ?? 0.8 }));
        if (onStep) {
          this._later(() => {
            if (id !== this._seq) return;
            onStep(i, s, at);
          }, (at - ctx.currentTime) * 1000);
        }
      } else if (onStep) {
        this._later(() => {
          if (id !== this._seq) return;
          onStep(i, s, at);
        }, (at - ctx.currentTime) * 1000);
      }
      t += beats * spb * (s.rest ? swingRestScale : 1);
      lastEnd = t;
    });

    if (onEnd) {
      this._later(() => {
        if (id !== this._seq) return;
        onEnd();
      }, (t0 + lastEnd - ctx.currentTime) * 1000 + 60);
    }
    return id;
  }

  /**
   * 리듬 재생 (3주차): 메트로놈 · 박자 애니메이션 · 음표 재생을 한 타임라인에 맞춰요.
   * 쉼표(rest)에는 소리를 내지 않지만 클릭과 박 콜백은 계속 진행됩니다.
   * events: [{ at(박), beats, midi|midis, rest, vel, gate, valueId }]
   */
  playRhythm({
    events = [], measures = 1, beatsPerMeasure = 4, bpm = 76,
    subdivision = 1, click = true, clapOn = false, countIn = 0,
    onBeat, onEvent, onEnd, lead = 0.28,
  } = {}) {
    if (!this.ctx) return { totalBeats: 0, stop() {} };
    const ctx = this.ctx;
    const spb = 60 / bpm;
    const totalBeats = measures * beatsPerMeasure;
    const id = ++this._seq;
    const t0 = ctx.currentTime + lead;
    const start = t0 + countIn * spb;

    const beatAt = (b) => start + b * spb;

    for (let c = 0; c < countIn; c++) {
      const at = t0 + c * spb;
      if (click) this.click(at, c === 0);
      this._later(() => {
        if (id !== this._seq) return;
        if (onBeat) onBeat(-1, countIn - 1 - c, c === 0);
      }, (at - ctx.currentTime) * 1000);
    }

    for (let b = 0; b < totalBeats; b++) {
      const at = beatAt(b);
      const strong = b % beatsPerMeasure === 0;
      if (click) this.click(at, strong);
      if (clapOn) this.clap(at, strong ? 0.9 : 0.6);
      if (click && subdivision >= 2) this.click(at + spb * 0.5, false, 0.34);
      this._later(() => {
        if (id !== this._seq) return;
        if (onBeat) onBeat(b, b % beatsPerMeasure, strong);
      }, (at - ctx.currentTime) * 1000);
    }

    events.forEach((ev, i) => {
      const at = beatAt(Math.max(0, ev.at || 0));
      if (!ev.rest) {
        const midis = ev.midis || (ev.midi != null ? [ev.midi] : []);
        const dur = Math.max(0.09, (ev.beats || 1) * spb * (ev.gate ?? 0.92));
        midis.forEach((m) => this.play(m, { at, dur, vel: ev.vel ?? 0.78 }));
      }
      this._later(() => {
        if (id !== this._seq) return;
        if (onEvent) onEvent(ev, i);
      }, (at - ctx.currentTime) * 1000);
    });

    const endAt = start + totalBeats * spb;
    this._later(() => {
      if (id !== this._seq) return;
      if (onEnd) onEnd();
    }, (endAt - ctx.currentTime) * 1000 + 140);

    return {
      id, spb, totalBeats,
      stop() { if (id === this._seq) this._seq++; },
    };
  }

  /** 메트로놈 시작. 반환값: 정지 함수 */
  startMetronome({ bpm = 72, beats = 4, clapOn = false, onBeat } = {}) {
    this.unlock();
    if (!this.ctx) return () => {};
    const ctx = this.ctx;
    const spb = 60 / bpm;
    let next = ctx.currentTime + 0.18;
    let beat = 0;
    let stopped = false;

    const tick = () => {
      while (next < ctx.currentTime + 0.3) {
        const strong = beat % beats === 0;
        this.click(next, strong);
        if (clapOn) this.clap(next, strong ? 0.95 : 0.7);
        const b = beat, at = next;
        this._later(() => {
          if (stopped) return;
          if (onBeat) onBeat(b % beats, strong);
        }, Math.max(0, (at - ctx.currentTime) * 1000));
        next += spb;
        beat++;
      }
    };
    tick();
    const iv = setInterval(tick, 90);
    this.intervals.add(iv);
    return () => {
      stopped = true;
      clearInterval(iv);
      this.intervals.delete(iv);
    };
  }

  stopAll() {
    this._seq++;
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    this.intervals.forEach((i) => clearInterval(i));
    this.intervals.clear();
    if (this.ctx) {
      const now = this.ctx.currentTime;
      this.voices.forEach((v) => {
        v.oscs.forEach((o) => { try { o.stop(now); } catch (e) {} });
        try { v.out.disconnect(); } catch (e) {}
      });
      this.voices.clear();
    }
  }
}

export const audio = new AudioEngine();
