// Verb reference data and a small conjugation engine (European Portuguese).
// Regular verbs are generated from their ending; irregular verbs list only the
// tenses that break the pattern. Pure module: no DOM, so it can be tested in Node.

export const PERSONS = [
  { id: 'eu', label: 'eu', en: 'I', say: ['eu'] },
  { id: 'tu', label: 'tu', en: 'you (friend)', say: ['tu'] },
  { id: 'ele', label: 'ele / ela / você', en: 'he / she / you (polite)', say: ['ele', 'ela', 'você'] },
  { id: 'nos', label: 'nós', en: 'we', say: ['nós'] },
  { id: 'eles', label: 'eles / elas / vocês', en: 'they / you all', say: ['eles', 'elas', 'vocês'] },
];

export const TENSES = [
  { id: 'pres', title: 'Presente', en: 'Present', gloss: 'I speak · I do speak · I am speaking (habit)', unit: 8 },
  { id: 'past', title: 'Pretérito perfeito', en: 'Past', gloss: 'I spoke · I did speak · have you … yet?', unit: 14 },
  { id: 'imp', title: 'Imperfeito', en: 'Used to', gloss: 'I used to speak · I was speaking · I would like (queria)', unit: null },
];

export const ENDINGS = {
  ar: {
    pres: ['o', 'as', 'a', 'amos', 'am'],
    past: ['ei', 'aste', 'ou', 'ámos', 'aram'],
    imp: ['ava', 'avas', 'ava', 'ávamos', 'avam'],
  },
  er: {
    pres: ['o', 'es', 'e', 'emos', 'em'],
    past: ['i', 'este', 'eu', 'emos', 'eram'],
    imp: ['ia', 'ias', 'ia', 'íamos', 'iam'],
  },
  ir: {
    pres: ['o', 'es', 'e', 'imos', 'em'],
    past: ['i', 'iste', 'iu', 'imos', 'iram'],
    imp: ['ia', 'ias', 'ia', 'íamos', 'iam'],
  },
};

