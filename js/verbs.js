// Verbs: every verb from the course in one place, how conjugation works,
// full tables for each verb, and three conjugation games.

import { UNITS } from './content.js';
import { esc, ICON } from './exercises.js';
import { hud, makeClock, scorer, gameOver, shuffle } from './games.js';
import {
  VERBS, VERB_BY_ID, PERSONS, TENSES, ENDINGS, regularForms, verbUnits, metVerbs, reachedTenses, checkForm, personsFor,
} from './verbs-data.js';

const GAME_SECONDS = 60;
const CORE = ['ser', 'estar', 'ter', 'ir', 'fazer', 'falar', 'comer', 'partir'];

export const VERB_GAMES = [
  { id: 'pick', emoji: '🎯', title: 'Conjugar', desc: 'See "nós + comer", pick the right form.' },
  { id: 'type', emoji: '⌨️', title: 'Escreve', desc: 'Same idea, but you type the form yourself.' },
  { id: 'who', emoji: '👂', title: 'Quem?', desc: 'Hear a form, say who is doing it.' },
];

const GROUPS = [
  { title: 'The big irregulars', test: (v) => !v.regular && !['dormir', 'preferir', 'sentir', 'pedir', 'ouvir', 'conhecer'].includes(v.id) },
  { title: 'Nearly regular (only eu changes)', test: (v) => ['dormir', 'preferir', 'sentir', 'pedir', 'ouvir', 'conhecer'].includes(v.id) },
  { title: 'Regular -ar verbs', test: (v) => v.regular && v.group === 'ar' },
  { title: 'Regular -er verbs', test: (v) => v.regular && v.group === 'er' },
  { title: 'Regular -ir verbs', test: (v) => v.regular && v.group === 'ir' },
];

function startedIds(state) {
  return new Set([...state.cards.values()].filter((c) => c.s).map((c) => c.id));
}

function prefs(state) {
  return (state.stats.verbPrefs ||= {});
}

/** Pick which forms to show the stem / ending split on. */
function formHtml(v, tense, i) {
  const form = v.tables[tense][i];
  if (v.irregular[tense][i]) return `<b class="irr">${esc(form)}</b>`;
  const end = ENDINGS[v.group][tense][i];
  return form.endsWith(end) ? `${esc(form.slice(0, -end.length))}<b>${esc(end)}</b>` : esc(form);
}

function wireSay(app, d) {
  app.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', (e) => {
    e.preventDefault();
    d.say(b.dataset.say);
  }));
}

// ---------------- router ----------------

export function renderVerbs(app, arg, arg2, arg3, d) {
  if (!arg) return verbList(app, d);
  if (arg === 'how') return howPage(app, d);
  if (arg === 'play') return arg2 ? playGame(app, arg2, arg3 || 'mine', d) : playMenu(app, d);
  const v = VERB_BY_ID.get(arg);
  if (!v) { d.go('verbs', true); return null; }
  return verbPage(app, v, d);
}

// ---------------- list ----------------

function verbList(app, d) {
  const where = verbUnits(UNITS);
  const met = new Set(metVerbs(UNITS, startedIds(d.state)).map((v) => v.id));
  const filter = prefs(d.state).listMet ? 'met' : 'all';
  const shown = (v) => filter === 'all' || met.has(v.id);
  const chip = (v) => met.has(v.id) ? '<span class="chip known">met</span>'
    : where.has(v.id) ? `<span class="chip">unit ${where.get(v.id)}</span>` : '<span class="chip">extra</span>';
  app.innerHTML = `<a class="back" href="#/home">‹ Home</a><h1>Verbos 🔤</h1>
    <p class="muted">Every verb in the course in one place. Tap one to see all its forms.</p>
    <div class="tiles verb-tiles">
      <a href="#/verbs/how"><span>📐</span>How verbs work</a>
      <a href="#/verbs/play"><span>🎮</span>Games</a>
    </div>
    <div class="seg" role="group" aria-label="Which verbs">
      <button class="${filter === 'all' ? 'on' : ''}" data-filter="all">All ${VERBS.length}</button>
      <button class="${filter === 'met' ? 'on' : ''}" data-filter="met">Met so far (${met.size})</button>
    </div>
    ${GROUPS.map((g) => {
      const list = VERBS.filter((v) => g.test(v) && shown(v));
      if (!list.length) return '';
      return `<h2 class="level-head">${esc(g.title)}</h2><div class="card verb-list">${list.map((v) => `
        <a class="verb-row" href="#/verbs/${v.id}"><span class="pt">${esc(v.inf)}</span><span class="en">${esc(v.en)}</span>${chip(v)}</a>`).join('')}</div>`;
    }).join('')}
    ${filter === 'met' && !met.size ? '<p class="muted">No verbs yet. They turn up as you work through the units.</p>' : ''}
    <p class="muted small">"Met" means you've started the unit where the verb first appears. Unit numbers show where the rest are coming.</p>`;
  app.querySelectorAll('[data-filter]').forEach((b) => b.addEventListener('click', async () => {
    prefs(d.state).listMet = b.dataset.filter === 'met';
    await d.store.saveStats();
    verbList(app, d);
  }));
  return null;
}

