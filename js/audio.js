/* ============================================================
   audio.js — 피아노 소리 엔진
   · 기본: 실제 어쿠스틱 그랜드 피아노 녹음 샘플(audio/*.mp3, 3반음 간격)
     — 사이 반음은 playbackRate 보간
   · 기본 상태는 '잔향 없음'입니다. 손을 떼면 댐퍼가 닿은 것처럼 바로 끊기고
     (짧은 릴리스), 공간 울림(리버브)도 꺼져 있어요.
     서스테인(setSustain(true))을 켜면 페달을 밟은 것처럼 길게 울리고
     홀 리버브가 함께 살아납니다.
   · 음색 선택: 그랜드 피아노(샘플) / 따뜻한 업라이트(합성) / 부드러운 일렉트릭(FM)
   · 샘플을 아직 못 읽었거나 실패하면 합성음으로 자연스럽게 대체합니다.
   샘플 출처: Salamander Grand Piano (Alexander Holm, CC BY 3.0) — audio/LICENSES.txt
   ============================================================ */

const A4 = 440;

/* ---------- 소리 길이 기준값 ---------- */
/* 기본(서스테인 꺼짐): 손을 떼면 클릭 노이즈만 피할 만큼만 짧게 끊습니다. */
const RELEASE_DAMPED = 0.09;   // 초
/* 서스테인 켜짐: 페달을 밟은 것처럼 자연스럽게 길게 남깁니다. */
const RELEASE_SUSTAIN = 1.35;  // 초
/* 리버브(공간 울림) 세기 — 기본은 0, 서스테인을 켜면 홀 울림이 살아납니다. */
const WET_SUSTAIN = 0.18;
const WET_OFF = 0;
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

/* 샘플 목록 — C3부터 F#5까지 3반음 간격(11개) */
export const PIANO_SAMPLES = [
  { midi: 48, file: 'C3.mp3' },
  { midi: 51, file: 'Ds3.mp3' },
  { midi: 54, file: 'Fs3.mp3' },
  { midi: 57, file: 'A3.mp3' },
  { midi: 60, file: 'C4.mp3' },
  { midi: 63, file: 'Ds4.mp3' },
  { midi: 66, file: 'Fs4.mp3' },
  { midi: 69, file: 'A4.mp3' },
  { midi: 72, file: 'C5.mp3' },
  { midi: 75, file: 'Ds5.mp3' },
  { midi: 78, file: 'Fs5.mp3' },
];

export const TIMBRES = [
  { id: 'grand', label: '그랜드 피아노', short: '그랜드', desc: '실제 콘서트 그랜드 피아노 녹음' },
  { id: 'upright', label: '따뜻한 업라이트', short: '업라이트', desc: '조금 더 둥글고 따뜻한 소리' },
  { id: 'electric', label: '부드러운 일렉트릭', short: '일렉트릭', desc: '맑고 부드러운 전자 피아노' },
];