// [infinitive, meaning, example pt, example en, options]
// options: irregular tense tables, a note, `skip` (forms that are also other common words,
// so they don't count as "met" in your units), `accept` (alternative forms).
const RAW = [
  // ---- the big irregulars ----
  ['ser', 'to be (who / what something is)', 'Sou inglês, mas a minha namorada é de Lisboa.', "I'm English, but my girlfriend is from Lisbon.", {
    pres: ['sou', 'és', 'é', 'somos', 'são'],
    past: ['fui', 'foste', 'foi', 'fomos', 'foram'],
    imp: ['era', 'eras', 'era', 'éramos', 'eram'],
    note: 'For identity, origin, jobs and what things are like by nature. Its past is the same as ir: fui = "I was" or "I went".',
  }],
  ['estar', 'to be (how / where, for now)', 'Estou cansado. Onde estás?', "I'm tired. Where are you?", {
    pres: ['estou', 'estás', 'está', 'estamos', 'estão'],
    past: ['estive', 'estiveste', 'esteve', 'estivemos', 'estiveram'],
    note: 'For states, moods and locations. Also estar a + verb = "to be doing": Estou a comer.',
  }],
  ['ter', 'to have', 'Tenho dois irmãos. Tens fome?', 'I have two brothers. Are you hungry?', {
    pres: ['tenho', 'tens', 'tem', 'temos', 'têm'],
    past: ['tive', 'tiveste', 'teve', 'tivemos', 'tiveram'],
    imp: ['tinha', 'tinhas', 'tinha', 'tínhamos', 'tinham'],
    note: 'tem (he / she) has no hat; têm (they) does. Ter de + verb = to have to.',
  }],
  ['ir', 'to go', 'Vou ao Porto amanhã. Vamos?', "I'm going to Porto tomorrow. Shall we go?", {
    pres: ['vou', 'vais', 'vai', 'vamos', 'vão'],
    past: ['fui', 'foste', 'foi', 'fomos', 'foram'],
    note: 'Vou + infinitive = "going to": Vou jantar. Its past is shared with ser.',
  }],
  ['fazer', 'to do / to make', 'O que fazes amanhã? Faço o jantar.', "What are you doing tomorrow? I'm making dinner.", {
    pres: ['faço', 'fazes', 'faz', 'fazemos', 'fazem'],
    past: ['fiz', 'fizeste', 'fez', 'fizemos', 'fizeram'],
    note: 'fazer anos = to have a birthday. Faz favor = excuse me / please.',
  }],
  ['querer', 'to want', 'Queres um café? Queria um galão, por favor.', "Do you want a coffee? I'd like a galão, please.", {
    pres: ['quero', 'queres', 'quer', 'queremos', 'querem'],
    past: ['quis', 'quiseste', 'quis', 'quisemos', 'quiseram'],
    note: 'The imperfeito queria is the polite way to order: "I\'d like".',
  }],
  ['poder', 'can / to be able to', 'Posso entrar? Não pude ir.', "May I come in? I couldn't go.", {
    pres: ['posso', 'podes', 'pode', 'podemos', 'podem'],
    past: ['pude', 'pudeste', 'pôde', 'pudemos', 'puderam'],
    note: 'pôde (he could, past) has a hat; pode (he can, present) does not.',
  }],
  ['vir', 'to come', 'Venho de Lisboa. Vens comigo?', 'I come from Lisbon. Are you coming with me?', {
    pres: ['venho', 'vens', 'vem', 'vimos', 'vêm'],
    past: ['vim', 'vieste', 'veio', 'viemos', 'vieram'],
    imp: ['vinha', 'vinhas', 'vinha', 'vínhamos', 'vinham'],
    note: 'vem (he comes) vs vêm (they come). Careful: vimos is "we come" here, and also "we saw" (ver).',
  }],
  ['dizer', 'to say / to tell', 'O que disseste? Digo sempre a verdade.', 'What did you say? I always tell the truth.', {
    pres: ['digo', 'dizes', 'diz', 'dizemos', 'dizem'],
    past: ['disse', 'disseste', 'disse', 'dissemos', 'disseram'],
  }],
  ['dar', 'to give', 'Dás-me o teu número? Dei-lhe um presente.', 'Will you give me your number? I gave her a present.', {
    pres: ['dou', 'dás', 'dá', 'damos', 'dão'],
    past: ['dei', 'deste', 'deu', 'demos', 'deram'],
    note: 'Não dá = "it\'s not possible / it doesn\'t work", very common.',
  }],
  ['saber', 'to know (facts, how to)', 'Não sei. Sabes nadar?', "I don't know. Can you swim?", {
    pres: ['sei', 'sabes', 'sabe', 'sabemos', 'sabem'],
    past: ['soube', 'soubeste', 'soube', 'soubemos', 'souberam'],
    note: 'saber + verb = know how to: Sei cozinhar. For knowing people and places, use conhecer.',
  }],
  ['ver', 'to see / to watch', 'Vês aquele barco? Ontem vi um filme.', 'Do you see that boat? Yesterday I watched a film.', {
    pres: ['vejo', 'vês', 'vê', 'vemos', 'veem'],
    past: ['vi', 'viste', 'viu', 'vimos', 'viram'],
  }],
  ['ler', 'to read', 'Leio antes de dormir.', 'I read before sleeping.', {
    pres: ['leio', 'lês', 'lê', 'lemos', 'leem'],
  }],
  ['pôr', 'to put', 'Onde puseste as chaves? Ponho-as aqui.', 'Where did you put the keys? I put them here.', {
    pres: ['ponho', 'pões', 'põe', 'pomos', 'põem'],
    past: ['pus', 'puseste', 'pôs', 'pusemos', 'puseram'],
    imp: ['punha', 'punhas', 'punha', 'púnhamos', 'punham'],
  }],
  ['sair', 'to go out / to leave', 'Saio de casa às oito. Ontem saí com amigos.', 'I leave home at eight. Yesterday I went out with friends.', {
    pres: ['saio', 'sais', 'sai', 'saímos', 'saem'],
    past: ['saí', 'saíste', 'saiu', 'saímos', 'saíram'],
    imp: ['saía', 'saías', 'saía', 'saíamos', 'saíam'],
  }],
  ['dormir', 'to sleep', 'Durmo bem. Dormiste bem?', 'I sleep well. Did you sleep well?', {
    pres: ['durmo', 'dormes', 'dorme', 'dormimos', 'dormem'],
    note: 'Only eu changes: o → u (durmo). Everything else is regular.',
  }],
  ['preferir', 'to prefer', 'Prefiro chá. Preferes praia ou campo?', 'I prefer tea. Do you prefer the beach or the countryside?', {
    pres: ['prefiro', 'preferes', 'prefere', 'preferimos', 'preferem'],
    note: 'Only eu changes: e → i (prefiro).',
  }],
  ['sentir', 'to feel', 'Sinto-me melhor. Sentes a falta dela?', 'I feel better. Do you miss her?', {
    pres: ['sinto', 'sentes', 'sente', 'sentimos', 'sentem'],
    note: 'Only eu changes: e → i (sinto). Sentir-se = to feel (well, ill…).', skip: ['sente'],
  }],
  ['pedir', 'to ask for / to order', 'Peço a conta? Pedimos bacalhau.', 'Shall I ask for the bill? We ordered salt cod.', {
    pres: ['peço', 'pedes', 'pede', 'pedimos', 'pedem'],
    note: 'Only eu changes: peço. Pedir = ask FOR something; perguntar = ask a question.',
  }],
  ['ouvir', 'to hear / to listen', 'Ouves? Ouço música no comboio.', 'Can you hear? I listen to music on the train.', {
    pres: ['ouço', 'ouves', 'ouve', 'ouvimos', 'ouvem'],
    accept: { pres: [['oiço']] },
    note: 'eu ouço (you\'ll also hear oiço in Portugal).',
  }],
  ['conhecer', 'to know (people, places)', 'Conheço Lisboa bem. Conheceste os pais dela?', 'I know Lisbon well. Did you meet her parents?', {
    pres: ['conheço', 'conheces', 'conhece', 'conhecemos', 'conhecem'],
    note: 'Just a spelling change: c → ç before o, to keep the soft "s" sound. In the past it means "met for the first time".',
  }],

  // ---- regular -ar ----
  ['falar', 'to speak', 'Falas inglês? Falei com a minha mãe.', 'Do you speak English? I spoke to my mother.', {}],
  ['trabalhar', 'to work', 'Trabalho em Londres. Ontem trabalhei muito.', 'I work in London. Yesterday I worked a lot.', {}],
  ['estudar', 'to study', 'Estudo português todos os dias.', 'I study Portuguese every day.', {}],
  ['morar', 'to live (somewhere)', 'Onde moras? Moro em Lisboa.', 'Where do you live? I live in Lisbon.', {}],
  ['gostar', 'to like', 'Gosto muito de pastéis de nata.', 'I really like custard tarts.', { note: 'Always gostar DE: Gostas de vinho?' }],
  ['jantar', 'to have dinner', 'Jantamos às oito.', 'We have dinner at eight.', {}],
  ['almoçar', 'to have lunch', 'Almoço ao meio-dia. Já almoçaste?', 'I have lunch at midday. Have you had lunch yet?', { note: 'ç → c before e: almocei.' }],
  ['chegar', 'to arrive', 'Cheguei tarde. A que horas chegas?', 'I arrived late. What time do you arrive?', { note: 'g → gu before e: cheguei.' }],
  ['ficar', 'to stay / to be (located)', 'Fiquei em casa. Onde fica a estação?', 'I stayed at home. Where is the station?', { note: 'c → qu before e: fiquei.' }],
  ['comprar', 'to buy', 'Comprei um livro.', 'I bought a book.', {}],
  ['pagar', 'to pay', 'Posso pagar com cartão? Já paguei.', "Can I pay by card? I've already paid.", { note: 'g → gu before e: paguei.' }],
  ['tomar', 'to take / to have (a drink, a shower)', 'Tomo o pequeno-almoço às oito.', 'I have breakfast at eight.', {}],
  ['acordar', 'to wake up', 'Acordo às sete.', 'I wake up at seven.', {}],
  ['precisar', 'to need', 'Preciso de ajuda.', 'I need help.', { note: 'Like gostar, it takes DE: Precisas de alguma coisa?' }],
  ['chamar', 'to call', 'Chamo-me Max. Como te chamas?', "My name's Max. What's your name?", { note: 'chamar-se = to be called.' }],

  // ---- regular -er ----
  ['comer', 'to eat', 'Comes carne? Comi bacalhau.', 'Do you eat meat? I ate salt cod.', { skip: ['como'] }],
  ['beber', 'to drink', 'Bebo água. Bebeste demasiado!', 'I drink water. You drank too much!', {}],
  ['escrever', 'to write', 'Escrevo-te amanhã.', "I'll write to you tomorrow.", {}],
  ['aprender', 'to learn', 'Estou a aprender português.', "I'm learning Portuguese.", {}],
  ['perceber', 'to understand', 'Não percebo. Percebeste?', "I don't understand. Did you understand?", { note: 'Portugal says perceber; Brazil says entender.' }],
  ['viver', 'to live', 'Vivemos perto do mar.', 'We live near the sea.', {}],

  // ---- regular -ir ----
  ['partir', 'to leave / to break', 'O comboio parte às dez. Parti um copo.', 'The train leaves at ten. I broke a glass.', { skip: ['parte'] }],
  ['abrir', 'to open', 'A loja abre às nove.', 'The shop opens at nine.', {}],
  ['decidir', 'to decide', 'Ainda não decidi.', "I haven't decided yet.", {}],
];