// ---------------- how verbs work ----------------

function howPage(app, d) {
  const endTable = (tense) => `<table class="conj endings"><tr><td></td><td><b>-ar</b><br><span class="muted small">falar</span></td><td><b>-er</b><br><span class="muted small">comer</span></td><td><b>-ir</b><br><span class="muted small">partir</span></td></tr>
    ${PERSONS.map((p, i) => `<tr><td>${esc(p.label)}</td>${['ar', 'er', 'ir'].map((g) => `<td>-${esc(ENDINGS[g][tense][i])}</td>`).join('')}</tr>`).join('')}</table>`;
  app.innerHTML = `<a class="back" href="#/verbs">‹ Verbos</a><h1>How verbs work</h1>
    <section class="card lesson-body">
      <h2>The base form</h2>
      <p>Every verb has a dictionary form, the <b>infinitive</b>. It always ends in <b>-ar</b>, <b>-er</b> or <b>-ir</b>: <i>falar</i> (to speak), <i>comer</i> (to eat), <i>partir</i> (to leave).</p>
      <p>Chop off the last two letters and you have the <b>stem</b>: <i>fal-</i>, <i>com-</i>, <i>part-</i>. Then add an <b>ending</b> that says <b>who</b> and <b>when</b>.</p>
      <p class="verb-eq"><span>fal</span> + <b>amos</b> = <i>falamos</i> · we speak</p>
    </section>
    <section class="card lesson-body">
      <h2>Five people to learn</h2>
      <table class="conj">${PERSONS.map((p) => `<tr><td><b>${esc(p.label)}</b></td><td>${esc(p.en)}</td></tr>`).join('')}</table>
      <p><b>você</b> uses the ele / ela form and <b>vocês</b> uses the eles / elas form. That's why there are five forms, not seven.</p>
      <p>Because the ending already says who, Portuguese usually <b>drops the pronoun</b>: <i>Falo inglês</i> rather than <i>Eu falo inglês</i>.</p>
      <p class="muted small">Old books also show <i>vós</i> (you all). You can ignore it: nobody uses it in everyday speech.</p>
    </section>
    <section class="card lesson-body">
      <h2>Presente</h2><p class="muted small">${esc(TENSES[0].gloss)} · unit 8</p>
      ${endTable('pres')}
      <p>-er and -ir only differ in the <b>nós</b> form: <i>comemos</i> vs <i>partimos</i>.</p>
    </section>
    <section class="card lesson-body">
      <h2>Pretérito perfeito (past)</h2><p class="muted small">${esc(TENSES[1].gloss)} · unit 14</p>
      ${endTable('past')}
      <p>In Portugal the -ar <b>nós</b> forms differ by an accent: <i>falamos</i> (we speak) and <i>falámos</i> (we spoke).</p>
      <p>Spelling keeps the sound: <i>chegar → cheguei</i>, <i>ficar → fiquei</i>, <i>almoçar → almocei</i>.</p>
    </section>
    <section class="card lesson-body">
      <h2>Imperfeito (used to / was doing)</h2><p class="muted small">${esc(TENSES[2].gloss)} · bonus, beyond the units</p>
      ${endTable('imp')}
      <p>The easiest tense: only <i>ser (era)</i>, <i>ter (tinha)</i>, <i>vir (vinha)</i> and <i>pôr (punha)</i> are irregular. <b>eu</b> and <b>ele</b> share one form, so you'll often hear the pronoun used.</p>
      <p>You already know one: <i>queria</i> ("I'd like") is the imperfeito of <i>querer</i>.</p>
    </section>
    <section class="card lesson-body">
      <h2>Irregular verbs</h2>
      <p>The most common verbs (<i>ser, estar, ter, ir, fazer…</i>) break the pattern, because they're used so much they wore down over time. In the verb tables, forms that break the pattern are <b class="irr">highlighted</b>, and regular ones show their ending in bold.</p>
      <p><a href="#/verbs">See all the verbs ›</a></p>
    </section>`;
  wireSay(app, d);
  return null;
}

