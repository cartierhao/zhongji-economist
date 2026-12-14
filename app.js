/* ============================================================
   中级经济师 · 通关学习系统
   Vanilla JS single-page app, localStorage persistence
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- Data assembly ---------------- */
  const SUBJECTS = { jj: window.JJ_DATA.subject, gs: window.GS_DATA.subject };
  const PARTS = window.JJ_DATA.parts.concat(window.GS_DATA.parts);
  const CHAPTERS = [];
  PARTS.forEach(function (p) {
    p.chapters.forEach(function (c) {
      c.subject = p.id.charAt(0) === 'j' ? 'jj' : 'gs';
      c.partId = p.id;
      c.partName = p.name.replace(/^第[一二三四五六七八九十]+部分\s*/, '');
      CHAPTERS.push(c);
    });
  });
  const CH = {};
  CHAPTERS.forEach(function (c) { CH[c.id] = c; });

  const ORDER = [];
  function range(subject, from, to) {
    for (let i = from; i <= to; i++) ORDER.push(subject + '-' + i);
  }
  range('jj', 1, 10);
  range('gs', 1, 2);
  range('jj', 11, 17);
  range('gs', 3, 4);
  range('jj', 18, 22);
  range('gs', 5, 7);
  range('jj', 23, 27);
  range('gs', 8, 9);
  range('jj', 28, 32);
  range('gs', 10, 11);
  range('jj', 33, 37);

  const QUESTIONS = window.QUIZ_DATA;
  const QMAP = {};
  QUESTIONS.forEach(function (q) { QMAP[q.id] = q; });
  function questionsOf(chId) {
    return QUESTIONS.filter(function (q) { return q.ch === chId; });
  }

  /* ---------------- Utilities ---------------- */
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const pad2 = function (n) { return String(n).padStart(2, '0'); };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function todayStr() {
    const d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseYmd(s) {
    const a = String(s).split('-').map(Number);
    return new Date(a[0], a[1] - 1, a[2]);
  }
  function addDays(s, n) {
    const d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function stamp(s) {
    const a = String(s).split('-').map(Number);
    return Date.UTC(a[0], a[1] - 1, a[2]);
  }
  function diffDays(a, b) { return Math.round((stamp(b) - stamp(a)) / 86400000); }
  function fmtCN(s) {
    const a = String(s).split('-').map(Number);
    return a[0] + '年' + a[1] + '月' + a[2] + '日';
  }
  function fmtMD(s) {
    const a = String(s).split('-').map(Number);
    return a[1] + '/' + a[2];
  }
  function weekdayCN(s) { return '日一二三四五六'.charAt(parseYmd(s).getDay()); }
  function monthKey(s) { return String(s).slice(0, 7); }
  function monthLabel(s) {
    const a = String(s).split('-').map(Number);
    return a[0] + ' 年 ' + a[1] + ' 月';
  }
  function fmtMin(n) {
    n = Number(n) || 0;
    if (n < 60) return n + ' 分钟';
    const h = Math.floor(n / 60), m = n % 60;
    return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sameSet(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    const x = a.slice().sort(), y = b.slice().sort();
    return x.every(function (v, i) { return v === y[i]; });
  }
  function greet() {
    const h = new Date().getHours();
    if (h < 6) return '夜深了';
    if (h < 11) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }

  /* ---------------- Icons ---------------- */
  const ICONS = {
    home: '<path d="M3 10.4 12 3l9 7.4V21H3Z"/><path d="M9 21v-7h6v7"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    quiz: '<path d="M9 4h6v3H9Z"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><path d="m8.5 14 2.5 2.5 4.5-5"/>',
    cards: '<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M8 4h11a2 2 0 0 1 2 2v12"/>',
    chart: '<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>',
    settings: '<path d="M4 6h8M16 6h4M4 12h3M11 12h9M4 18h8M16 18h4"/><circle cx="14" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
    flame: '<path d="M12 22c4 0 7-2.7 7-6.5 0-3-2-5.2-3.6-6.8C14 7.4 14 5 14 3c-3 1.2-4.6 4-4.6 6.1 0 1.4.4 2.3.4 2.3S8.4 10 8.4 7.3c-2 2-3.4 4.6-3.4 7C5 19.3 8 22 12 22Z"/>',
    check: '<path d="m5 12 4.5 4.5L19 6.5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    play: '<path d="M8 5v14l11-7Z"/>',
    pause: '<path d="M9 5v14M15 5v14"/>',
    rotate: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 20h16"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5M3 18l9 5 9-5"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.5v.1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'
  };
  function icon(name, cls) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="' + (cls || '') + '" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  /* ---------------- State ---------------- */
  const KEY = 'zjjs-study-v1';
  const DEFAULT_EXAM = '2027-11-13';

  function baseState() {
    return {
      version: 1,
      startedAt: todayStr(),
      config: { examDate: DEFAULT_EXAM, dailyMin: 45, name: '', specialty: '工商管理' },
      chapters: {},
      cards: {},
      wrong: {},
      qstats: {},
      attempts: [],
      logs: {}
    };
  }
  function normalizeState(s) {
    const b = baseState();
    if (!s || typeof s !== 'object') return b;
    const out = Object.assign({}, b, s);
    out.config = Object.assign({}, b.config, s.config || {});
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(out.config.examDate || ''))) out.config.examDate = DEFAULT_EXAM;
    out.config.dailyMin = Number(out.config.dailyMin) || 45;
    out.chapters = s.chapters || {};
    out.cards = s.cards || {};
    out.wrong = s.wrong || {};
    out.qstats = s.qstats || {};
    out.attempts = Array.isArray(s.attempts) ? s.attempts : [];
    out.logs = s.logs || {};
    out.startedAt = /^\d{4}-\d{2}-\d{2}$/.test(String(out.startedAt || '')) ? out.startedAt : todayStr();
    return out;
  }
  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return baseState();
      return normalizeState(JSON.parse(raw));
    } catch (e) {
      return baseState();
    }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* private mode / file restrictions */ }
  }

  let state = loadState();
  if (!state.chapters) state.chapters = {};

  /* ---------------- Progress helpers ---------------- */
  function ensureChapter(id) {
    let rec = state.chapters[id];
    if (!rec || typeof rec !== 'object') {
      rec = state.chapters[id] = { done: false, points: [], notes: '' };
    }
    if (!Array.isArray(rec.points)) rec.points = [];
    if (typeof rec.notes !== 'string') rec.notes = '';
    return rec;
  }
  function isDone(id) { return !!(state.chapters[id] && state.chapters[id].done); }
  function pointsDone(id) {
    const c = CH[id];
    const rec = state.chapters[id];
    if (!c || !rec || !Array.isArray(rec.points)) return 0;
    let n = 0;
    for (let i = 0; i < c.points.length; i++) if (rec.points[i]) n++;
    return n;
  }
  function chapterPct(id) {
    const total = CH[id] ? CH[id].points.length : 1;
    return Math.round(pointsDone(id) / total * 100);
  }
  function doneCount() { return CHAPTERS.filter(function (c) { return isDone(c.id); }).length; }
  function logToday(patch) {
    const d = todayStr();
    const l = state.logs[d] || { min: 0, quiz: 0, cards: 0, chapters: 0 };
    Object.keys(patch).forEach(function (k) { l[k] = (l[k] || 0) + patch[k]; });
    state.logs[d] = l;
    save();
  }
  function todayLog() {
    return state.logs[todayStr()] || { min: 0, quiz: 0, cards: 0, chapters: 0 };
  }
  function activeOn(d) {
    const l = state.logs[d];
    return !!(l && ((l.min || 0) > 0 || (l.quiz || 0) > 0 || (l.cards || 0) > 0 || (l.chapters || 0) > 0));
  }
  function calcStreak() {
    let d = todayStr();
    if (!activeOn(d)) d = addDays(d, -1);
    let n = 0;
    while (activeOn(d) && n < 5000) { n++; d = addDays(d, -1); }
    return n;
  }
  function longestStreak() {
    const days = Object.keys(state.logs).filter(activeOn).sort();
    let best = 0, run = 0, prev = null;
    days.forEach(function (d) {
      if (prev && diffDays(prev, d) === 1) run++; else run = 1;
      prev = d;
      if (run > best) best = run;
    });
    return best;
  }
  function totalMinutes() {
    return Object.keys(state.logs).reduce(function (s, d) { return s + (state.logs[d].min || 0); }, 0);
  }
  function studyDays() { return Object.keys(state.logs).filter(activeOn).length; }

  /* ---------------- Plan engine ---------------- */
  let planCache = null;
  function buildPlan() {
    const exam = state.config.examDate;
    const start = state.startedAt;
    let total = Math.max(1, diffDays(start, exam));
    let p1, p2, p3;
    if (total >= 240) { p1 = Math.round(total * 0.55); p2 = Math.round(total * 0.30); p3 = total - p1 - p2; }
    else if (total >= 90) { p1 = Math.round(total * 0.48); p2 = Math.round(total * 0.32); p3 = total - p1 - p2; }
    else { p1 = Math.round(total * 0.38); p2 = Math.round(total * 0.34); p3 = total - p1 - p2; }
    if (total < 6) { p1 = Math.max(1, total); p2 = 0; p3 = 0; }
    if (p1 < 1) p1 = 1;
    if (p2 < 0) p2 = 0;
    if (p3 < 0) p3 = 0;

    const p1Start = start;
    const p1End = addDays(p1Start, Math.max(0, p1 - 1));
    const p2Start = addDays(p1Start, p1);
    const p2End = addDays(p2Start, Math.max(0, p2 - 1));
    const p3Start = addDays(p2Start, p2);
    const p3End = addDays(exam, -1);

    const phases = [
      {
        key: 'p1', no: '01', name: '基础精讲', start: p1Start, end: p1End, days: p1,
        desc: '按「经济基础 → 工商管理」的交叉顺序过完 48 章，边学边勾考点，每章配套自测。',
        action: '任务：48 章精讲 + 章节自测 + 笔记'
      },
      {
        key: 'p2', no: '02', name: '强化提升', start: p2Start, end: p2End, days: p2,
        desc: '二轮回看高频章节，把错题刷成会做的题，开始按题型总结答题套路。',
        action: '任务：二轮回看 + 专项刷题 + 错题清零'
      },
      {
        key: 'p3', no: '03', name: '冲刺模考', start: p3Start, end: p3End, days: p3,
        desc: '整套限时模考，训练答题节奏；回归考点清单和错题本，不再开新题。',
        action: '任务：全真模考 + 考点背诵 + 错题复盘'
      }
    ];

    function assign(list, startDay, days, weighted) {
      const out = {};
      if (days <= 0 || !list.length) return out;
      const weights = list.map(function (c) { return weighted ? Math.max(3, c.w) : 1; });
      const sum = weights.reduce(function (a, b) { return a + b; }, 0);
      let acc = 0;
      list.forEach(function (c, i) {
        const share = weights[i] / sum * days;
        const s = Math.min(days - 1, Math.floor(acc + 1e-9));
        acc += share;
        const e = Math.min(days - 1, Math.max(s, Math.ceil(acc - 1e-9) - 1));
        out[c.id] = { start: addDays(startDay, s), end: addDays(startDay, e) };
      });
      return out;
    }

    const list = ORDER.map(function (id) { return CH[id]; });
    const chapterDates = assign(list, p1Start, p1, true);
    const reviewDates = assign(list, p2Start, p2, true);

    return {
      total: total, p1: p1, p2: p2, p3: p3,
      phases: phases,
      chapterDates: chapterDates,
      reviewDates: reviewDates,
      exam: exam
    };
  }
  function getPlan() {
    const key = state.startedAt + '|' + state.config.examDate;
    if (planCache && planCache.key === key) return planCache.plan;
    const plan = buildPlan();
    planCache = { key: key, plan: plan };
    return plan;
  }
  function currentPhase() {
    const p = getPlan();
    const t = todayStr();
    for (let i = 0; i < p.phases.length; i++) {
      if (t >= p.phases[i].start && t <= p.phases[i].end) return p.phases[i];
    }
    if (t < p.phases[0].start) return p.phases[0];
    return p.phases[p.phases.length - 1];
  }
  function phaseProgress(p) {
    if (todayStr() < p.start) return 0;
    if (p.key === 'p1') return Math.round(doneCount() / CHAPTERS.length * 100);
    if (p.key === 'p2') {
      const tested = CHAPTERS.filter(function (c) { return state.qstats[c.id] && state.qstats[c.id].seen > 0; }).length;
      return Math.round(tested / CHAPTERS.length * 100);
    }
    const n = state.attempts.filter(function (a) {
      const d = new Date(a.ts);
      const s = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      return s >= p.start && s <= p.end;
    }).length;
    return Math.min(100, Math.round(n / 8 * 100));
  }
  function phaseDayInfo(p) {
    const t = todayStr();
    if (t < p.start) return '还有 ' + Math.max(0, diffDays(t, p.start)) + ' 天开始';
    if (t > p.end) return '已结束';
    return '进行中 · 第 ' + (diffDays(p.start, t) + 1) + ' / ' + p.days + ' 天';
  }
  function weekDays() {
    const today = todayStr();
    const out = [];
    for (let i = 0; i < 7; i++) out.push(addDays(today, i));
    return out;
  }
  function chaptersOn(day, dates) {
    return CHAPTERS.filter(function (c) {
      const r = dates[c.id];
      return r && day >= r.start && day <= r.end;
    });
  }
  function dayPlan(day) {
    const p = getPlan();
    let list = chaptersOn(day, p.chapterDates);
    if (!list.length) list = chaptersOn(day, p.reviewDates);
    return list;
  }
  function nextChapter() {
    for (let i = 0; i < ORDER.length; i++) if (!isDone(ORDER[i])) return CH[ORDER[i]];
    return null;
  }
  function doneToday() {
    return CHAPTERS.filter(function (c) { return state.chapters[c.id] && state.chapters[c.id].doneAt === todayStr(); });
  }
  function daysLeft() { return Math.max(0, diffDays(todayStr(), state.config.examDate)); }

  /* ---------------- Cards ---------------- */
  function cardKey(chId, i) { return chId + '#' + i; }
  function allCardKeys() {
    const out = [];
    CHAPTERS.forEach(function (c) { c.points.forEach(function (_, i) { out.push(cardKey(c.id, i)); }); });
    return out;
  }
  function cardRecord(key) { return state.cards[key]; }
  function dueCardKeys() {
    const t = todayStr();
    return allCardKeys().filter(function (k) {
      const r = state.cards[k];
      return r && r.seen && (!r.due || r.due <= t);
    });
  }
  function newCardKeys() {
    const out = [];
    CHAPTERS.forEach(function (c) {
      if (!isDone(c.id)) return;
      c.points.forEach(function (_, i) {
        const k = cardKey(c.id, i);
        if (!state.cards[k] || !state.cards[k].seen) out.push(k);
      });
    });
    return out;
  }
  function masteredCount() {
    return allCardKeys().filter(function (k) { return state.cards[k] && state.cards[k].box >= 5; }).length;
  }

  /* ---------------- Router ---------------- */
  function route() {
    const h = String(location.hash || '').replace(/^#\/?/, '');
    const parts = h.split('/').filter(Boolean);
    return { page: parts[0] || 'dashboard', param: parts[1] || '', extra: parts[2] || '' };
  }
  function go(hash) {
    if (location.hash === hash) renderAll(false);
    else location.hash = hash;
  }
  function navActive(page) {
    if (page === 'chapter') return 'chapters';
    return page;
  }

  /* ---------------- Render: shell ---------------- */
  function renderSidebar() {
    const r = route();
    const active = navActive(r.page);
    const due = dueCardKeys().length;
    const p = getPlan();
    const remain = daysLeft();

    const items = [
      ['dashboard', '概览', 'home', ''],
      ['plan', '学习路径', 'map', ''],
      ['chapters', '章节精讲', 'book', ''],
      ['quiz', '智能刷题', 'quiz', ''],
      ['cards', '记忆卡片', 'cards', due ? String(due) : ''],
      ['stats', '学习数据', 'chart', ''],
      ['settings', '设置', 'settings', '']
    ];

    const nav = items.map(function (it) {
      return '<a href="#/' + it[0] + '" class="' + (active === it[0] ? 'active' : '') + '">' +
        icon(it[2]) + '<span>' + it[1] + '</span>' +
        (it[3] ? '<span class="nav-count">' + it[3] + '</span>' : '') + '</a>';
    }).join('');

    const presets = [15, 25, 45].map(function (m) {
      return '<button data-act="set-timer" data-min="' + m + '" class="' + (timer.duration === m * 60 ? 'on' : '') + '">' + m + '′</button>';
    }).join('');

    $('#sidebar').innerHTML =
      '<div class="brand">' +
        '<div class="seal">中经</div>' +
        '<div class="brand-txt"><strong>中级经济师</strong><span>工商管理 · 通关计划</span></div>' +
      '</div>' +
      '<div class="nav-label">学习台</div>' +
      '<nav class="nav">' + nav + '</nav>' +
      '<div class="side-bottom">' +
        '<div class="focus-mini">' +
          '<div class="k"><span>专注计时</span><em data-timer-state>未开始</em></div>' +
          '<div class="timer-line"><span class="timer-big" data-timer-text>25:00</span><span class="timer-state">MIN</span></div>' +
          '<div class="timer-btns">' +
            '<button class="primary" data-act="timer-toggle" data-timer-toggle>开始</button>' +
            '<button data-act="timer-reset">重置</button>' +
          '</div>' +
          '<div class="side-presets">' + presets + '</div>' +
        '</div>' +
        '<div class="exam-mini">' +
          '<div class="k">距 ' + state.config.examDate.slice(0, 4) + ' 年考试</div>' +
          '<div class="v"><b>' + remain + '</b> 天 · ' + esc(fmtCN(p.exam)) + '</div>' +
        '</div>' +
      '</div>';

    updateTimerDisplay();
  }

  function renderTopbar() {
    const r = route();
    const labels = {
      dashboard: '概览', plan: '学习路径', chapters: '章节精讲', chapter: '章节精讲',
      quiz: '智能刷题', cards: '记忆卡片', stats: '学习数据', settings: '设置'
    };
    let crumb = '<b>' + (labels[r.page] || '概览') + '</b>';
    if (r.page === 'chapter' && CH[r.param]) crumb = '<span>章节精讲</span><span class="sep"></span><b>第 ' + CH[r.param].no + ' 章</b>';
    if (r.page === 'quiz' && quizSession) crumb = '<span>智能刷题</span><span class="sep"></span><b>' + (quizSession.finished ? '练习结果' : '练习中') + '</b>';

    const streak = calcStreak();
    $('#topbar').innerHTML =
      '<div class="crumb">中级经济师<span class="sep"></span>' + crumb + '</div>' +
      '<div class="top-right">' +
        '<span class="today-label">' + fmtCN(todayStr()) + ' · 周' + weekdayCN(todayStr()) + '</span>' +
        '<span class="streak-pill">' + icon('flame') + '连续 ' + streak + ' 天</span>' +
        '<a href="#/settings" class="btn sm ghost" style="padding:6px 8px" aria-label="设置">' + icon('settings') + '</a>' +
      '</div>';
  }

  function renderMobileNav() {
    const active = navActive(route().page);
    const items = [
      ['dashboard', '概览', 'home'],
      ['plan', '路径', 'map'],
      ['chapters', '章节', 'book'],
      ['quiz', '刷题', 'quiz'],
      ['cards', '卡片', 'cards'],
      ['stats', '数据', 'chart']
    ];
    $('#mobileNav').innerHTML = items.map(function (it) {
      return '<a href="#/' + it[0] + '" class="' + (active === it[0] ? 'active' : '') + '">' + icon(it[2]) + '<span>' + it[1] + '</span></a>';
    }).join('');
  }

  function renderAll(scroll) {
    renderSidebar();
    renderTopbar();
    renderMobileNav();
    renderPage();
    updateTimerDisplay();
    if (scroll) window.scrollTo(0, 0);
  }

  function renderPage() {
    const r = route();
    const view = $('#view');
    const pages = {
      dashboard: renderDashboard,
      plan: renderPlan,
      chapters: renderChapters,
      chapter: function () { return renderChapter(r.param); },
      quiz: renderQuizPage,
      cards: renderCardsPage,
      stats: renderStats,
      settings: renderSettings
    };
    const fn = pages[r.page] || renderDashboard;
    view.innerHTML = fn();
    if (r.page === 'chapters') filterChapters();
  }

  /* ---------------- Dashboard ---------------- */
  function renderDashboard() {
    const p = getPlan();
    const phase = currentPhase();
    const done = doneCount();
    const log = todayLog();
    const target = state.config.dailyMin;
    const due = dueCardKeys().length;
    const newCards = newCardKeys().length;
    const streak = calcStreak();
    const next = nextChapter();
    const learned = doneToday();
    const totalDays = Math.max(1, diffDays(state.startedAt, state.config.examDate));
    const elapsed = clamp(diffDays(state.startedAt, todayStr()), 0, totalDays);
    const ringPct = clamp(elapsed / totalDays, 0, 1);
    const ringR = 86, ringC = 2 * Math.PI * ringR;
    const remain = daysLeft();
    const totalPoints = CHAPTERS.reduce(function (s, c) { return s + c.points.length; }, 0);
    const pointsTotalDone = CHAPTERS.reduce(function (s, c) { return s + pointsDone(c.id); }, 0);

    const task1Done = learned.length > 0 || !next;
    const task1Ch = learned.length ? learned[0] : next;
    const cardTarget = Math.min(due, 10);
    const cardsDone = due === 0 || (log.cards || 0) >= Math.max(1, cardTarget);
    const quizDone = (log.quiz || 0) >= 10;
    const taskDoneN = (task1Done ? 1 : 0) + (cardsDone ? 1 : 0) + (quizDone ? 1 : 0);

    let task1Html;
    if (task1Ch) {
      task1Html =
        '<div class="task-main">' +
          '<div class="task-title">' + (task1Done ? '已完成：' : '精讲：') + '第 ' + task1Ch.no + ' 章 ' + esc(task1Ch.title) + '</div>' +
          '<div class="task-meta"><span>' + (task1Done ? '今天已完成 · 明天回看 5 分钟' : '约 25 分钟') + '</span><span class="dot"></span><span>参考 ' + task1Ch.w + ' 分</span><span class="dot"></span><span>' + task1Ch.points.length + ' 个考点</span></div>' +
        '</div>' +
        (task1Done
          ? '<span class="task-check">' + icon('check') + '</span>'
          : '<a class="btn sm ghost" href="#/chapter/' + task1Ch.id + '">去学习</a>');
    } else {
      task1Html =
        '<div class="task-main">' +
          '<div class="task-title">48 章已全部完成，进入冲刺复习</div>' +
          '<div class="task-meta"><span>用整套模考和错题本保持手感</span></div>' +
        '</div>' +
        (task1Done ? '<span class="task-check">' + icon('check') + '</span>' : '<a class="btn sm ghost" href="#/quiz">去模考</a>');
    }

    const tasks = [
      '<div class="task ' + (task1Done ? 'done' : '') + '"><div class="task-no">01</div>' + task1Html + '</div>',
      '<div class="task ' + (cardsDone ? 'done' : '') + '">' +
        '<div class="task-no">02</div>' +
        '<div class="task-main"><div class="task-title">复习记忆卡' + (due ? '（' + due + ' 张到期）' : '') + '</div>' +
        '<div class="task-meta"><span>' + (due ? '今天至少复习 ' + cardTarget + ' 张' : '今天没有到期卡片') + '</span><span class="dot"></span><span>约 10 分钟</span></div></div>' +
        (cardsDone ? '<span class="task-check">' + icon('check') + '</span>' : '<a class="btn sm ghost" href="#/cards">去复习</a>') +
      '</div>',
      '<div class="task ' + (quizDone ? 'done' : '') + '">' +
        '<div class="task-no">03</div>' +
        '<div class="task-main"><div class="task-title">完成 10 道练习题</div>' +
        '<div class="task-meta"><span>' + (quizDone ? '今日已答 ' + log.quiz + ' 题' : '今日已答 ' + (log.quiz || 0) + ' / 10 题') + '</span><span class="dot"></span><span>约 10 分钟</span></div></div>' +
        (quizDone ? '<span class="task-check">' + icon('check') + '</span>' : '<a class="btn sm ghost" href="#/quiz">去刷题</a>') +
      '</div>'
    ].join('');

    const week = weekDays().map(function (d) {
      const chs = dayPlan(d);
      const labels = chs.slice(0, 2).map(function (c) { return '第' + c.no + '章'; }).join('、') + (chs.length > 2 ? '…' : '');
      const isToday = d === todayStr();
      const allDone = chs.length && chs.every(function (c) { return isDone(c.id); });
      const inner = '<div class="wd">周' + weekdayCN(d) + '</div><div class="dd">' + Number(d.slice(8)) + '</div><div class="plan">' + (labels || '—') + '</div>';
      const cls = 'day' + (isToday ? ' today' : '') + (allDone ? ' done' : '');
      return chs.length
        ? '<a class="' + cls + '" href="#/chapter/' + chs[0].id + '">' + inner + '</a>'
        : '<div class="' + cls + '">' + inner + '</div>';
    }).join('');

    const chart = renderChart();

    const tip = phase.key === 'p1'
      ? { t: '先搭骨架，再填细节', d: '第一轮不要追求背下每个数字。先把每章的 5 个考点串成一条线，知道“这章在讲什么”，第二轮再回来抠细节。' }
      : phase.key === 'p2'
        ? { t: '刷题不是目的，错题才是', d: '每道错题都追问三件事：考的是哪个考点、我为什么选错、下次看到什么关键词要警惕。错题本比新题更有价值。' }
        : { t: '把模考当成真正的考试', d: '固定时段、计时、不查资料。做完再对答案，重点训练答题顺序和时间分配，别在偏题上恋战。' };

    return '' +
      '<section class="hero">' +
        '<div class="hero-main">' +
          '<div class="eyebrow">' + greet() + ' · ' + state.config.examDate.slice(0, 4) + ' 年度中级经济师</div>' +
          '<h1>把 48 章，拆成<br><em>每天 ' + target + ' 分钟</em>。</h1>' +
          '<p class="hero-sub">距离 <b>' + esc(fmtCN(state.config.examDate)) + '</b> 还有 <b>' + remain + '</b> 天。当前处于「' + phase.name + '」阶段，' + (next ? '今天先把第 ' + next.no + ' 章学完，剩下的交给节奏。' : '坚持模考和错题复盘，把状态保持到考前。') + '</p>' +
          '<div class="hero-actions">' +
            (next
              ? '<a class="btn primary" href="#/chapter/' + next.id + '">开始今天的学习 ' + icon('arrow') + '</a>'
              : '<a class="btn primary" href="#/quiz">进入冲刺模考 ' + icon('arrow') + '</a>') +
            '<a class="btn ghost" href="#/plan">查看完整路径</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-side">' +
          '<div class="count-ring">' +
            '<svg viewBox="0 0 200 200">' +
              '<circle class="ring-bg" cx="100" cy="100" r="' + ringR + '"/>' +
              '<circle class="ring-fg" cx="100" cy="100" r="' + ringR + '" stroke-dasharray="' + ringC.toFixed(1) + '" stroke-dashoffset="' + (ringC * (1 - ringPct)).toFixed(1) + '"/>' +
            '</svg>' +
            '<div class="ring-center"><span class="n">' + remain + '</span><span class="u">DAYS LEFT</span><span class="d">' + esc(fmtMD(state.config.examDate)) + ' 考试</span></div>' +
          '</div>' +
          '<div class="stamp">逢考必过</div>' +
        '</div>' +
      '</section>' +

      '<section class="stats">' +
        '<div class="stat"><div class="k">总进度<span class="pct">' + Math.round(done / CHAPTERS.length * 100) + '%</span></div>' +
          '<div class="v"><b>' + done + '</b><span>/ ' + CHAPTERS.length + ' 章</span></div>' +
          '<div class="bar"><i style="width:' + (done / CHAPTERS.length * 100) + '%"></i></div>' +
          '<div class="stat-foot">已勾选 ' + pointsTotalDone + ' / ' + totalPoints + ' 个考点</div></div>' +
        '<div class="stat"><div class="k">今日专注<span class="pct">' + Math.round((log.min || 0) / target * 100) + '%</span></div>' +
          '<div class="v"><b>' + (log.min || 0) + '</b><span>/ ' + target + ' 分钟</span></div>' +
          '<div class="bar' + ((log.min || 0) >= target ? '' : ' gold') + '"><i style="width:' + clamp((log.min || 0) / target * 100, 0, 100) + '%"></i></div>' +
          '<div class="stat-foot">' + ((log.min || 0) >= target ? '今日专注目标已完成' : '还差 ' + Math.max(0, target - (log.min || 0)) + ' 分钟专注') + '</div></div>' +
        '<div class="stat"><div class="k">连续打卡</div>' +
          '<div class="v"><b>' + streak + '</b><span>天</span></div>' +
          '<div class="bar"><i style="width:' + clamp(streak / 21 * 100, 0, 100) + '%"></i></div>' +
          '<div class="stat-foot">最长连续 ' + Math.max(streak, longestStreak()) + ' 天</div></div>' +
        '<div class="stat"><div class="k">待复习卡片</div>' +
          '<div class="v"><b>' + due + '</b><span>张到期</span></div>' +
          '<div class="bar gold"><i style="width:' + clamp(due / Math.max(1, due + newCards) * 100, 0, 100) + '%"></i></div>' +
          '<div class="stat-foot">另有 ' + newCards + ' 张新卡待解锁</div></div>' +
      '</section>' +

      '<div class="dash-grid">' +
        '<div class="dash-col">' +
          '<div class="card">' +
            '<div class="card-head"><div><h2>今日任务</h2><div class="sub">' + fmtCN(todayStr()) + ' · 周' + weekdayCN(todayStr()) + '</div></div><span class="chip ' + (taskDoneN === 3 ? 'green' : '') + '">' + taskDoneN + ' / 3</span></div>' +
            tasks +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><div><h2>接下来 7 天</h2><div class="sub">按当前计划，每天推进到这里</div></div><a class="chip" href="#/plan">完整路径</a></div>' +
            '<div class="week">' + week + '</div>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-head"><div><h2>学习曲线</h2><div class="sub">最近 14 天的专注时长（番茄钟）</div></div><span class="chip gold">日均 ' + Math.round(totalMinutes() / Math.max(1, studyDays())) + ' 分钟</span></div>' +
            chart +
          '</div>' +
        '</div>' +
        '<div class="dash-col">' +
          '<div class="card">' +
            '<div class="card-head"><div><h2>专注计时</h2><div class="sub">一次只做一件事</div></div><span class="chip" data-timer-duration>' + (timer.duration / 60) + ' 分钟</span></div>' +
            '<div class="focus-big" data-timer-text>25:00</div>' +
            '<div class="focus-actions">' +
              '<button class="btn primary" data-act="timer-toggle" data-timer-toggle>开始</button>' +
              '<button class="btn ghost" data-act="timer-reset">重置</button>' +
            '</div>' +
            '<div class="focus-presets">' +
              [15, 25, 45].map(function (m) { return '<button data-act="set-timer" data-min="' + m + '" class="' + (timer.duration === m * 60 ? 'on' : '') + '">' + m + ' 分钟</button>'; }).join('') +
            '</div>' +
            '<div class="focus-note">结束后自动记入今日专注时长 · <button class="link-btn" data-act="log-custom">补记时长</button></div>' +
          '</div>' +
          '<div class="card tip-card">' +
            '<div class="k">' + phase.name + ' · 阶段提醒</div>' +
            '<h3>' + tip.t + '</h3>' +
            '<p>' + tip.d + '</p>' +
            '<div class="seal-line">' + phase.action + '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function renderChart() {
    const days = [];
    const target = state.config.dailyMin;
    for (let i = 13; i >= 0; i--) {
      const d = addDays(todayStr(), -i);
      days.push({ d: d, v: (state.logs[d] && state.logs[d].min) || 0 });
    }
    const maxV = Math.max(target, 10, Math.max.apply(null, days.map(function (x) { return x.v; })));
    const W = 560, H = 176, padL = 2, padR = 2, padB = 24, padT = 18;
    const innerW = W - padL - padR;
    const step = innerW / days.length;
    const bw = Math.min(26, step * 0.55);
    const baseY = H - padB;
    const usable = baseY - padT;
    let bars = '';
    days.forEach(function (x, i) {
      const h = Math.max(x.v > 0 ? 3 : 0, (x.v / maxV) * usable);
      const bx = padL + step * i + (step - bw) / 2;
      bars += '<rect class="bar-r' + (x.d === todayStr() ? ' today' : '') + '" x="' + bx.toFixed(1) + '" y="' + (baseY - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3"><title>' + fmtMD(x.d) + ' · ' + x.v + ' 分钟</title></rect>';
      if (x.v > 0) {
        bars += '<text class="val" x="' + (bx + bw / 2).toFixed(1) + '" y="' + (baseY - h - 5).toFixed(1) + '" text-anchor="middle">' + x.v + '</text>';
      }
      if (i % 2 === 1 || i === days.length - 1) {
        bars += '<text class="lbl" x="' + (bx + bw / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle">' + fmtMD(x.d) + '</text>';
      }
    });
    const targetY = baseY - (target / maxV) * usable;
    return '<div class="chart"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="最近14天学习时长">' +
      '<line class="axis" x1="0" y1="' + baseY + '" x2="' + W + '" y2="' + baseY + '"/>' +
      '<line x1="0" y1="' + targetY.toFixed(1) + '" x2="' + W + '" y2="' + targetY.toFixed(1) + '" stroke="#d8c9a5" stroke-width="1" stroke-dasharray="3 4"/>' +
      '<text class="lbl" x="' + (W - 2) + '" y="' + (targetY - 4).toFixed(1) + '" text-anchor="end">目标 ' + target + '′</text>' +
      bars + '</svg></div>';
  }

  /* ---------------- Plan page ---------------- */
  function renderPlan() {
    const p = getPlan();
    const phase = currentPhase();
    const phaseCards = p.phases.map(function (x) {
      const isNow = x.key === phase.key;
      const isDone = todayStr() > x.end;
      let pct = phaseProgress(x);
      return '<div class="phase ' + (isNow ? 'now' : '') + ' ' + (isDone ? 'done' : '') + '">' +
        (isNow ? '<span class="tag-now">当前阶段</span>' : '') +
        '<div class="phase-no">PHASE ' + x.no + '</div>' +
        '<h3>' + x.name + '</h3>' +
        '<div class="range">' + fmtMD(x.start) + ' — ' + fmtMD(x.end) + ' · ' + x.days + ' 天</div>' +
        '<div class="desc">' + x.desc + '</div>' +
        '<div class="meta"><span>' + phaseDayInfo(x) + '</span><span>' + pct + '%</span></div>' +
        '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '</div>';
    }).join('');

    const week = weekDays();
    const seen = {};
    let weekRows = '';
    week.forEach(function (d) {
      dayPlan(d).forEach(function (c) {
        if (seen[c.id]) return;
        seen[c.id] = true;
        const source = phase.key === 'p2' ? p.reviewDates : p.chapterDates;
        const r = source[c.id] || p.chapterDates[c.id] || p.reviewDates[c.id] || {};
        weekRows += '<a class="fw-row" href="#/chapter/' + c.id + '">' +
          '<span class="n">' + c.no + '</span>' +
          '<span class="t">' + esc(c.title) + '</span>' +
          '<span class="m">' + (r.start ? fmtMD(r.start) + ' — ' + fmtMD(r.end) : '') + '</span>' +
          '<span class="st">' + (isDone(c.id) ? icon('check') + ' 已掌握' : chapterPct(c.id) + '%') + '</span>' +
        '</a>';
      });
    });
    if (!weekRows) {
      weekRows = '<div class="empty" style="padding:22px"><b>本周是缓冲周</b>没有排定的新章节，可以回看笔记或提前进入下一章。</div>';
    }

    let lastMonth = '';
    const roadmap = ORDER.map(function (id) {
      const c = CH[id];
      const r = p.chapterDates[id];
      if (!r) return '';
      let head = '';
      if (monthKey(r.start) !== lastMonth) {
        lastMonth = monthKey(r.start);
        head = '<div class="rm-month"><span>' + monthLabel(r.start) + '</span><span>第 ' + (Math.floor(diffDays(p.phases[0].start, r.start) / 7) + 1) + ' 周起</span></div>';
      }
      const st = isDone(id) ? '已掌握' : (pointsDone(id) > 0 ? '学习中' : '未开始');
      return head + '<a class="rm-row" href="#/chapter/' + id + '">' +
        '<span class="wk">' + fmtMD(r.start) + ' — ' + fmtMD(r.end) + '</span>' +
        '<span class="tt"><span class="subj ' + (c.subject === 'gs' ? 'gs' : '') + '"></span><b>第 ' + c.no + ' 章 · ' + esc(c.title) + '</b></span>' +
        '<span class="score">' + c.w + ' 分</span>' +
        '<span class="st ' + (isDone(id) ? 'ok' : '') + '">' + st + '</span>' +
      '</a>';
    }).join('');

    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Study Roadmap</div><h1>学习路径</h1><div class="sub">从今天到 ' + esc(fmtCN(p.exam)) + '，共 ' + p.total + ' 天，按分值分配每一章的学习时间。</div></div>' +
        '<a class="btn ghost" href="#/chapter/' + (nextChapter() ? nextChapter().id : 'jj-1') + '">继续学习 ' + icon('arrow') + '</a>' +      '</div>' +
      '<div class="phase-grid">' + phaseCards + '</div>' +
      '<div class="section-title"><h2>未来 7 天</h2><span class="hint">' + fmtMD(week[0]) + ' — ' + fmtMD(week[6]) + ' · 按当前计划</span></div>' +
      '<div class="card"><div class="focus-week">' + weekRows + '</div>' +
        '<div class="plan-note">计划以每天 ' + state.config.dailyMin + ' 分钟估算，并依据章节参考分值分配天数。若某天中断，不必补进度：回到「概览」从下一个未完成章节继续即可。</div>' +
      '</div>' +
      '<div class="section-title"><h2>基础阶段 · 章节排期</h2><span class="hint">共 ' + CHAPTERS.length + ' 章 · 按推荐学习顺序</span></div>' +
      '<div class="card" style="padding:6px 16px 10px">' + roadmap + '</div>' +
      '<div class="plan-note">强化阶段会按同样的顺序回看重点章节并安排专项刷题；冲刺阶段以整套模考、错题复盘和考点背诵为主。两科满分均为 140 分，合格线 84 分。</div>';
  }

  /* ---------------- Chapters list ---------------- */
  let chapterFilter = { tab: 'all', q: '' };

  function renderChapters() {
    const done = doneCount();
    const filteredParts = PARTS.map(function (part) {
      const list = part.chapters.filter(function (c) {
        if (chapterFilter.tab === 'jj' && c.subject !== 'jj') return false;
        if (chapterFilter.tab === 'gs' && c.subject !== 'gs') return false;
        if (chapterFilter.tab === 'done' && !isDone(c.id)) return false;
        return true;
      });
      return { part: part, list: list };
    }).filter(function (x) { return x.list.length; });

    const partsHtml = filteredParts.map(function (x) {
      const partNo = PARTS.indexOf(x.part) + 1;
      const list = x.list.map(function (c) {
        const pct = chapterPct(c.id);
        return '<a class="ch-card ' + (isDone(c.id) ? 'done' : '') + '" href="#/chapter/' + c.id + '" data-search="' + esc((c.title + ' 第' + c.no + '章 ' + c.partName).toLowerCase()) + '">' +
          '<div class="ch-no">' + c.no + '</div>' +
          '<div class="ch-body">' +
            '<div class="ch-title">' + esc(c.title) + '</div>' +
            '<div class="ch-meta"><span class="w-dots">' + '●'.repeat(Math.min(3, Math.ceil(c.w / 3))) + '</span><span>参考 ' + c.w + ' 分</span><span class="dot"></span><span>' + c.points.length + ' 个考点</span></div>' +
            '<div class="ch-prog"><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + pct + '%</span></div>' +
          '</div>' +
          (isDone(c.id) ? '<span class="ch-flag">' + icon('check') + '</span>' : '') +
        '</a>';
      }).join('');
      return '<section class="part">' +
        '<div class="part-head"><span class="idx">' + (x.part.id.charAt(0) === 'j' ? 'J' : 'G') + partNo + '</span><h3>' + esc(x.part.name) + '</h3><span class="pn">' + x.list.length + ' 章</span></div>' +
        '<div class="ch-grid">' + list + '</div>' +
      '</section>';
    }).join('');

    return '' +
      '<div class="page-head">' +
        '<div><div class="eyebrow">Syllabus</div><h1>章节精讲</h1><div class="sub">两科共 ' + CHAPTERS.length + ' 章、' + CHAPTERS.reduce(function (s, c) { return s + c.points.length; }, 0) + ' 个考点。点开一章，逐个勾掉考点。</div></div>' +
        '<div class="chip green">已完成 ' + done + ' / ' + CHAPTERS.length + ' 章</div>' +
      '</div>' +
      '<div class="toolbar">' +
        '<div class="tabs">' +
          '<button data-act="tab" data-tab="all" class="' + (chapterFilter.tab === 'all' ? 'active' : '') + '">全部</button>' +
          '<button data-act="tab" data-tab="jj" class="' + (chapterFilter.tab === 'jj' ? 'active' : '') + '">经济基础</button>' +
          '<button data-act="tab" data-tab="gs" class="' + (chapterFilter.tab === 'gs' ? 'active' : '') + '">工商管理</button>' +
          '<button data-act="tab" data-tab="done" class="' + (chapterFilter.tab === 'done' ? 'active' : '') + '">已掌握</button>' +
        '</div>' +
        '<div class="search-wrap">' + icon('search') + '<input class="search" id="chapterSearch" placeholder="搜索章节，如：物权" value="' + esc(chapterFilter.q) + '"></div>' +
      '</div>' +
      (partsHtml || '') +
      '<div class="empty" id="searchEmpty" style="display:' + (partsHtml ? 'none' : '') + '"><b>没有匹配的章节</b>换个关键词，或切换到「全部」看看。</div>';
  }

  function filterChapters() {
    const q = chapterFilter.q.trim().toLowerCase();
    let visible = 0;
    $$('#view .ch-card').forEach(function (el) {
      const ok = !q || (el.getAttribute('data-search') || '').indexOf(q) !== -1;
      el.style.display = ok ? '' : 'none';
      if (ok) visible++;
    });
    $$('#view .part').forEach(function (part) {
      const any = $$('.ch-card', part).some(function (el) { return el.style.display !== 'none'; });
      part.style.display = any ? '' : 'none';
    });
    const empty = $('#searchEmpty');
    if (empty) empty.style.display = visible ? 'none' : '';
  }

  /* ---------------- Chapter detail ---------------- */
  function renderChapter(id) {
    const c = CH[id];
    if (!c) return '<div class="empty"><b>没有找到这一章</b><a href="#/chapters">返回章节列表</a></div>';
    const rec = ensureChapter(id);
    const pct = chapterPct(id);
    const donePts = pointsDone(id);
    const idx = ORDER.indexOf(id);
    const prev = idx > 0 ? CH[ORDER[idx - 1]] : null;
    const next = idx < ORDER.length - 1 ? CH[ORDER[idx + 1]] : null;
    const qs = questionsOf(id);
    const r = getPlan().chapterDates[id] || {};

    const pointsHtml = c.points.map(function (pt, i) {
      const on = !!rec.points[i];
      return '<div class="point ' + (on ? 'on' : '') + '" data-act="toggle-point" data-ch="' + id + '" data-i="' + i + '">' +
        '<span class="pt-check">' + icon('check') + '</span>' +
        '<div class="pt-body"><h3>' + (i + 1) + '. ' + esc(pt.t) + '</h3><p>' + esc(pt.d) + '</p></div>' +
      '</div>';
    }).join('');

    return '' +
      '<a class="back" href="#/chapters">' + icon('left') + ' 返回章节列表</a>' +
      '<div class="ch-hero">' +
        '<div class="big-no">' + c.no + '</div>' +
        '<div class="meta-wrap">' +
          '<div class="part-label">' + esc(SUBJECTS[c.subject].name) + ' / ' + esc(c.partName) + '</div>' +
          '<h1>' + esc(c.title) + '</h1>' +
          '<div class="chips">' +
            '<span class="chip">参考 ' + c.w + ' 分</span>' +
            '<span class="chip">' + c.points.length + ' 个考点</span>' +
            '<span class="chip">难度 ' + '●'.repeat(c.diff) + '</span>' +
            (r.start ? '<span class="chip">计划 ' + fmtMD(r.start) + ' — ' + fmtMD(r.end) + '</span>' : '') +
            (rec.done ? '<span class="chip green">已掌握</span>' : '') +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ch-layout">' +
        '<div>' +
          '<div class="sec-label">考纲要点 <span class="cnt">勾选 = 已理解 · ' + donePts + ' / ' + c.points.length + '</span></div>' +
          pointsHtml +
          '<div class="tip-box"><div class="ti">记</div><div class="tx"><b>记忆锦囊</b>' + esc(c.tip) + '</div></div>' +
          '<div class="sec-label" style="margin-top:20px">本章自测 <span class="cnt">' + qs.length + ' 道题</span></div>' +
          '<div class="card" style="display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap">' +
            '<div><div style="font-size:12.5px;font-weight:600">学完立刻做题，记忆最深</div><div class="muted" style="font-size:10.5px;margin-top:2px">做错会自动进入错题本</div></div>' +
            '<button class="btn primary" data-act="quiz-chapter" data-ch="' + id + '">开始本章自测 ' + icon('arrow') + '</button>' +
          '</div>' +
        '</div>' +
        '<aside class="side-sticky">' +
          '<div class="card">' +
            '<div class="mini-ring">' +
              '<svg viewBox="0 0 80 80"><circle class="bg" cx="40" cy="40" r="34"/><circle class="fg" cx="40" cy="40" r="34" stroke-dasharray="' + (2 * Math.PI * 34).toFixed(1) + '" stroke-dashoffset="' + (2 * Math.PI * 34 * (1 - pct / 100)).toFixed(1) + '"/></svg>' +
              '<div class="tx"><b>' + pct + '%</b><span>考点掌握度</span></div>' +
            '</div>' +
            '<button class="btn ' + (rec.done ? 'ghost' : 'primary') + ' block" style="margin-top:13px" data-act="mark-done" data-ch="' + id + '">' + (rec.done ? '已掌握 · 点击取消' : '标记本章已掌握') + '</button>' +
          '</div>' +
          '<div class="card">' +
            '<div class="sec-label" style="margin-bottom:7px">我的笔记</div>' +
            '<textarea class="notes" data-notes="' + id + '" placeholder="记下易混点、公式、自己的口诀…">' + esc(rec.notes) + '</textarea>' +
            '<div class="save-hint" id="noteHint">输入后自动保存</div>' +
          '</div>' +
          '<div class="quick-nav">' +
            (prev ? '<a class="btn ghost sm" href="#/chapter/' + prev.id + '">' + icon('left') + ' 上一章</a>' : '') +
            (next ? '<a class="btn ghost sm" href="#/chapter/' + next.id + '">下一章 ' + icon('right') + '</a>' : '') +
          '</div>' +
        '</aside>' +
      '</div>';
  }

  function onNoteInput(e) {
    const id = e.target.getAttribute('data-notes');
    if (!id) return;
    ensureChapter(id).notes = e.target.value;
    save();
    const hint = $('#noteHint');
    if (hint) {
      hint.textContent = '已自动保存';
      hint.style.color = '#6f8a78';
    }
  }

  /* ---------------- Quiz ---------------- */
  let quizSession = null;

  function renderQuizPage() {
    if (!quizSession) return renderQuizStart();
    if (quizSession.finished) return renderQuizResult();
    return renderQuizRun();
  }

  function renderQuizStart() {
    const seen = Object.keys(state.qstats).reduce(function (s, k) { return s + (state.qstats[k].seen || 0); }, 0);
    const correct = Object.keys(state.qstats).reduce(function (s, k) { return s + (state.qstats[k].correct || 0); }, 0);
    const wrongN = Object.keys(state.wrong).length;
    const acc = seen ? Math.round(correct / seen * 100) : 0;

    const chapterOptions = CHAPTERS.map(function (c) {
      return '<option value="' + c.id + '">' + (c.subject === 'jj' ? '经济基础' : '工商管理') + ' · 第' + c.no + '章 ' + esc(c.title) + '</option>';
    }).join('');

    const history = state.attempts.slice(0, 5).map(function (a) {
      const d = new Date(a.ts);
      const ds = d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
      const pct = a.total ? Math.round(a.correct / a.total * 100) : 0;
      return '<div class="history-row"><span>' + fmtMD(ds) + ' · ' + (a.mode === 'wrong' ? '错题重做' : a.mode === 'chapter' ? '章节练习' : a.mode === 'high' ? '高频考点' : '随机练习') + '</span><span>答对 <b>' + a.correct + '</b> / ' + a.total + ' · <span class="ok">' + pct + '%</span></span></div>';
    }).join('');

    return '<div class="quiz-wrap">' +
      '<div class="quiz-hero"><div class="eyebrow" style="justify-content:center">Practice</div><h1>智能刷题</h1><p>先做题，再看解析。做错的题会自动进入错题本，答对一次即可移除。</p></div>' +
      '<div class="quiz-stats">' +
        '<div class="qs"><div><b>' + seen + '</b><br><span>累计答题</span></div></div>' +
        '<div class="qs"><div><b>' + acc + '%</b><br><span>总正确率</span></div></div>' +
        '<div class="qs"><div><b>' + wrongN + '</b><br><span>错题待清</span></div></div>' +
      '</div>' +
      '<div class="mode-grid">' +
        '<button class="mode" data-act="quiz-start" data-mode="random"><span class="mode-ic">' + icon('layers') + '</span><div><h3>随机 10 题</h3><p>从全部章节抽题，快速检验当前水平</p></div></button>' +
        '<button class="mode" data-act="quiz-start" data-mode="high"><span class="mode-ic">' + icon('target') + '</span><div><h3>高频考点 15 题</h3><p>只抽参考分值较高的章节，时间紧时优先做</p></div></button>' +
        '<button class="mode" data-act="quiz-start" data-mode="wrong"><span class="mode-ic">' + icon('alert') + '</span><div><h3>错题重做（' + wrongN + '）</h3><p>只做错题，答对一次即从错题本移除</p></div></button>' +
        '<button class="mode" data-act="quiz-start" data-mode="chapter"><span class="mode-ic">' + icon('book') + '</span><div><h3>章节练习</h3><p>配合精讲进度，学完一章马上做一章</p></div></button>' +
      '</div>' +
      '<div class="ch-select"><select id="quizChapterSelect">' + chapterOptions + '</select><button class="btn primary sm" data-act="quiz-start-chapter">开始</button></div>' +
      '<div class="card" style="margin-top:18px"><div class="card-head"><h2>最近练习</h2><span class="chip">共 ' + state.attempts.length + ' 次</span></div>' +
        (history || '<div class="muted" style="font-size:11.5px;padding:6px 0">还没有练习记录，先做一组随机题试试。</div>') +
      '</div>' +
    '</div>';
  }

  function renderQuizRun() {
    const s = quizSession;
    const q = s.qs[s.idx];
    const checked = s.checked;
    const opts = q.o.map(function (text, i) {
      let cls = 'opt';
      if (checked) {
        if (q.a.indexOf(i) !== -1) cls += ' correct';
        else if (s.pick.indexOf(i) !== -1) cls += ' wrong';
        else cls += ' dim';
      } else if (s.pick.indexOf(i) !== -1) {
        cls += ' sel';
      }
      return '<button class="' + cls + '" data-act="quiz-select" data-i="' + i + '">' +
        '<span class="lt">' + String.fromCharCode(65 + i) + '</span><span>' + esc(text) + '</span></button>';
    }).join('');
    const pct = Math.round(s.idx / s.qs.length * 100);

    return '<div class="quiz-wrap">' +
      '<div class="quiz-top">' +
        '<div class="left"><b>' + (s.mode === 'chapter' ? '章节练习' : s.mode === 'wrong' ? '错题重做' : s.mode === 'high' ? '高频考点' : '随机练习') + '</b><span>·</span><span>第 ' + (s.idx + 1) + ' / ' + s.qs.length + ' 题</span></div>' +
        '<div class="quiz-progress"><i style="width:' + pct + '%"></i></div>' +
        '<button class="btn sm ghost" data-act="quiz-quit">退出</button>' +
      '</div>' +
      '<div class="q-card">' +
        '<div class="q-num"><span class="type">' + (q.type === 'multi' ? '多选题' : '单选题') + '</span><span>第 ' + CH[q.ch].no + ' 章 · ' + esc(CH[q.ch].title) + '</span></div>' +
        '<div class="q-stem">' + esc(q.q) + '</div>' +
        '<div class="opts">' + opts + '</div>' +
        (checked
          ? '<div class="explain"><b>' + (sameSet(s.pick, q.a) ? '回答正确' : '正确答案：' + q.a.map(function (i) { return String.fromCharCode(65 + i); }).join('、')) + '　</b>' + esc(q.e) + '</div>'
          : '<div class="muted" style="font-size:10.5px;margin-top:12px">' + (q.type === 'multi' ? '多选题：选出所有正确选项。' : '单选题：选一个最符合题意的选项。') + '</div>') +
        '<div class="quiz-foot">' +
          '<span class="hint">' + (checked ? '' : '快捷键：1–4 选择，Enter 确认') + '</span>' +
          (!checked
            ? '<button class="btn primary" data-act="quiz-check">确认答案</button>'
            : '<button class="btn primary" data-act="quiz-next">' + (s.idx === s.qs.length - 1 ? '查看结果' : '下一题') + ' ' + icon('arrow') + '</button>') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderQuizResult() {
    const s = quizSession;
    const total = s.records.length;
    const correct = s.records.filter(function (r) { return r.ok; }).length;
    const score = total ? Math.round(correct / total * 100) : 0;
    let msg = '先完成一轮，再谈正确率。';
    if (score >= 90) msg = '很稳。这个章节可以进入下一轮了。';
    else if (score >= 70) msg = '基础不错，把错题吃透就能再上一个台阶。';
    else if (score >= 50) msg = '暴露问题正是练习的价值，回看对应考点。';

    const list = s.records.filter(function (r) { return !r.ok; }).map(function (r) {
      const q = QMAP[r.qid];
      return '<div class="result-item"><span class="mark no">×</span><div><div class="q">' + esc(q.q) + '</div><div class="a">正确答案：<b>' + q.a.map(function (i) { return String.fromCharCode(65 + i); }).join('、') + '</b>　' + esc(q.e) + '</div></div></div>';
    }).join('');

    return '<div class="quiz-wrap">' +
      '<div class="result-hero">' +
        '<div class="score-big">' + score + '<span>分</span></div>' +
        '<h2>' + msg + '</h2>' +
        '<p>答对 ' + correct + ' / ' + total + ' 题 · ' + (s.mode === 'chapter' ? '章节练习' : s.mode === 'wrong' ? '错题重做' : '随机练习') + '</p>' +
      '</div>' +
      '<div class="card" style="margin-bottom:12px">' +
        '<div class="card-head"><h2>本轮错题</h2><span class="chip ' + (list ? 'red' : 'green') + '">' + (total - correct) + ' 题</span></div>' +
        (list || '<div class="muted" style="font-size:12px;padding:4px 0">全对。可以加一点难度，去做高频考点题。</div>') +
      '</div>' +
      '<div class="quiz-foot">' +
        '<button class="btn ghost" data-act="quiz-back">返回刷题</button>' +
        '<div style="display:flex;gap:8px"><a class="btn ghost" href="#/stats">查看错题本</a><button class="btn primary" data-act="quiz-again">再来一组 ' + icon('rotate') + '</button></div>' +
      '</div>' +
    '</div>';
  }

  function startQuiz(mode, chapter) {
    if (mode === 'chapter' && !chapter) {
      const sel = $('#quizChapterSelect');
      chapter = sel ? sel.value : '';
    }
    let pool = QUESTIONS.slice();
    if (mode === 'wrong') pool = QUESTIONS.filter(function (q) { return state.wrong[q.id]; });
    else if (mode === 'chapter') pool = QUESTIONS.filter(function (q) { return q.ch === chapter; });
    else if (mode === 'high') {
      const high = CHAPTERS.filter(function (c) { return c.w >= 6; }).map(function (c) { return c.id; });
      pool = QUESTIONS.filter(function (q) { return high.indexOf(q.ch) !== -1; });
    }
    if (!pool.length) {
      toast(mode === 'wrong' ? '错题本是空的，先去做一组题吧' : '这个范围暂时没有题目');
      return;
    }
    const n = mode === 'chapter' ? Math.min(10, pool.length) : mode === 'wrong' ? Math.min(15, pool.length) : mode === 'high' ? 15 : 10;
    quizSession = {
      qs: shuffle(pool).slice(0, n),
      idx: 0,
      pick: [],
      checked: false,
      records: [],
      finished: false,
      saved: false,
      mode: mode,
      chapter: chapter || ''
    };
    go('#/quiz');
  }

  function selectOption(i) {
    if (!quizSession || quizSession.checked) return;
    const q = quizSession.qs[quizSession.idx];
    if (q.type === 'multi') {
      const at = quizSession.pick.indexOf(i);
      if (at === -1) quizSession.pick.push(i);
      else quizSession.pick.splice(at, 1);
    } else {
      quizSession.pick = [i];
    }
    renderPage();
  }

  function checkAnswer() {
    const s = quizSession;
    if (!s || s.checked) return;
    if (!s.pick.length) { toast('先选择一个答案'); return; }
    const q = s.qs[s.idx];
    const ok = sameSet(s.pick, q.a);
    s.checked = true;
    s.records.push({ qid: q.id, pick: s.pick.slice(), ok: ok });

    const st = state.qstats[q.ch] || { seen: 0, correct: 0 };
    st.seen++;
    if (ok) st.correct++;
    state.qstats[q.ch] = st;
    logToday({ quiz: 1 });
    if (ok) {
      if (state.wrong[q.id]) { delete state.wrong[q.id]; toast('答对了，已从错题本移除'); }
    } else {
      const w = state.wrong[q.id] || { n: 0 };
      w.n = (w.n || 0) + 1;
      w.at = todayStr();
      state.wrong[q.id] = w;
    }
    save();
    renderPage();
  }

  function nextQuestion() {
    const s = quizSession;
    if (!s || !s.checked) return;
    if (s.idx < s.qs.length - 1) {
      s.idx++;
      s.pick = [];
      s.checked = false;
      renderPage();
    } else {
      s.finished = true;
      if (!s.saved) {
        const correct = s.records.filter(function (r) { return r.ok; }).length;
        state.attempts.unshift({ ts: Date.now(), total: s.records.length, correct: correct, mode: s.mode });
        state.attempts = state.attempts.slice(0, 40);
        s.saved = true;
        save();
      }
      renderPage();
      window.scrollTo(0, 0);
    }
  }

  /* ---------------- Flashcards ---------------- */
  let cardSession = null;

  function renderCardsPage() {
    if (cardSession && !cardSession.done) return renderCardRun();
    if (cardSession && cardSession.done) return renderCardDone();
    return renderCardsOverview();
  }

  function renderCardsOverview() {
    const due = dueCardKeys();
    const newK = newCardKeys();
    const all = allCardKeys();
    const mastered = masteredCount();
    const learned = CHAPTERS.filter(function (c) { return isDone(c.id); });

    const rows = learned.map(function (c) {
      const keys = c.points.map(function (_, i) { return cardKey(c.id, i); });
      const seen = keys.filter(function (k) { return state.cards[k] && state.cards[k].seen; }).length;
      const d = keys.filter(function (k) { return state.cards[k] && state.cards[k].seen && (!state.cards[k].due || state.cards[k].due <= todayStr()); }).length;
      return '<div class="fc-ch-row"><span class="t">第 ' + c.no + ' 章 ' + esc(c.title) + '</span>' +
        '<span class="m">' + seen + '/' + keys.length + ' 已学' + (d ? ' · ' + d + ' 到期' : '') + '</span>' +
        '<span class="bar"><i style="width:' + Math.round(seen / keys.length * 100) + '%"></i></span>' +
        '<button class="btn sm ghost" data-act="card-start-ch" data-ch="' + c.id + '">复习</button></div>';
    }).join('');

    return '<div class="page-head">' +
        '<div><div class="eyebrow">Spaced Repetition</div><h1>记忆卡片</h1><div class="sub">把每个考点变成一张卡，按「忘记 / 模糊 / 记住」安排下次复习。</div></div>' +
        (due.length ? '<button class="btn primary" data-act="card-start" data-mode="due">复习到期 ' + due.length + ' 张 ' + icon('arrow') + '</button>' : '') +
      '</div>' +
      '<div class="fc-stats">' +
        '<div class="fc-stat"><b>' + due.length + '</b><span>今日到期</span></div>' +
        '<div class="fc-stat"><b>' + newK.length + '</b><span>新卡待学</span></div>' +
        '<div class="fc-stat"><b>' + mastered + '</b><span>已熟悉</span></div>' +
        '<div class="fc-stat"><b>' + all.length + '</b><span>卡片总数</span></div>' +
      '</div>' +
      '<div class="card" style="text-align:center;padding:30px 24px">' +
        '<div style="font-family:var(--serif);font-size:21px;font-weight:600;margin-bottom:6px">' + (learned.length === 0 ? '还没有解锁的卡片' : (due.length + newK.length ? '今天有 ' + (due.length + newK.length) + ' 张卡值得过一遍' : '今天的卡片已经复习完了')) + '</div>' +
        '<div class="muted" style="font-size:12px;margin-bottom:16px">' + (learned.length ? '已从你掌握的章节中生成卡片，每次最多 20 张。' : '先完成至少一章，系统会从考点清单自动生成记忆卡。') + '</div>' +
        (due.length + newK.length
          ? '<button class="btn primary" data-act="card-start" data-mode="all">开始复习 ' + icon('arrow') + '</button>'
          : '<a class="btn primary" href="#/chapters">去学一章 ' + icon('arrow') + '</a>') +
        (newK.length ? '<button class="btn ghost" style="margin-left:8px" data-act="card-start" data-mode="new">只学新卡</button>' : '') +
      '</div>' +
      '<div class="section-title"><h2>按章节复习</h2><span class="hint">' + learned.length + ' 章已解锁</span></div>' +
      (rows ? '<div class="card fc-browse">' + rows + '</div>' : '<div class="empty"><b>还没有解锁卡片</b>学完一章并标记「已掌握」后，这里会出现对应的记忆卡。</div>');
  }

  function renderCardRun() {
    const s = cardSession;
    const key = s.keys[s.idx];
    const parts = key.split('#');
    const ch = CH[parts[0]];
    const i = Number(parts[1]);
    const pt = ch.points[i];
    const pct = Math.round(s.idx / s.keys.length * 100);
    return '<div class="quiz-wrap">' +
      '<div class="quiz-top">' +
        '<div class="left"><b>记忆卡片</b><span>·</span><span>第 ' + (s.idx + 1) + ' / ' + s.keys.length + ' 张</span></div>' +
        '<div class="quiz-progress"><i style="width:' + pct + '%"></i></div>' +
        '<button class="btn sm ghost" data-act="card-quit">结束</button>' +
      '</div>' +
      '<div class="card-stage' + (s.flipped ? ' flipped' : '') + '" id="cardStage">' +
        '<div class="flashcard" data-act="card-flip">' +
          '<div class="flash-inner">' +
            '<div class="flash-face">' +
              '<div class="f-k"><span>第 ' + ch.no + ' 章 · 考点 ' + (i + 1) + '</span><span>点击翻面</span></div>' +
              '<div class="f-main">' + esc(pt.t) + '</div>' +
              '<div class="f-hint">' + icon('rotate') + ' 先在脑子里说出答案，再翻面核对</div>' +
            '</div>' +
            '<div class="flash-face flash-back">' +
              '<div class="f-corner"></div>' +
              '<div class="f-k"><span>参考答案</span><span>' + esc(ch.title) + '</span></div>' +
              '<div class="f-body">' + esc(pt.d) + '</div>' +
              '<div class="f-ch">' + esc(ch.tip) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="grade-row">' +
          '<button class="btn grade-again" data-act="card-grade" data-g="again">忘记</button>' +
          '<button class="btn grade-hard" data-act="card-grade" data-g="hard">有点模糊</button>' +
          '<button class="btn grade-good" data-act="card-grade" data-g="good">记住了</button>' +
        '</div>' +
      '</div>' +
      '<div class="fc-progress"><span>' + s.idx + '</span><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + s.keys.length + '</span></div>' +
    '</div>';
  }

  function renderCardDone() {
    const c = cardSession.counts;
    const done = c.again + c.hard + c.good;
    return '<div class="quiz-wrap"><div class="card fc-done">' +
      '<div class="big">' + done + '</div>' +
      '<h2>这一轮卡片复习完成</h2>' +
      '<p>记住 ' + c.good + ' 张 · 模糊 ' + c.hard + ' 张 · 忘记 ' + c.again + ' 张。忘记和模糊的卡片会更快回来。</p>' +
      '<div style="display:flex;gap:8px;justify-content:center;margin-top:18px;flex-wrap:wrap">' +
        '<button class="btn ghost" data-act="card-back">返回卡片</button>' +        (dueCardKeys().length ? '<button class="btn primary" data-act="card-start" data-mode="due">继续复习到期卡</button>' : '<a class="btn primary" href="#/chapters">继续学下一章</a>') +
      '</div>' +
    '</div></div>';
  }

  function startCards(kind, ch) {
    let keys = [];
    if (kind === 'chapter' && ch && CH[ch]) {
      keys = CH[ch].points.map(function (_, i) { return cardKey(ch, i); });
    } else if (kind === 'due') {
      keys = dueCardKeys();
    } else if (kind === 'new') {
      keys = newCardKeys();
    } else {
      keys = dueCardKeys().concat(newCardKeys());
    }
    keys = keys.slice(0, 20);
    if (!keys.length) { toast('暂时没有需要复习的卡片'); return; }
    cardSession = { keys: keys, idx: 0, flipped: false, done: false, kind: kind, counts: { again: 0, hard: 0, good: 0 } };
    go('#/cards');
  }

  function flipCard() {
    if (!cardSession || cardSession.done || cardSession.flipped) return;
    cardSession.flipped = true;
    const stage = $('#cardStage');
    if (stage) stage.classList.add('flipped');
  }

  function gradeCard(g) {
    if (!cardSession || cardSession.done || !cardSession.flipped) return;
    const key = cardSession.keys[cardSession.idx];
    const old = state.cards[key] || { box: 0 };
    const today = todayStr();
    let box = old.box || 0;
    let due = today;
    if (g === 'again') {
      box = 1;
      due = today;
    } else if (g === 'hard') {
      box = Math.max(1, box);
      due = addDays(today, box <= 1 ? 1 : box === 2 ? 2 : 4);
    } else {
      box = Math.min(6, box + 1);
      due = addDays(today, [0, 1, 2, 4, 7, 15, 30][box]);
    }
    state.cards[key] = { box: box, seen: true, due: due, last: today };
    cardSession.counts[g]++;
    logToday({ cards: 1 });
    cardSession.idx++;
    cardSession.flipped = false;
    if (cardSession.idx >= cardSession.keys.length) cardSession.done = true;
    save();
    renderAll(false);
  }

  /* ---------------- Stats ---------------- */
  function renderStats() {
    const totalMin = totalMinutes();
    const days = studyDays();
    const done = doneCount();
    const seen = Object.keys(state.qstats).reduce(function (s, k) { return s + (state.qstats[k].seen || 0); }, 0);
    const correct = Object.keys(state.qstats).reduce(function (s, k) { return s + (state.qstats[k].correct || 0); }, 0);
    const acc = seen ? Math.round(correct / seen * 100) : 0;

    const subjBlocks = ['jj', 'gs'].map(function (sid) {
      const list = CHAPTERS.filter(function (c) { return c.subject === sid; });
      const d = list.filter(function (c) { return isDone(c.id); }).length;
      return '<div class="subj-block"><div class="subj-top"><b>' + esc(SUBJECTS[sid].name) + '</b><span>' + d + ' / ' + list.length + ' 章</span></div><div class="bar"><i style="width:' + (d / list.length * 100) + '%"></i></div></div>';
    }).join('');

    const weak = Object.keys(state.qstats).filter(function (k) { return state.qstats[k].seen > 0; }).map(function (k) {
      return { id: k, pct: Math.round(state.qstats[k].correct / state.qstats[k].seen * 100), seen: state.qstats[k].seen };
    }).sort(function (a, b) { return a.pct - b.pct; }).slice(0, 5);
    const weakHtml = weak.length ? weak.map(function (w) {
      return '<a class="weak-row" href="#/chapter/' + w.id + '"><span class="t">第 ' + CH[w.id].no + ' 章 ' + esc(CH[w.id].title) + '</span><span class="p">' + w.pct + '%</span></a>';
    }).join('') : '<div class="muted" style="font-size:11px;padding:8px 0">完成一次练习后，这里会按正确率列出薄弱章节。</div>';

    const wrongKeys = Object.keys(state.wrong).slice(0, 12);
    const wrongHtml = wrongKeys.map(function (id) {
      const q = QMAP[id];
      if (!q) return '';
      return '<div class="wrong-item"><div class="q">' + esc(q.q) + '</div>' +
        '<div class="e">正确答案 ' + q.a.map(function (i) { return String.fromCharCode(65 + i); }).join('、') + ' · ' + esc(q.e) + '</div>' +
        '<div class="foot"><a class="chip" href="#/chapter/' + q.ch + '">第 ' + CH[q.ch].no + ' 章</a><button class="rm" data-act="remove-wrong" data-q="' + id + '">移出错题本</button></div></div>';
    }).join('');

    const logs = [];
    for (let i = 0; i < 7; i++) logs.push(addDays(todayStr(), -i));
    const logRows = logs.map(function (d) {
      const l = state.logs[d] || { min: 0, quiz: 0, cards: 0, chapters: 0 };
      return '<tr><td>' + fmtMD(d) + ' 周' + weekdayCN(d) + '</td><td>' + (l.min || 0) + ' 分钟</td><td>' + (l.quiz || 0) + ' 题</td><td>' + (l.cards || 0) + ' 张</td><td>' + (l.chapters || 0) + ' 章</td></tr>';
    }).join('');

    return '' +
      '<div class="page-head"><div><div class="eyebrow">Analytics</div><h1>学习数据</h1><div class="sub">连续 ' + calcStreak() + ' 天学习 · 累计 ' + fmtMin(totalMin) + '。数据只保存在本机浏览器。</div></div>' +
        (Object.keys(state.wrong).length ? '<button class="btn primary" data-act="quiz-start" data-mode="wrong">清一次错题 ' + icon('arrow') + '</button>' : '') +
      '</div>' +
      '<div class="stat-wide">' +
        '<div class="stat"><div class="k">累计专注</div><div class="v"><b>' + Math.round(totalMin / 60) + '</b><span>小时</span></div><div class="stat-foot">' + fmtMin(totalMin) + '</div></div>' +
        '<div class="stat"><div class="k">学习天数</div><div class="v"><b>' + days + '</b><span>天</span></div><div class="stat-foot">最长连续 ' + Math.max(calcStreak(), longestStreak()) + ' 天</div></div>' +
        '<div class="stat"><div class="k">完成章节</div><div class="v"><b>' + done + '</b><span>/ ' + CHAPTERS.length + '</span></div><div class="stat-foot">总进度 ' + Math.round(done / CHAPTERS.length * 100) + '%</div></div>' +
        '<div class="stat"><div class="k">答题正确率</div><div class="v"><b>' + acc + '</b><span>%</span></div><div class="stat-foot">已答 ' + seen + ' 题 · 错题 ' + Object.keys(state.wrong).length + '</div></div>' +
      '</div>' +
      '<div class="two-col">' +
        '<div class="card"><div class="card-head"><h2>最近 14 天</h2><span class="chip gold">目标 ' + state.config.dailyMin + ' 分钟/天</span></div>' + renderChart() +
          '<div style="margin-top:14px">' + subjBlocks + '</div>' +
        '</div>' +
        '<div class="card"><div class="card-head"><h2>薄弱章节</h2><span class="chip">按正确率</span></div>' + weakHtml +
          '<div class="section-title" style="margin:16px 0 4px"><h2 style="font-size:14px">最近 7 天</h2></div>' +
          '<table class="log-table"><thead><tr><th>日期</th><th>时长</th><th>答题</th><th>卡片</th><th>章节</th></tr></thead><tbody>' + logRows + '</tbody></table>' +
        '</div>' +
      '</div>' +
      '<div class="section-title"><h2>错题本</h2><span class="hint">共 ' + Object.keys(state.wrong).length + ' 题 · 答对后自动移除</span></div>' +
      (wrongHtml ? '<div class="card">' + wrongHtml + '</div>' : '<div class="empty"><b>错题本是空的</b>保持下去。做错的题会自动收进这里，方便集中复盘。</div>');
  }

  /* ---------------- Settings ---------------- */
  function renderSettings() {
    const minOpts = [30, 45, 60, 90, 120].map(function (m) {
      return '<option value="' + m + '"' + (state.config.dailyMin === m ? ' selected' : '') + '>' + m + ' 分钟</option>';
    }).join('');

    return '' +
      '<div class="page-head"><div><div class="eyebrow">Preferences</div><h1>设置</h1><div class="sub">调整考试日期后，学习路径会按新日期重新计算。</div></div></div>' +
      '<div class="settings-grid">' +
        '<div class="card">' +
          '<div class="card-head"><h2>备考设置</h2></div>' +
          '<form id="settingsForm">' +
            '<div class="form-grid">' +
              '<div class="field full"><label>称呼（可选）</label><input class="input" id="setName" maxlength="20" value="' + esc(state.config.name) + '" placeholder="例如：小 A"></div>' +
              '<div class="field"><label>考试日期</label><input class="input" type="date" id="setExamDate" value="' + esc(state.config.examDate) + '"><div class="help">默认按 2027 年 11 月中旬预估，官方公布后请修改。</div></div>' +
              '<div class="field"><label>每日目标</label><select class="select" id="setDailyMin">' + minOpts + '</select><div class="help">建议 45 分钟：25 分钟精讲 + 10 分钟卡片 + 10 分钟刷题。</div></div>' +
              '<div class="field"><label>报考专业</label><input class="input" value="工商管理" disabled></div>' +
              '<div class="field"><label>计划开始日</label><input class="input" value="' + esc(fmtCN(state.startedAt)) + '" disabled><div class="help">重置数据后可重新设定。</div></div>' +
            '</div>' +
            '<div class="form-actions"><button class="btn primary" type="submit">保存设置</button><a class="btn ghost" href="#/plan">查看计划</a></div>' +
          '</form>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><h2>考试信息</h2><span class="chip">中级</span></div>' +
          '<div class="info-list">' +
            '<div class="info-row"><span class="b"></span><span>考试科目：《经济基础知识》+《工商管理专业知识和实务》，两科均需达到合格线。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>满分均为 140 分，合格标准通常为 84 分（满分的 60%）。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>题型：单选题、多选题；工商管理实务另含案例分析题（以客观题形式作答）。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>成绩实行 2 年滚动管理，须在连续两个考试年度内通过全部科目。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>' + state.config.examDate.slice(0, 4) + ' 年具体考试日期、大纲与教材以官方通知为准；本系统内容依据近年大纲整理。</span></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="settings-grid" style="margin-top:14px">' +
        '<div class="card danger-card">' +
          '<div class="card-head"><h2>数据管理</h2></div>' +
          '<p>学习记录保存在当前浏览器（localStorage）。换设备或清理浏览器前，请先导出备份。</p>' +
          '<div class="data-actions">' +
            '<button class="btn ghost sm" data-act="export">' + icon('download') + ' 导出数据</button>' +
            '<button class="btn ghost sm" data-act="import">' + icon('upload') + ' 导入数据</button>' +
            '<button class="btn red sm" data-act="reset">' + icon('trash') + ' 清空重置</button>' +
            '<input type="file" id="importFile" accept="application/json" hidden>' +
          '</div>' +
        '</div>' +
        '<div class="card">' +
          '<div class="card-head"><h2>怎么用</h2></div>' +
          '<div class="info-list">' +
            '<div class="info-row"><span class="b"></span><span>每天打开「概览」，按今日任务完成一章精讲、一轮卡片、10 道题。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>每章先勾考点，再点「标记本章已掌握」，系统才会解锁这一章的记忆卡。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>错题会自动进入错题本；答对一次就移出，保持错题本“干净”。</span></div>' +
            '<div class="info-row"><span class="b"></span><span>计划不必追赶。中断几天后，从下一个未完成章节继续即可，节奏比速度重要。</span></div>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  /* ---------------- Timer ---------------- */
  let timer = { duration: 25 * 60, left: 25 * 60, running: false, handle: null };

  function updateTimerDisplay() {
    const mm = Math.floor(timer.left / 60), ss = timer.left % 60;
    $$('[data-timer-text]').forEach(function (el) { el.textContent = pad2(mm) + ':' + pad2(ss); });
    $$('[data-timer-toggle]').forEach(function (el) { el.textContent = timer.running ? '暂停' : '开始'; });
    $$('[data-timer-state]').forEach(function (el) { el.textContent = timer.running ? '专注中' : '未开始'; });
    $$('[data-timer-duration]').forEach(function (el) { el.textContent = (timer.duration / 60) + ' 分钟'; });
    $$('[data-min]').forEach(function (el) { el.classList.toggle('on', Number(el.getAttribute('data-min')) === timer.duration / 60); });
  }
  function startTimer() {
    if (timer.running) return;
    if (timer.left <= 0) timer.left = timer.duration;
    timer.running = true;
    timer.handle = setInterval(function () {
      timer.left--;
      if (timer.left <= 0) {
        const mins = Math.round(timer.duration / 60);
        timer.running = false;
        clearInterval(timer.handle);
        timer.handle = null;
        timer.left = timer.duration;
        logToday({ min: mins });
        toast('专注完成，已记录 ' + mins + ' 分钟');
        renderAll(false);
        return;
      }
      updateTimerDisplay();
    }, 1000);
    updateTimerDisplay();
  }
  function pauseTimer() {
    timer.running = false;
    if (timer.handle) clearInterval(timer.handle);
    timer.handle = null;
    updateTimerDisplay();
  }
  function toggleTimer() { if (timer.running) pauseTimer(); else startTimer(); }
  function resetTimer() { pauseTimer(); timer.left = timer.duration; updateTimerDisplay(); }
  function setTimer(min) {
    if (timer.running) pauseTimer();
    timer.duration = min * 60;
    timer.left = timer.duration;
    updateTimerDisplay();
  }

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function toast(msg) {
    const wrap = $('#toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 2400);
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { wrap.innerHTML = ''; }, 2600);
  }

  /* ---------------- Actions ---------------- */
  function handleAction(act, ds) {
    switch (act) {
      case 'timer-toggle': toggleTimer(); break;
      case 'timer-reset': resetTimer(); break;
      case 'set-timer': setTimer(Number(ds.min)); break;
      case 'log-15': logToday({ min: 15 }); toast('已补记 15 分钟'); renderAll(false); break;
      case 'log-custom': {
        const v = window.prompt('补记多少分钟？（1–600）', '30');
        if (v === null) break;
        const n = Math.round(Number(v));
        if (!n || n < 1 || n > 600) { toast('请输入 1–600 之间的分钟数'); break; }
        logToday({ min: n });
        toast('已补记 ' + n + ' 分钟');
        renderAll(false);
        break;
      }
      case 'tab':
        chapterFilter.tab = ds.tab;
        renderPage();
        break;
      case 'toggle-point': {
        const id = ds.ch, i = Number(ds.i);
        const rec = ensureChapter(id);
        rec.points[i] = !rec.points[i];
        save();
        renderPage();
        break;
      }
      case 'mark-done': {
        const id = ds.ch;
        const rec = ensureChapter(id);
        if (rec.done) {
          rec.done = false;
          delete rec.doneAt;
          toast('已取消本章的掌握标记');
        } else {
          const wasToday = rec.doneAt === todayStr();
          rec.done = true;
          rec.doneAt = todayStr();
          CH[id].points.forEach(function (_, i) { rec.points[i] = true; });
          if (!wasToday) logToday({ chapters: 1 });
          toast('第 ' + CH[id].no + ' 章已标记掌握，记忆卡已解锁');
        }
        save();
        renderAll(false);
        break;
      }
      case 'quiz-start': startQuiz(ds.mode); break;
      case 'quiz-start-chapter': startQuiz('chapter'); break;
      case 'quiz-chapter': startQuiz('chapter', ds.ch); break;
      case 'quiz-select': selectOption(Number(ds.i)); break;
      case 'quiz-check': checkAnswer(); break;
      case 'quiz-next': nextQuestion(); break;
      case 'quiz-again': {
        const mode = quizSession ? quizSession.mode : 'random';
        const ch = quizSession ? quizSession.chapter : '';
        quizSession = null;
        startQuiz(mode, ch);
        break;
      }
      case 'quiz-quit':
        if (window.confirm('退出本次练习？已答题目会保留记录。')) {
          quizSession = null;
          go('#/quiz');
        }
        break;
      case 'quiz-back':
        quizSession = null;
        go('#/quiz');
        break;
      case 'card-start': startCards(ds.mode || 'all'); break;
      case 'card-start-ch': startCards('chapter', ds.ch); break;
      case 'card-flip': flipCard(); break;
      case 'card-grade': gradeCard(ds.g); break;
      case 'card-quit':
        cardSession = null;
        go('#/cards');
        break;
      case 'card-back':
        cardSession = null;
        renderPage();
        break;
      case 'remove-wrong':
        delete state.wrong[ds.q];
        save();
        renderPage();
        break;
      case 'export': exportData(); break;
      case 'import': {
        const f = $('#importFile');
        if (f) f.click();
        break;
      }
      case 'reset': resetData(); break;
      default: break;
    }
  }

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    if (act) handleAction(act, el.dataset);
  });

  /* ---------------- Data import / export ---------------- */
  function exportData() {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = '中级经济师学习数据-' + todayStr() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast('数据已导出');
    } catch (e) { toast('导出失败，请换一个浏览器试试'); }
  }

  function importData(file) {
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || !data.config || !data.config.examDate) throw new Error('bad');
        if (!window.confirm('导入会覆盖当前学习记录，确定继续吗？')) return;
        state = normalizeState(data);
        planCache = null;
        quizSession = null;
        cardSession = null;
        save();
        renderAll(true);
        toast('数据已导入');
      } catch (e) {
        toast('文件格式不正确，请选择本系统导出的 JSON');
      }
    };
    reader.readAsText(file);
  }

  function resetData() {
    if (!window.confirm('确定清空全部学习记录吗？此操作不可撤销，建议先导出备份。')) return;
    if (!window.confirm('再确认一次：所有章节、笔记、错题和统计都会删除。')) return;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    state = baseState();
    planCache = null;
    quizSession = null;
    cardSession = null;
    save();
    renderAll(true);
    toast('已重置，开始新的备考计划');
  }

  /* ---------------- Global events ---------------- */
  document.addEventListener('input', function (e) {
    if (e.target.id === 'chapterSearch') {
      chapterFilter.q = e.target.value;
      filterChapters();
    }
    if (e.target.hasAttribute('data-notes')) onNoteInput(e);
  });

  document.addEventListener('submit', function (e) {
    if (e.target.id !== 'settingsForm') return;
    e.preventDefault();
    const name = ($('#setName') || {}).value || '';
    const date = ($('#setExamDate') || {}).value || '';
    const min = Number(($('#setDailyMin') || {}).value || 45);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('请选择有效的考试日期'); return; }
    if (diffDays(todayStr(), date) < 1) { toast('考试日期需要晚于今天'); return; }
    state.config.name = name.trim();
    state.config.examDate = date;
    state.config.dailyMin = clamp(min, 10, 300);
    planCache = null;
    save();
    renderAll(true);
    toast('设置已保存，学习计划已更新');
  });

  document.addEventListener('change', function (e) {
    if (e.target.id === 'importFile' && e.target.files && e.target.files[0]) {
      importData(e.target.files[0]);
      e.target.value = '';
    }
  });

  document.addEventListener('keydown', function (e) {
    const tag = (e.target.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const r = route();
    if (r.page === 'quiz' && quizSession && !quizSession.finished) {
      const n = Number(e.key);
      if (n >= 1 && n <= 4) { e.preventDefault(); selectOption(n - 1); return; }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (quizSession.checked) nextQuestion(); else checkAnswer();
        return;
      }
    }
    if (r.page === 'cards' && cardSession && !cardSession.done && !cardSession.flipped) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipCard(); }
    }
  });

  window.addEventListener('hashchange', function () { renderAll(true); });

  /* ---------------- Boot ---------------- */
  if (!location.hash) {
    location.replace('#/dashboard');
  }
  renderAll(true);
})();