const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

export function groupOf(inf) {
  return inf === 'pôr' ? 'er' : inf.slice(-2);
}

/** Regular forms for a tense, with spelling changes (cheguei, fiquei, almocei, conheço). */
export function regularForms(inf, tense) {
  const g = groupOf(inf);
  const stem = inf.slice(0, -2);
  return ENDINGS[g][tense].map((end) => {
    let form = stem + end;
    if (g === 'ar' && end.startsWith('e')) {
      if (stem.endsWith('c')) form = `${stem.slice(0, -1)}qu${end}`;
      else if (stem.endsWith('g')) form = `${stem}u${end}`;
      else if (stem.endsWith('ç')) form = `${stem.slice(0, -1)}c${end}`;
    }
    return form;
  });
}

export const VERBS = RAW.map(([inf, en, exPt, exEn, o]) => {
  const tables = {};
  const irregular = {};
  for (const t of TENSES) {
    const reg = inf === 'pôr' ? [] : regularForms(inf, t.id);
    tables[t.id] = o[t.id] || reg;
    irregular[t.id] = tables[t.id].map((f, i) => f !== reg[i]);
  }
  const anyIrregular = TENSES.some((t) => irregular[t.id].some(Boolean));
  return {
    id: slug(inf), inf, en, exPt, exEn, note: o.note || '',
    group: groupOf(inf), regular: !anyIrregular, tables, irregular,
    accept: o.accept || {}, skip: o.skip || [],
  };
});