// ---------------- one verb ----------------

function verbPage(app, v, d) {
  const where = verbUnits(UNITS).get(v.id);
  const met = metVerbs(UNITS, startedIds(d.state)).some((x) => x.id === v.id);
  const kind = v.regular ? `Regular -${v.group} verb` : v.irregular.pres.filter(Boolean).length === 1 && !v.irregular.past.some(Boolean) ? `-${v.group} verb, irregular in the eu form` : 'Irregular verb';
  app.innerHTML = `<a class="back" href="#/verbs">‹ Verbos</a>
    <div class="verb-head"><h1>${esc(v.inf)}</h1><button class="icon-btn" data-say="${esc(v.inf)}" aria-label="Play">${ICON.play}</button></div>
    <p class="lead">${esc(v.en)}</p>
    <p class="muted small">${esc(kind)} · stem <b>${esc(v.inf.slice(0, -2))}-</b> · ${met ? 'met in your units' : where ? `first appears in unit ${where}` : 'not in the units yet (extra)'}</p>
    ${v.note ? `<p class="hint">💡 ${esc(v.note)}</p>` : ''}
    <section class="card example"><button class="icon-btn inline" data-say="${esc(v.exPt)}" aria-label="Play">${ICON.play}</button>
      <span><span class="pt">${esc(v.exPt)}</span><span class="en block">${esc(v.exEn)}</span></span></section>
    ${TENSES.map((t) => `<section class="card">
      <h2>${esc(t.title)} <span class="muted small">${esc(t.en.toLowerCase())}</span></h2>
      <p class="muted small">${esc(t.gloss)}</p>
      <table class="conj verb-table">${PERSONS.map((p, i) => `<tr data-say="${esc(`${p.say[0]} ${v.tables[t.id][i]}`)}">
        <td class="muted">${esc(p.label)}</td><td class="form">${formHtml(v, t.id, i)}</td>
        <td><span class="icon-btn inline small-play" aria-hidden="true">${ICON.play}</span></td></tr>`).join('')}</table>
    </section>`).join('')}
    <a class="btn primary big" href="#/verbs/play/pick/${v.id}">Practise ${esc(v.inf)}</a>
    <p class="muted small">Tap a row to hear it. ${v.regular ? 'Bold = the ending.' : 'Highlighted = breaks the regular pattern.'}</p>`;
  app.querySelectorAll('tr[data-say]').forEach((r) => r.addEventListener('click', () => d.say(r.dataset.say)));
  app.querySelectorAll('button[data-say]').forEach((b) => b.addEventListener('click', () => d.say(b.dataset.say)));
  return null;
}

// ---------------- game menu ----------------

/** The pool and tenses a game draws from. */
export function gamePool(state, scope) {
  const ids = startedIds(state);
  const reached = reachedTenses(UNITS, ids).map((t) => t.id);
  const p = state.stats.verbPrefs || {};
  let tenses = (p.tenses || reached).filter((t) => TENSES.some((x) => x.id === t));
  if (!tenses.length) tenses = ['pres'];
  if (VERB_BY_ID.has(scope)) return { verbs: [VERB_BY_ID.get(scope)], tenses, fallback: false };
  if (scope === 'all') return { verbs: VERBS, tenses, fallback: false };
  const met = metVerbs(UNITS, ids);
  return met.length >= 4 ? { verbs: met, tenses, fallback: false } : { verbs: CORE.map((id) => VERB_BY_ID.get(id)), tenses, fallback: true };
}

