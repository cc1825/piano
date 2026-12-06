/* ============================================================
   store.js — localStorage 진행 기록
   주차/콘텐츠를 추가해도 기존 기록이 유지되도록 day/step id 기준으로 저장
   ============================================================ */

const KEY = 'piano-first-steps:v1';

const EMPTY = () => ({
  version: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  name: '',
  settings: { noteStyle: 'ko', showGroups: false, octave: 4, weekIndex: 0, timbre: 'grand' },
  progress: {},        // { 'w1-d1': { stepsDone:[], currentStep:0, startedAt, completedAt } }
  practices: [],       // [{ key, dayId, stepId, text, at }]
  compositions: [],    // [{ id, title, notes:[{midi,beats,rest}], dayId, at }]
  reflections: [],     // [{ dayId, question, answer, at }]
  achievements: [],    // [{ id, title, icon, dayId, at }]
});

function safeParse(raw) {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== 'object') return null;
    return v;
  } catch (e) {
    return null;
  }
}

class Store {
  constructor() {
    this.data = this._load();
    this._listeners = new Set();
    this._saveTimer = null;
  }

  _load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    const parsed = safeParse(raw);
    if (!parsed) return EMPTY();
    const base = EMPTY();
    return {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      progress: parsed.progress || {},
      practices: Array.isArray(parsed.practices) ? parsed.practices : [],
      compositions: Array.isArray(parsed.compositions) ? parsed.compositions : [],
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : [],
      achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
    };
  }

  save() {
    this.data.updatedAt = new Date().toISOString();
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._flush(), 120);
  }

  _flush() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) {}
    this._emit();
  }

  flushNow() {
    if (this._saveTimer) { clearTimeout(this._saveTimer); this._saveTimer = null; }
    this._flush();
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _emit() {
    this._listeners.forEach((fn) => { try { fn(this.data); } catch (e) {} });
  }

  /* ---------- 설정 ---------- */
  get name() { return this.data.name || ''; }
  setName(name) {
    this.data.name = (name || '').trim().slice(0, 16);
    this.save();
  }
  get settings() { return this.data.settings; }
  setSetting(k, v) {
    this.data.settings[k] = v;
    this.save();
  }

  /* ---------- 진행 ---------- */
  dayState(dayId) {
    const p = this.data.progress[dayId];
    return p || { stepsDone: [], currentStep: 0, startedAt: null, completedAt: null };
  }

  startDay(dayId) {
    const p = this.data.progress[dayId];
    if (!p) {
      this.data.progress[dayId] = { stepsDone: [], currentStep: 0, startedAt: new Date().toISOString(), completedAt: null };
      this.save();
    } else if (!p.startedAt) {
      p.startedAt = new Date().toISOString();
      this.save();
    }
  }

  setCurrentStep(dayId, index) {
    const p = this.dayState(dayId);
    p.currentStep = index;
    if (!p.startedAt) p.startedAt = new Date().toISOString();
    this.data.progress[dayId] = p;
    this.save();
  }

  markStepDone(dayId, index) {
    const p = this.dayState(dayId);
    if (!p.stepsDone.includes(index)) p.stepsDone.push(index);
    p.currentStep = Math.max(p.currentStep || 0, index);
    if (!p.startedAt) p.startedAt = new Date().toISOString();
    this.data.progress[dayId] = p;
    this.save();
  }

  isDayComplete(dayId) {
    return !!this.dayState(dayId).completedAt;
  }

  completeDay(dayId, totalSteps) {
    const p = this.dayState(dayId);
    if (!p.completedAt) p.completedAt = new Date().toISOString();
    for (let i = 0; i < totalSteps; i++) if (!p.stepsDone.includes(i)) p.stepsDone.push(i);
    this.data.progress[dayId] = p;
    this.save();
    return p.completedAt;
  }

  completedCount(week) {
    return week.days.filter((d) => this.isDayComplete(d.id)).length;
  }

  nextDay(week) {
    return week.days.find((d) => !this.isDayComplete(d.id)) || null;
  }

  dayInProgress(week) {
    return week.days.find((d) => {
      const p = this.dayState(d.id);
      return !p.completedAt && (p.stepsDone.length > 0 || p.startedAt);
    }) || null;
  }

  /* ---------- 기록 ---------- */
  addPractice(dayId, stepId, text) {
    const key = `${dayId}:${stepId}`;
    if (this.data.practices.some((p) => p.key === key)) return;
    this.data.practices.push({ key, dayId, stepId, text, at: new Date().toISOString() });
    this.save();
  }

  practiceFor(dayId, stepId) {
    return this.data.practices.find((p) => p.key === `${dayId}:${stepId}`) || null;
  }

  addComposition({ title, notes, dayId = null, source = 'composer', bpm = null, meter = null, drawing = null, kind = null }) {
    const comp = {
      id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: (title || '').trim() || '이름 없는 곡',
      notes: notes.map((n) => ({
        midi: n.midi ?? null,
        midis: Array.isArray(n.midis) ? n.midis.slice() : null,
        beats: n.beats ?? 1,
        rest: !!n.rest,
      })),
      dayId,
      source,
      bpm,
      meter,
      drawing: drawing || null,
      kind: kind || null,
      at: new Date().toISOString(),
    };
    this.data.compositions.unshift(comp);
    this.save();
    return comp;
  }

  updateComposition(id, patch = {}) {
    const comp = this.data.compositions.find((c) => c.id === id);
    if (!comp) return null;
    if (typeof patch.title === 'string') comp.title = patch.title.trim() || comp.title;
    if (Array.isArray(patch.notes)) {
      comp.notes = patch.notes.map((n) => ({
        midi: n.midi ?? null,
        midis: Array.isArray(n.midis) ? n.midis.slice() : null,
        beats: n.beats ?? 1,
        rest: !!n.rest,
      }));
    }
    if (typeof patch.drawing === 'string') comp.drawing = patch.drawing;
    if (patch.bpm != null) comp.bpm = patch.bpm;
    if (patch.meter != null) comp.meter = patch.meter;
    if (patch.kind != null) comp.kind = patch.kind;
    comp.at = new Date().toISOString();
    this.save();
    return comp;
  }

  /** 같은 날·같은 종류의 기록은 새로 만들지 않고 갱신 (id가 있으면 그 항목) */
  upsertComposition({ id = null, dayId = null, source = 'composer', title, notes, bpm = null, meter = null, drawing = null, kind = null }) {
    if (id) {
      const updated = this.updateComposition(id, { title, notes, bpm, meter, drawing, kind });
      if (updated) return updated;
    }
    const existing = dayId
      ? this.data.compositions.find((c) => c.dayId === dayId && c.source === source)
      : null;
    if (existing) {
      return this.updateComposition(existing.id, { title, notes, bpm, meter, drawing, kind });
    }
    return this.addComposition({ title, notes, dayId, source, bpm, meter, drawing, kind });
  }

  deleteComposition(id) {
    this.data.compositions = this.data.compositions.filter((c) => c.id !== id);
    this.save();
  }

  get compositions() { return this.data.compositions; }

  saveReflection(dayId, question, answer) {
    const a = (answer || '').trim();
    this.data.reflections = this.data.reflections.filter((r) => r.dayId !== dayId);
    if (a) this.data.reflections.unshift({ dayId, question, answer: a, at: new Date().toISOString() });
    this.save();
  }

  reflectionFor(dayId) {
    return this.data.reflections.find((r) => r.dayId === dayId) || null;
  }

  /** 한 수업에서 여러 질문에 답할 때 (Day 28) — qid 별로 저장 */
  saveReflectionEntry(dayId, qid, question, answer) {
    const key = qid ? `${dayId}#${qid}` : dayId;
    const a = (answer || '').trim();
    this.data.reflections = this.data.reflections.filter((r) => r.dayId !== key);
    if (a) this.data.reflections.unshift({ dayId: key, qid: qid || null, question, answer: a, at: new Date().toISOString() });
    this.save();
  }

  reflectionsFor(dayId) {
    return this.data.reflections.filter((r) => r.dayId === dayId || r.dayId.startsWith(dayId + '#'));
  }

  get reflections() { return this.data.reflections; }

  award(achievement) {
    if (!achievement || !achievement.id) return false;
    if (this.data.achievements.some((a) => a.id === achievement.id)) return false;
    this.data.achievements.push({ ...achievement, at: new Date().toISOString() });
    this.save();
    return true;
  }

  get achievements() { return this.data.achievements; }

  learnedConcepts(week) {
    const out = [];
    week.days.forEach((d) => {
      if (this.isDayComplete(d.id) && Array.isArray(d.concepts)) {
        d.concepts.forEach((c) => { if (!out.includes(c)) out.push(c); });
      }
    });
    return out;
  }

  stats(week) {
    return {
      daysDone: this.completedCount(week),
      daysTotal: week.days.length,
      practices: this.data.practices.length,
      songs: this.data.compositions.length,
      concepts: this.learnedConcepts(week).length,
    };
  }
}

export const store = new Store();