export const VERB_BY_ID = new Map(VERBS.map((v) => [v.id, v]));

/** Every distinct form a verb can take (plus its infinitive). */
export function allForms(v) {
  return new Set([v.inf, ...TENSES.flatMap((t) => v.tables[t.id])]);
}

const words = (s) => s.toLowerCase().split(/[^a-zà-öø-ÿ]+/i).filter(Boolean);

/**
 * Where each verb first turns up in the course: the lowest unit with an item containing one of its forms.
 * Returns Map(verbId -> unit number), verbs not in the course are left out.
 */
export function verbUnits(units) {
  const out = new Map();
  for (const u of units) {
    for (const it of u.items) {
      const ws = new Set(words(it.pt));
      for (const v of VERBS) {
        if (out.has(v.id)) continue;
        for (const f of allForms(v)) {
          if (!v.skip.includes(f) && ws.has(f)) { out.set(v.id, u.n); break; }
        }
      }
    }
  }
  return out;
}

/** Verbs you've met: those whose first unit you've started (any item seen). */
export function metVerbs(units, startedIds) {
  const started = new Set(units.filter((u) => u.items.some((i) => startedIds.has(i.id))).map((u) => u.n));
  const where = verbUnits(units);
  return VERBS.filter((v) => started.has(where.get(v.id)));
}

/** Tenses you've reached: present once you've met any verb, the past from unit 14. */
export function reachedTenses(units, startedIds) {
  const started = new Set(units.filter((u) => u.items.some((i) => startedIds.has(i.id))).map((u) => u.n));
  return TENSES.filter((t) => t.unit && [...started].some((n) => n >= t.unit) || (t.id === 'pres' && started.size));
}

/** Is `answer` right for `v` in `tense`, person index `p`? Returns 'correct' | 'accent' | 'wrong'. */
export function checkForm(v, tense, p, answer) {
  const clean = (s) => s.trim().toLowerCase().replace(/\s+/g, ' ');
  const a = clean(answer);
  const ok = [v.tables[tense][p], ...(v.accept[tense]?.[p] || [])].map(clean);
  if (ok.includes(a)) return 'correct';
  if (ok.map(slug).includes(slug(a))) return 'accent';
  return 'wrong';
}

/** Which persons have this exact form in this tense (imperfeito eu / ele are the same, for example). */
export function personsFor(v, tense, form) {
  return v.tables[tense].map((f, i) => (f === form ? i : -1)).filter((i) => i >= 0);
}