function playMenu(app, d) {
  const p = prefs(d.state);
  const scope = p.scope || 'mine';
  const reached = reachedTenses(UNITS, startedIds(d.state)).map((t) => t.id);
  const on = p.tenses || (reached.length ? reached : ['pres']);
  const mine = gamePool(d.state, 'mine');
  const best = (id) => d.state.stats.games?.[`verbs-${id}`] || 0;
  app.innerHTML = `<a class="back" href="#/verbs">‹ Verbos</a><h1>Verb games 🎮</h1>
    <p class="muted">60-second rounds. They build speed and don't touch your review schedule.</p>
    <section class="card">
      <h2>Which verbs</h2>
      <div class="seg" role="group">
        <button class="${scope === 'mine' ? 'on' : ''}" data-scope="mine">${mine.fallback ? 'Core 8' : `Met so far (${mine.verbs.length})`}</button>
        <button class="${scope === 'all' ? 'on' : ''}" data-scope="all">All ${VERBS.length}</button>
      </div>
      ${mine.fallback && scope === 'mine' ? '<p class="muted small">You haven\'t met many verbs yet, so this uses the 8 most useful ones.</p>' : ''}
      <h2>Tenses</h2>
      <div class="checks">${TENSES.map((t) => `<label><input type="checkbox" data-tense="${t.id}" ${on.includes(t.id) ? 'checked' : ''}>
        ${esc(t.title)} <span class="muted small">${t.unit ? `unit ${t.unit}${reached.includes(t.id) ? '' : ', not reached yet'}` : 'bonus'}</span></label>`).join('')}</div>
    </section>
    ${VERB_GAMES.map((g) => `<a class="card game-card" href="#/verbs/play/${g.id}/${scope}">
      <span class="game-emoji">${g.emoji}</span>
      <span><b>${esc(g.title)}</b><span class="muted small block">${esc(g.desc)}</span></span>
      <span class="best">🏆 ${best(g.id)}</span></a>`).join('')}`;
  app.querySelectorAll('[data-scope]').forEach((b) => b.addEventListener('click', async () => {
    p.scope = b.dataset.scope;
    await d.store.saveStats();
    playMenu(app, d);
  }));
  app.querySelectorAll('[data-tense]').forEach((c) => c.addEventListener('change', async () => {
    const picked = [...app.querySelectorAll('[data-tense]:checked')].map((x) => x.dataset.tense);
    if (!picked.length) { c.checked = true; return; }
    p.tenses = picked;
    await d.store.saveStats();
  }));
  return null;
}

// ---------------- questions ----------------

/** Random question: a verb, tense and person, never the same as last time. */
export function makeQuestion(pool, last, rand = Math.random) {
  let q;
  let tries = 0;
  do {
    const v = pool.verbs[Math.floor(rand() * pool.verbs.length)];
    const tense = pool.tenses[Math.floor(rand() * pool.tenses.length)];
    const p = Math.floor(rand() * PERSONS.length);
    const who = PERSONS[p].say[Math.floor(rand() * PERSONS[p].say.length)];
    q = { v, tense, p, who, form: v.tables[tense][p] };
  } while (last && q.form === last.form && ++tries < 10);
  return q;
}

/** Three wrong answers that look plausible: other persons, other tenses, and the "regular" mistake. */
export function formDistractors(q) {
  const { v, tense, p } = q;
  const right = new Set([v.tables[tense][p], ...(v.accept[tense]?.[p] || [])]);
  const cands = [];
  if (v.irregular[tense][p] && v.id !== 'por') cands.push(regularForms(v.inf, tense)[p]);
  cands.push(...v.tables[tense]);
  for (const t of TENSES) if (t.id !== tense) cands.push(v.tables[t.id][p]);
  const uniq = [...new Set(cands)].filter((f) => !right.has(f));
  const first = uniq[0] && v.irregular[tense][p] ? [uniq[0]] : [];
  const rest = shuffle(uniq.slice(first.length));
  return [...first, ...rest].slice(0, 3);
}