function makeNoiseBuffer(ctx, seconds = 1) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function makeReverbIR(ctx, seconds = 1.9, decay = 3.4) {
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
    this.timbre = 'grand';
    this.sustain = false;       // 기본: 잔향 없음, 손 떼면 바로 끊김
    this.samples = [];          // [{ midi, buffer }]
    this.samplesLoading = false;
    this.samplesLoaded = false;
    this.samplesError = null;
    this._samplePromise = null;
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
    master.gain.value = 0.92;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -17;
    comp.knee.value = 24;
    comp.ratio.value = 3;
    comp.attack.value = 0.004;
    comp.release.value = 0.28;
    master.connect(comp);
    comp.connect(ctx.destination);

    const dry = ctx.createGain();
    dry.gain.value = 1;
    dry.connect(master);

    const conv = ctx.createConvolver();
    conv.buffer = makeReverbIR(ctx);
    const wet = ctx.createGain();
    wet.gain.value = this.sustain ? WET_SUSTAIN : WET_OFF;
    dry.connect(conv);
    conv.connect(wet);
    wet.connect(master);

    this.master = master;
    this.dry = dry;
    this.wet = wet;
    this.noiseBuf = makeNoiseBuffer(ctx);

    this._loadSamples();
  }

  /* ---------- 실제 그랜드 피아노 샘플 ---------- */
  _loadSamples() {
    if (this._samplePromise) return this._samplePromise;
    if (!this.ctx) return Promise.resolve([]); // unlock 전에는 아직 디코딩할 수 없어요
    this.samplesLoading = true;
    const base = new URL('audio/', document.baseURI).href;
    const jobs = PIANO_SAMPLES.map(async (s) => {
      const res = await fetch(base + s.file, { cache: 'force-cache' });
      if (!res.ok) throw new Error(`sample ${s.file}: HTTP ${res.status}`);
      const bin = await res.arrayBuffer();
      const buf = await new Promise((resolve, reject) => {
        // Safari는 callback 형태만 지원하는 경우가 있어 둘 다 처리
        const p = this.ctx.decodeAudioData(bin, resolve, reject);
        if (p && typeof p.then === 'function') p.then(resolve, reject);
      });
      return { midi: s.midi, buffer: buf };
    });
    this._samplePromise = Promise.all(jobs).then((list) => {
      this.samples = list.sort((a, b) => a.midi - b.midi);
      this.samplesLoaded = true;
      this.samplesLoading = false;
      return this.samples;
    }).catch((err) => {
      this.samplesError = String(err && err.message ? err.message : err);
      this.samplesLoading = false;
      this._samplePromise = null; // 다음 기회에 다시 시도
      return [];
    });
    return this._samplePromise;
  }

  async ensureSamples() {
    this.build();
    if (!this.ctx) return [];
    await this.unlock();
    return this._samplePromise || this._loadSamples();
  }

  setTimbre(id) {
    if (!TIMBRES.some((t) => t.id === id)) return;
    this.timbre = id;
    this.stopAll();
    if (id === 'grand' && this.ctx) this._loadSamples();
  }

  /**
   * 서스테인(페달) 켜기/끄기
   * · 켜면: 홀 리버브가 서서히 살아나고, 손을 떼도 음이 1.2~1.5초쯤 길게 남습니다.
   * · 끄면: 공간 울림을 바로 0으로 내리고, 아직 울리는 여운도 짧게 정리합니다.
   */
  setSustain(enabled) {
    const on = !!enabled;
    const changed = on !== this.sustain;
    this.sustain = on;
    if (!this.ctx || !this.wet) return this.sustain;
    const now = this.ctx.currentTime;
    const g = this.wet.gain;
    try {
      if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(now);
      else g.cancelScheduledValues(now);
      /* 끌 때는 곧바로(0.02초) 0으로, 켤 때는 0.15초에 걸쳐 부드럽게 */
      g.setTargetAtTime(on ? WET_SUSTAIN : WET_OFF, now, on ? 0.06 : 0.008);
    } catch (e) {}
    if (!on && changed) this._dampRing(RELEASE_DAMPED);
    return this.sustain;
  }

  /** 서스테인을 끌 때 아직 울리던 여운만 짧게 정리합니다(누르고 있는 건반은 그대로). */
  _dampRing(sec = RELEASE_DAMPED) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const stopAt = now + sec + 0.06;
    this.voices.forEach((v) => {
      if (v.held && !v.released) return;
      if (v.damped) return;
      v.damped = true;
      const nodes = (v.gains && v.gains.length) ? v.gains : (v.out ? [v.out] : []);
      nodes.forEach((n) => {
        try {
          if (typeof n.gain.cancelAndHoldAtTime === 'function') n.gain.cancelAndHoldAtTime(now);
          else n.gain.cancelScheduledValues(now);
          n.gain.setTargetAtTime(0.0001, now, Math.max(0.008, sec / 3.5));
        } catch (e) {}
      });
      if (v.src) { try { v.src.stop(stopAt); } catch (e) {} }
      if (v.oscs) v.oscs.forEach((o) => { try { o.stop(stopAt); } catch (e) {} });
    });
  }

  sampleStatus() {
    return {
      loaded: this.samplesLoaded,
      count: this.samples.length,
      total: PIANO_SAMPLES.length,
      loading: this.samplesLoading,
      error: this.samplesError,
      timbre: this.timbre,
    };
  }

  nearestSample(midi) {
    if (!this.samples.length) return null;
    let best = this.samples[0];
    let dist = Infinity;
    this.samples.forEach((s) => {
      const d = Math.abs(s.midi - midi);
      if (d < dist) { dist = d; best = s; }
    });
    return best;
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
   * 건반을 누르고 있는 동안 소리 유지
   * 실제 피아노처럼 어택 뒤 자연스럽게 줄어들고, 떼면 댐퍼가 닿습니다.
   * · 기본: 떼는 즉시 짧게 끊김(RELEASE_DAMPED)
   * · 서스테인: 페달을 밟은 것처럼 길게 남음(RELEASE_SUSTAIN)
   */
  hold(midi, { vel = 0.82, release = null } = {}) {
    if (!this.ctx) return { release() {} };
    const ctx = this.ctx;
    const rel = release == null ? (this.sustain ? RELEASE_SUSTAIN : RELEASE_DAMPED) : release;
    const voice = this._voice(midi, ctx.currentTime, 12, Math.max(0.05, Math.min(1, vel)), { hold: true, release: rel });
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

  _track(voice, endAt, extraMs = 300) {
    this.voices.add(voice);
    const cleanup = () => {
      this.voices.delete(voice);
      try { voice.out.disconnect(); } catch (e) {}
    };
    this._later(cleanup, Math.max(0, (endAt - this.ctx.currentTime) * 1000) + extraMs);
    return voice;
  }

  _voice(midi, when, dur, vel, opts = {}) {
    const synth = this.timbre === 'upright' ? 'upright' : this.timbre === 'electric' ? 'electric' : 'grand';
    if (synth === 'grand') {
      const sample = this.nearestSample(midi);
      if (sample) return this._sampleVoice(midi, sample, when, dur, vel, opts);
      return this._synthVoice('upright', midi, when, dur, vel, opts, 0.86);
    }
    return this._synthVoice(synth, midi, when, dur, vel, opts);
  }

  /** 실제 그랜드 피아노 샘플 재생 (playbackRate 보간) */
  _sampleVoice(midi, sample, when, dur, vel, opts = {}) {
    const ctx = this.ctx;
    const held = !!opts.hold;
    const sustain = !!this.sustain;
    const releaseSec = Math.max(0.05, opts.release ?? (sustain ? RELEASE_SUSTAIN : RELEASE_DAMPED));
    const rate = midiToFreq(midi) / midiToFreq(sample.midi);
    const bufDur = sample.buffer.duration / rate;
    const out = ctx.createGain();
    const peak = 0.52 * Math.pow(vel, 1.35);

    /* 멈추는 시점과 마지막 페이드 길이
       · 서스테인 꺼짐: 음 길이 + 아주 짧은 여운(0.10~0.35초) 뒤 깔끔하게 끊김
       · 서스테인 켜짐: 음 길이 + 1.35초까지 자연스럽게 남음 */
    const ring = sustain ? RELEASE_SUSTAIN : Math.min(0.35, Math.max(0.10, dur * 0.3));
    const fadeSec = sustain ? 0.9 : 0.08;
    const stopAt = held
      ? when + Math.min(9, bufDur)
      : Math.min(when + dur + ring + 0.03, when + bufDur);
    const fadeStart = Math.max(when + 0.05, stopAt - fadeSec);

    out.gain.setValueAtTime(0.0001, when);
    out.gain.linearRampToValueAtTime(peak, when + 0.006);
    // 자연스러운 감쇠: 처음 1.1초에 조금 줄고, 이후 천천히
    out.gain.setTargetAtTime(peak * 0.66, when + 0.02, 0.32);
    if (when + 1.1 < fadeStart) out.gain.setTargetAtTime(peak * 0.34, when + 1.1, 1.6);
    if (!held) out.gain.setTargetAtTime(0.0001, fadeStart, Math.max(0.01, fadeSec / 3.5));

    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = Math.min(13000, 4800 + midiToFreq(midi) * 6);
    body.Q.value = 0.35;
    const air = ctx.createBiquadFilter();
    air.type = 'highpass';
    air.frequency.value = 32;

    out.connect(body);
    body.connect(air);
    air.connect(this.dry);
    air.connect(this.wet);

    const src = ctx.createBufferSource();
    src.buffer = sample.buffer;
    src.playbackRate.value = rate;
    src.connect(out);
    const playLen = Math.min(sample.buffer.duration, held ? 8 : Math.max(dur + ring, 0.1) + 0.05);
    src.start(when, 0, playLen);
    try { src.stop(stopAt + 0.05); } catch (e) {}

    const voice = { kind: 'sample', src, out, stopAt, released: false, held, damped: false };
    this._track(voice, stopAt, 420);

    if (!held) return voice;
    voice.release = (rel = releaseSec) => {
      if (voice.released) return;
      voice.released = true;
      const now = ctx.currentTime;
      const sec = Math.max(0.05, rel);
      /* 짧은 릴리스(0.09초)는 거의 즉시, 서스테인(1.35초)은 페달처럼 완만하게 */
      const tau = Math.max(0.02, sec * 0.55);
      try {
        if (typeof out.gain.cancelAndHoldAtTime === 'function') out.gain.cancelAndHoldAtTime(now);
        else out.gain.cancelScheduledValues(now);
        out.gain.setTargetAtTime(0.0001, now, tau);
      } catch (e) {}
      const tail = sec * 2 + 0.06;
      try { src.stop(now + tail); } catch (e) {}
      this._later(() => {
        if (this.voices.has(voice)) {
          this.voices.delete(voice);
          try { out.disconnect(); } catch (e) {}
        }
      }, tail * 1000 + 220);
    };
    return voice;
  }

  /** 합성 피아노 (업라이트·일렉트릭) — 그랜드 샘플을 못 읽을 때의 대체음도 여기 */
  _synthVoice(kind, midi, when, dur, vel, opts = {}, gainScale = 1) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const held = !!opts.hold;
    const sustain = !!this.sustain;
    const releaseSec = Math.max(0.05, opts.release ?? (sustain ? RELEASE_SUSTAIN : RELEASE_DAMPED));
    const electric = kind === 'electric';

    const out = ctx.createGain();
    out.gain.value = 1;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.Q.value = electric ? 0.2 : 0.55;
    filt.frequency.setValueAtTime(electric ? 4200 : Math.min(9000, 2200 + f * 6), when);
    filt.frequency.exponentialRampToValueAtTime(electric ? 2600 : Math.max(700, Math.min(3600, f * 5)), when + 0.6);
    filt.connect(out);
    out.connect(this.dry);
    out.connect(this.wet);

    /* 서스테인을 켜면 합성음도 여운을 조금 더 길게 남깁니다. */
    const total = held ? 12 : Math.min(sustain ? 4.6 : 3.2, Math.max(0.3, dur * 1.05) + (sustain ? RELEASE_SUSTAIN : 0));
    const oscs = [];
    const gains = [];
    const basePeak = (electric ? 0.115 : 0.12) * vel * gainScale;

    if (electric) {
      // 2-operator FM: 맑고 부드러운 전자 피아노
      const carrier = ctx.createOscillator();
      carrier.type = 'sine';
      carrier.frequency.value = f;
      const mod = ctx.createOscillator();
      mod.type = 'sine';
      mod.frequency.value = f * 2.002;
      const modGain = ctx.createGain();
      modGain.gain.setValueAtTime(f * 1.15, when);
      modGain.gain.exponentialRampToValueAtTime(f * 0.12, when + 0.5);
      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(basePeak, when + 0.008);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, basePeak * 0.35), when + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, when + total);
      carrier.connect(g);
      g.connect(filt);
      carrier.start(when); carrier.stop(when + total + 0.1);
      mod.start(when); mod.stop(when + total + 0.1);
      oscs.push(carrier, mod);
      gains.push(g);
    } else {
      // 업라이트: 배음 + 살짝 어긋난 현 + 해머 노이즈
      const amps = [1, 0.42, 0.2, 0.1, 0.05];
      amps.forEach((a, i) => {
        const partial = i + 1;
        if (f * partial > 12000) return;
        const g = ctx.createGain();
        g.connect(filt);
        gains.push(g);
        const peak = basePeak * a;
        g.gain.setValueAtTime(0.0001, when);
        g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), when + 0.007);
        if (held) {
          g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak * 0.22), when + total * 0.6);
          g.gain.exponentialRampToValueAtTime(0.0001, when + total);
        } else {
          g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.16, total * (1 - i * 0.13)));
        }
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f * partial;
        o.detune.value = (i % 2 === 0 ? 1 : -1) * (1 + i * 0.5);
        o.connect(g);
        o.start(when);
        o.stop(when + total + 0.15);
        oscs.push(o);
      });
    }

    if (this.noiseBuf && !electric) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(4800, Math.max(500, f * 2.6));
      bp.Q.value = 0.9;
      const ng = ctx.createGain();
      const nv = 0.035 * vel;
      ng.gain.setValueAtTime(0.0001, when);
      ng.gain.linearRampToValueAtTime(nv, when + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
      src.connect(bp); bp.connect(ng); ng.connect(out);
      src.start(when, Math.random() * 0.4, 0.07);
    }

    const voice = { kind, oscs, out, filt, gains, stopAt: when + total, released: false, held, damped: false };
    this._track(voice, voice.stopAt, 300);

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
          g.gain.setTargetAtTime(0.0001, now, Math.max(0.02, sec * 0.5));
        } catch (e) {}
      });
      const tail = sec * 2 + 0.1;
      oscs.forEach((o) => { try { o.stop(now + tail); } catch (e) {} });
      this._later(() => {
        if (this.voices.has(voice)) {
          this.voices.delete(voice);
          try { out.disconnect(); } catch (e) {}
        }
      }, tail * 1000 + 220);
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
    o.frequency.setValueAtTime(strong ? 1500 : 1050, when);
    o.frequency.exponentialRampToValueAtTime(strong ? 950 : 720, when + 0.05);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime((strong ? 0.2 : 0.12) * vel, when + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.09);
    o.connect(g); g.connect(this.dry); g.connect(this.wet);
    o.start(when); o.stop(when + 0.12);
  }

  /** 손뼉 소리 */
  clap(at, vel = 0.9) {
    if (!this.ctx || !this.noiseBuf) return;
    const ctx = this.ctx;
    const when = Math.max(ctx.currentTime, at ?? ctx.currentTime);
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 1500; bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.26 * vel, when + 0.004);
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
   * 리듬 재생: 메트로놈 · 박자 애니메이션 · 음표 재생을 한 타임라인에 맞춰요.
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
      if (click && subdivision >= 2) this.click(at + spb * 0.5, false, 0.3);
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
        if (v.src) { try { v.src.stop(now); } catch (e) {} }
        if (v.oscs) v.oscs.forEach((o) => { try { o.stop(now); } catch (e) {} });
        try { v.out.disconnect(); } catch (e) {}
      });
      this.voices.clear();
    }
  }
}

export const audio = new AudioEngine();