function promptHtml(q) {
  const t = TENSES.find((x) => x.id === q.tense);
  return `<div class="verb-q">
      <span class="chip">${esc(t.title)}</span>
      <p class="verb-q-main"><span class="muted">${esc(q.who)}</span> + <b>${esc(q.v.inf)}</b></p>
      <p class="muted small">${esc(q.v.en)}</p>
    </div>`;
}

// ---------------- games ----------------

function playGame(app, game, scope, d) {
  const pool = gamePool(d.state, scope);
  const back = '#/verbs/play';
  const again = `#/verbs/play/${game}/${scope}`;
  if (game === 'pick') return pickGame(app, pool, d, back, again);
  if (game === 'type') return typeGame(app, pool, d, back, again);
  if (game === 'who') return whoGame(app, pool, d, back, again);
  d.go('verbs/play', true);
  return null;
}

function recap(missed) {
  return missed.length ? `<ul class="item-list small">${missed.slice(-6).map((m) => `<li><span class="pt">${esc(m.who)} ${esc(m.form)}</span>
    <span class="en">${esc(m.v.inf)} · ${esc(TENSES.find((t) => t.id === m.tense).title)}</span></li>`).join('')}</ul>` : '';
}

function pickGame(app, pool, d, back, again) {
  app.innerHTML = `<div class="game">${hud('🎯 Conjugar', back)}<div class="game-body">
    <div data-out="q"></div><div class="choices pt" data-out="opts"></div></div></div>`;
  const sc = scorer(app);
  let over = false;
  let q = null;
  const missed = [];

  function next() {
    if (over) return;
    q = makeQuestion(pool, q);
    const opts = shuffle([q.form, ...formDistractors(q)]);
    app.querySelector('[data-out="q"]').innerHTML = promptHtml(q);
    app.querySelector('[data-out="opts"]').innerHTML = opts.map((o) => `<button class="choice" data-form="${esc(o)}">${esc(o)}</button>`).join('');
  }

  app.querySelector('[data-out="opts"]').addEventListener('click', (ev) => {
    const b = ev.target.closest('.choice');
    if (!b || over || b.disabled) return;
    const all = app.querySelectorAll('.choice');
    all.forEach((x) => { x.disabled = true; });
    d.say(`${q.who} ${q.form}`);
    if (checkForm(q.v, q.tense, q.p, b.dataset.form) === 'correct') { b.classList.add('right'); sc.hit(); setTimeout(next, 550); }
    else {
      b.classList.add('wrong');
      [...all].find((x) => x.dataset.form === q.form)?.classList.add('right');
      missed.push(q);
      sc.miss();
      setTimeout(next, 1500);
    }
  });

  next();
  const stop = makeClock(app, GAME_SECONDS, () => { over = true; d.stopSpeaking(); gameOver(app, d, 'verbs-pick', sc.s, again, recap(missed), back); });
  return () => { over = true; stop(); };
}

function typeGame(app, pool, d, back, again) {
  app.innerHTML = `<div class="game">${hud('⌨️ Escreve', back)}<div class="game-body">
    <div data-out="q"></div>
    <form class="num-form"><input autocomplete="off" autocapitalize="off" spellcheck="false" lang="pt-PT" data-in="ans" placeholder="type the verb">
      <button class="btn primary" type="submit">OK</button></form>
    <div class="accent-keys">${['á', 'à', 'â', 'ã', 'ç', 'é', 'ê', 'í', 'ó', 'ô', 'õ', 'ú'].map((c) => `<button type="button" class="tile" data-key="${c}">${c}</button>`).join('')}</div>
    <p class="center" data-out="fb"></p>
    <button class="btn ghost small" data-act="skip">Skip</button></div></div>`;
  const sc = scorer(app);
  const input = app.querySelector('[data-in="ans"]');
  const fb = app.querySelector('[data-out="fb"]');
  let over = false;
  let q = null;
  const missed = [];

  function next() {
    if (over) return;
    q = makeQuestion(pool, q);
    app.querySelector('[data-out="q"]').innerHTML = promptHtml(q);
    input.value = '';
    input.focus();
  }

  app.querySelector('.accent-keys').addEventListener('click', (ev) => {
    const k = ev.target.closest('[data-key]');
    if (!k) return;
    const s = input.selectionStart ?? input.value.length;
    input.value = input.value.slice(0, s) + k.dataset.key + input.value.slice(input.selectionEnd ?? s);
    input.focus();
    input.setSelectionRange(s + 1, s + 1);
  });
  app.querySelector('[data-act="skip"]').addEventListener('click', () => {
    if (!q || over) return;
    fb.innerHTML = `It was <b>${esc(q.who)} ${esc(q.form)}</b>`;
    missed.push(q);
    sc.miss();
    next();
  });
  app.querySelector('.num-form').addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (over || !q || !input.value.trim()) return;
    const r = checkForm(q.v, q.tense, q.p, input.value);
    d.say(`${q.who} ${q.form}`);
    if (r === 'correct') { fb.innerHTML = `✅ ${esc(q.who)} <b>${esc(q.form)}</b>`; sc.hit(); }
    else if (r === 'accent') { fb.innerHTML = `✅ Check the accent: <b>${esc(q.form)}</b>`; sc.hit(); }
    else {
      fb.innerHTML = `❌ It was <b>${esc(q.who)} ${esc(q.form)}</b>`;
      missed.push(q);
      sc.miss();
    }
    next();
  });

  next();
  const stop = makeClock(app, GAME_SECONDS, () => { over = true; d.stopSpeaking(); gameOver(app, d, 'verbs-type', sc.s, again, recap(missed), back); });
  return () => { over = true; stop(); };
}

function whoGame(app, pool, d, back, again) {
  app.innerHTML = `<div class="game">${hud('👂 Quem?', back)}<div class="game-body">
    <div class="verb-q"><span class="chip" data-out="tense"></span>
      <p class="verb-q-main"><button class="icon-btn big" data-act="replay" aria-label="Play again">${ICON.play}</button></p>
      <p class="verb-q-form" data-out="form"></p><p class="muted small" data-out="inf"></p></div>
    <div class="choices" data-out="opts">${PERSONS.map((p, i) => `<button class="choice" data-p="${i}">${esc(p.label)} <small>${esc(p.en)}</small></button>`).join('')}</div>
    <p class="muted small center">Who is doing it?</p></div></div>`;
  const sc = scorer(app);
  let over = false;
  let q = null;
  const missed = [];
  const btns = [...app.querySelectorAll('[data-p]')];

  function next() {
    if (over) return;
    q = makeQuestion(pool, q);
    btns.forEach((b) => { b.disabled = false; b.classList.remove('right', 'wrong'); });
    app.querySelector('[data-out="tense"]').textContent = TENSES.find((t) => t.id === q.tense).title;
    app.querySelector('[data-out="form"]').textContent = q.form;
    app.querySelector('[data-out="inf"]').textContent = `${q.v.inf} · ${q.v.en}`;
    d.say(q.form);
  }

  app.querySelector('[data-act="replay"]').addEventListener('click', () => q && d.say(q.form));
  app.querySelector('[data-out="opts"]').addEventListener('click', (ev) => {
    const b = ev.target.closest('.choice');
    if (!b || over || b.disabled) return;
    btns.forEach((x) => { x.disabled = true; });
    const ok = personsFor(q.v, q.tense, q.form);
    if (ok.includes(Number(b.dataset.p))) {
      b.classList.add('right');
      ok.forEach((i) => btns[i].classList.add('right'));
      sc.hit();
      setTimeout(next, ok.length > 1 ? 1100 : 500);
    } else {
      b.classList.add('wrong');
      ok.forEach((i) => btns[i].classList.add('right'));
      missed.push(q);
      sc.miss();
      setTimeout(next, 1400);
    }
  });

  next();
  const stop = makeClock(app, GAME_SECONDS, () => { over = true; d.stopSpeaking(); gameOver(app, d, 'verbs-who', sc.s, again, recap(missed), back); });
  return () => { over = true; stop(); };
}
