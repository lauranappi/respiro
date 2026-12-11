/* Respiro — app per smettere di fumare. Tutti i dati restano sul telefono (localStorage). */
(function () {
  'use strict';

  const KEY = 'respiro.v1';
  const DAY = 86400000;
  const $app = document.getElementById('app');

  /* ---------- Stato ---------- */
  const DEFAULTS = {
    onboarded: false,
    name: '',
    quitDate: null,
    method: 'colpo',
    cigsPerDay: 15,
    packPrice: 6,
    packSize: 20,
    reasons: [],
    aids: [],
    triggers: [],
    plans: {},
    customPlans: [],
    contact: { name: '', phone: '' },
    reminders: { m: { on: true, time: '08:30' }, p: { on: true, time: '14:00' }, s: { on: false, time: '21:00' } },
    remindersShown: {},
    cravings: [],
    lapses: [],
    tasksDone: {},
    reward: { name: '', cost: 0 },
    chat: [],
    starts: 1,
    bestMemory: null,
    bestClouds: 0
  };

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      return Object.assign({}, DEFAULTS, raw || {});
    } catch (e) { return Object.assign({}, DEFAULTS); }
  }
  let S = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Non riesco a salvare i dati su questo dispositivo'); } }

  const ui = { screen: 'oggi', ob: 0, obDraft: null, sheet: null, openStage: null, sos: null, game: null, coachTyping: false };

  /* ---------- Utilità ---------- */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const now = () => Date.now();
  const pad = (n) => String(n).padStart(2, '0');
  const euro = (v) => '€ ' + (Math.max(0, v)).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const euroShort = (v) => v >= 1000 ? '€ ' + Math.round(v).toLocaleString('it-IT') : euro(v);
  const plural = (n, one, many) => n === 1 ? one : many;
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const fmtDate = (t, withTime) => {
    const d = new Date(t);
    const s = d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    return withTime ? s + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : s;
  };
  const toLocalInput = (t) => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const nameOr = (fallback) => S.name ? S.name : fallback;

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Calcoli ---------- */
  function since() { return S.quitDate ? now() - S.quitDate : 0; }
  function isBefore() { return !S.quitDate || now() < S.quitDate; }
  function daysFree() { return isBefore() ? 0 : Math.floor(since() / DAY); }
  function lapseCigs() { return S.lapses.filter((l) => l.t >= (S.quitDate || 0)).reduce((a, l) => a + (l.count || 1), 0); }
  function cigsAvoided() { if (isBefore()) return 0; return Math.max(0, Math.floor(since() / DAY * S.cigsPerDay) - lapseCigs()); }
  function moneySaved() { return cigsAvoided() * (S.packPrice / Math.max(S.packSize, 1)); }
  function cravingsBeaten() { return S.cravings.filter((c) => c.outcome === 'superata').length; }
  function nextMilestone() { const d = daysFree(); return MILESTONES.find((m) => m > d) || null; }
  function prevMilestone() { const d = daysFree(); return MILESTONES.filter((m) => m <= d).pop() || 0; }
  function stageIndex() {
    if (isBefore()) return 0;
    const d = daysFree();
    return STAGES.findIndex((s) => d >= s.from && d <= s.to);
  }
  function stage() { return STAGES[Math.max(0, stageIndex())]; }
  function tickerText() {
    if (isBefore()) {
      const ms = S.quitDate ? S.quitDate - now() : 0;
      const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600000), m = Math.floor(ms % 3600000 / 60000);
      return 'mancano ' + d + ' g · ' + h + ' h · ' + m + ' min';
    }
    const ms = since();
    const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600000), m = Math.floor(ms % 3600000 / 60000);
    return d + ' g · ' + h + ' h · ' + m + ' min';
  }
  function activeTriggers() { return TRIGGERS.filter((t) => S.triggers.includes(t.id)); }
  function planFor(id) { return S.plans[id] || (TRIGGERS.find((t) => t.id === id) || {}).plan || ''; }

  /* ---------- Icone ---------- */
  const I = {
    logo: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="none" stroke="#2A2F6B" stroke-width="2"/><circle cx="14" cy="14" r="7" fill="none" stroke="#2A2F6B" stroke-width="2" opacity=".5"/><circle cx="14" cy="14" r="3" fill="#FF9F6E"/></svg>',
    gear: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    chev: '<svg class="chev" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tick: '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    target: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#C43D26" stroke-width="2.5"/><circle cx="12" cy="12" r="4" fill="#C43D26"/></svg>',
    cloud: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="10" cy="16" r="7" fill="#8E9AC6"/><circle cx="18" cy="12" r="8" fill="#8E9AC6"/><circle cx="21" cy="20" r="3" fill="#FF9F6E"/></svg>',
    wave: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M2 18c4-8 8 4 12-4s8 2 12-6" fill="none" stroke="#C7D2FA" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="14" r="3" fill="#FF9F6E"/></svg>',
    move: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="16" cy="5" r="3" fill="#FFC9A8"/><path d="M14 10l-4 6h5l-3 8M15 10l5 5" fill="none" stroke="#C7D2FA" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    phone: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><circle cx="10" cy="10" r="5" fill="#FFC9A8"/><circle cx="19" cy="12" r="4" fill="#C7D2FA"/><path d="M3 24c1-6 13-6 14 0M14 24c1-4 9-4 11 0" fill="none" stroke="#FFC9A8" stroke-width="2.5" stroke-linecap="round"/></svg>',
    water: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><path d="M7 5h14l-2 19H9z" fill="#C7D2FA"/><path d="M8 11h12" stroke="#2A2F6B" stroke-width="2"/></svg>',
    chat: '<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true"><rect x="3" y="6" width="22" height="15" rx="7.5" fill="#C7D2FA"/><circle cx="10" cy="13.5" r="2" fill="#14183A"/><circle cx="18" cy="13.5" r="2" fill="#14183A"/></svg>'
  };
  function stageGlyph() { return '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" style="flex:none"><circle cx="22" cy="22" r="20" fill="#C7D2FA"/><path d="M8 30c6-10 10 2 15-8s9-6 13-12" fill="none" stroke="#2A2F6B" stroke-width="3" stroke-linecap="round"/><circle cx="23" cy="22" r="4" fill="#FF9F6E"/></svg>'; }
  const MEM_SHAPES = [
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><circle cx="20" cy="20" r="14" fill="#FF9F6E"/></svg>',
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><rect x="7" y="7" width="26" height="26" rx="6" fill="#2A2F6B"/></svg>',
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><path d="M20 5l15 28H5z" fill="#C43D26"/></svg>',
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><circle cx="20" cy="20" r="14" fill="none" stroke="#2A2F6B" stroke-width="5"/></svg>',
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><path d="M4 26c6-12 10 4 16-6s10-2 16-10" fill="none" stroke="#2E7A57" stroke-width="5" stroke-linecap="round"/></svg>',
    '<svg viewBox="0 0 40 40" width="60%" height="60%"><circle cx="13" cy="20" r="8" fill="#8E9AC6"/><circle cx="27" cy="20" r="8" fill="#FF9F6E"/></svg>'
  ];

  /* ---------- Parti comuni ---------- */
  function nav() {
    const tabs = [['oggi', 'Oggi'], ['percorso', 'Percorso'], ['kit', 'Kit'], ['coach', 'Coach']];
    return '<nav class="nav" aria-label="Sezioni">' + tabs.map(([id, l]) =>
      '<button type="button" data-act="tab" data-id="' + id + '"' + (ui.screen === id ? ' aria-current="page"' : '') + '>' + l + '</button>').join('') + '</nav>';
  }
  function backBar(title, to) {
    return '<div class="top"><button type="button" class="icon-btn" data-act="go" data-id="' + (to || 'kit') + '" aria-label="Indietro">' + I.back + '</button><span class="top-date">' + esc(title) + '</span></div>';
  }
  function sosButton() {
    return '<button type="button" class="sos-btn" data-act="go" data-id="sos">Ho voglia di fumare<span class="dot">' + I.target + '</span></button>';
  }

  /* ---------- Onboarding ---------- */
  const OB_STEPS = 8;
  function obDraft() {
    if (!ui.obDraft) {
      ui.obDraft = {
        name: S.name || '', when: 'fra3', quitInput: toLocalInput(now() + 3 * DAY), method: S.method,
        cigsPerDay: S.cigsPerDay, packPrice: S.packPrice, packSize: S.packSize,
        reasons: S.reasons.slice(), triggers: S.triggers.slice(), aids: S.aids.slice(),
        contact: Object.assign({}, S.contact), customReason: ''
      };
    }
    return ui.obDraft;
  }
  function viewOnboarding() {
    const d = obDraft();
    const step = ui.ob;
    const dots = '<div class="dots" aria-hidden="true">' + Array.from({ length: OB_STEPS }, (_, i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div>';
    let body = '';
    let canNext = true;
    if (step === 0) {
      body = '<div style="display:flex;justify-content:center;padding:28px 0 8px">' + bigRings(0.15, 150) + '</div>' +
        '<h1 class="h-xl">Ciao, questo è Respiro</h1>' +
        '<p class="lead">Ti accompagna a smettere di fumare con le strategie che hanno le prove più solide. Ci vogliono due minuti per prepararlo su di te.</p>' +
        '<label class="field">Come ti chiami?<input class="input" data-bind="name" value="' + esc(d.name) + '" autocomplete="given-name" placeholder="Il tuo nome"></label>' +
        '<p class="note">I tuoi dati restano solo su questo telefono. Respiro non sostituisce il medico.</p>';
    } else if (step === 1) {
      const opts = [['oggi', 'Oggi'], ['fra3', 'Fra 3 giorni'], ['fra7', 'Fra una settimana'], ['gia', 'Ho già smesso'], ['scelgo', 'Scelgo io']];
      body = '<span class="kicker">Il giorno X</span><h1 class="h-xl">Quando smetti?</h1>' +
        '<p class="lead">Avere un giorno preciso aiuta. Bastano pochi giorni per prepararsi bene.</p>' +
        '<div class="chips">' + opts.map(([id, l]) => '<button type="button" class="chip" data-act="ob-when" data-id="' + id + '" aria-pressed="' + (d.when === id) + '">' + l + '</button>').join('') + '</div>' +
        ((d.when === 'gia' || d.when === 'scelgo') ? '<label class="field">' + (d.when === 'gia' ? 'Quando hai fumato l’ultima sigaretta?' : 'Giorno e ora') + '<input class="input" type="datetime-local" data-bind="quitInput" value="' + esc(d.quitInput) + '"></label>' : '');
    } else if (step === 2) {
      body = '<span class="kicker">Il metodo</span><h1 class="h-xl">Di colpo o scalando?</h1>' +
        '<p class="lead">Secondo gli studi funzionano in modo simile. Scegli quello che senti più tuo.</p>' +
        '<button type="button" class="card" data-act="ob-method" data-id="colpo" style="' + (d.method === 'colpo' ? 'border:2px solid #2A2F6B' : '') + '"><span class="h-m">Di colpo</span><p>Fumi come sempre fino al giorno X, poi più niente.</p></button>' +
        '<button type="button" class="card" data-act="ob-method" data-id="scalare" style="' + (d.method === 'scalare' ? 'border:2px solid #2A2F6B' : '') + '"><span class="h-m">Scalando</span><p>Riduci un po’ ogni giorno fino al giorno X. Respiro ti mostra quante sigarette al giorno.</p></button>';
    } else if (step === 3) {
      body = '<span class="kicker">I numeri</span><h1 class="h-xl">Quanto fumi?</h1>' +
        '<p class="lead">Servono per calcolare soldi risparmiati e sigarette evitate.</p>' +
        '<label class="field">Sigarette al giorno<input class="input" type="number" inputmode="numeric" min="1" max="80" data-bind="cigsPerDay" data-num="1" value="' + esc(d.cigsPerDay) + '"></label>' +
        '<div class="grid2"><label class="field">Prezzo del pacchetto (€)<input class="input" type="number" inputmode="decimal" step="0.1" min="0" data-bind="packPrice" data-num="1" value="' + esc(d.packPrice) + '"></label>' +
        '<label class="field">Sigarette nel pacchetto<input class="input" type="number" inputmode="numeric" min="1" data-bind="packSize" data-num="1" value="' + esc(d.packSize) + '"></label></div>';
    } else if (step === 4) {
      body = '<span class="kicker">I tuoi motivi</span><h1 class="h-xl">Perché vuoi smettere?</h1>' +
        '<p class="lead">Scegline almeno uno. Li rileggerai quando la voglia sarà forte.</p>' +
        '<div class="chips">' + REASONS.concat(d.reasons.filter((r) => !REASONS.includes(r))).map((r) => '<button type="button" class="chip" data-act="ob-toggle" data-list="reasons" data-val="' + esc(r) + '" aria-pressed="' + d.reasons.includes(r) + '">' + esc(r) + '</button>').join('') + '</div>' +
        '<div class="row"><input class="input" data-bind="customReason" placeholder="Un motivo tuo" value="' + esc(d.customReason) + '"><button type="button" class="btn ghost" style="flex:none" data-act="ob-add-reason">Aggiungi</button></div>';
      canNext = d.reasons.length > 0;
    } else if (step === 5) {
      body = '<span class="kicker">I tuoi momenti</span><h1 class="h-xl">Quando fumi di più?</h1>' +
        '<p class="lead">Per ognuno Respiro prepara un piano “se… allora”. Potrai modificarli quando vuoi.</p>' +
        '<div class="chips">' + TRIGGERS.map((t) => '<button type="button" class="chip" data-act="ob-toggle" data-list="triggers" data-val="' + t.id + '" aria-pressed="' + d.triggers.includes(t.id) + '">' + esc(t.label) + '</button>').join('') + '</div>';
      canNext = d.triggers.length > 0;
    } else if (step === 6) {
      body = '<span class="kicker">Gli aiuti</span><h1 class="h-xl">Ti fai aiutare?</h1>' +
        '<p class="lead">Con un aiuto le probabilità di farcela sono circa il doppio. Il medico o un centro antifumo ti aiutano a scegliere.</p>' +
        '<div class="chips">' + AIDS.map((a) => '<button type="button" class="chip" data-act="ob-toggle" data-list="aids" data-val="' + a.id + '" aria-pressed="' + d.aids.includes(a.id) + '">' + esc(a.label) + '</button>').join('') + '</div>' +
        '<div class="card sky"><span class="eyebrow" style="color:#2A2F6B">Telefono Verde contro il Fumo</span><p><b>800 554088</b>, gratuito e anonimo, dal lunedì al venerdì, dalle 10 alle 16.</p></div>';
    } else if (step === 7) {
      body = '<span class="kicker">Una persona</span><h1 class="h-xl">Chi puoi chiamare quando è dura?</h1>' +
        '<p class="lead">Facoltativo. Comparirà nel pulsante della voglia, a un tocco.</p>' +
        '<label class="field">Nome<input class="input" data-bind="contact.name" value="' + esc(d.contact.name) + '" placeholder="Es. Giulia"></label>' +
        '<label class="field">Telefono<input class="input" type="tel" inputmode="tel" data-bind="contact.phone" value="' + esc(d.contact.phone) + '" placeholder="Es. 333 1234567"></label>';
    }
    const last = step === OB_STEPS - 1;
    return '<main class="screen no-nav">' + dots + body +
      '<div class="ob-foot">' + (step > 0 ? '<button type="button" class="btn ghost" data-act="ob-back">Indietro</button>' : '') +
      '<button type="button" class="btn primary" style="flex:1" data-act="ob-next"' + (canNext ? '' : ' disabled') + '>' + (last ? 'Inizia' : 'Avanti') + '</button></div></main>';
  }
  function finishOnboarding() {
    const d = obDraft();
    S.name = (d.name || '').trim();
    let q;
    if (d.when === 'oggi') q = now();
    else if (d.when === 'fra3') q = startOfDay(now() + 3 * DAY) + 8 * 3600000;
    else if (d.when === 'fra7') q = startOfDay(now() + 7 * DAY) + 8 * 3600000;
    else q = new Date(d.quitInput).getTime() || now();
    S.quitDate = q;
    S.method = d.method;
    if (d.method === 'scalare') S.planStart = now();
    S.cigsPerDay = Math.max(1, Number(d.cigsPerDay) || 15);
    S.packPrice = Math.max(0, Number(d.packPrice) || 0);
    S.packSize = Math.max(1, Number(d.packSize) || 20);
    S.reasons = d.reasons;
    S.triggers = d.triggers;
    S.aids = d.aids;
    S.contact = d.contact;
    S.triggers.forEach((id) => { if (!S.plans[id]) S.plans[id] = planFor(id); });
    S.onboarded = true;
    S.chat = [{ from: 'c', text: dailyMessage(), t: now() }];
    save();
    ui.obDraft = null;
    ui.screen = 'oggi';
    render();
    toast(isBefore() ? 'Il tuo giorno X è segnato' : 'Il contatore è partito');
  }
  function startOfDay(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }

  /* ---------- Oggi ---------- */
  function bigRings(frac, size) {
    const s = size || 212;
    const c = s / 2, r1 = s * 0.48, r2 = s * 0.4, r3 = s * 0.32;
    const circ = 2 * Math.PI * r2;
    const arc = Math.max(circ * Math.min(frac, 1), 3);
    return '<svg class="rings" viewBox="0 0 ' + s + ' ' + s + '" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r1 + '" fill="none" stroke="#C7D2FA" stroke-width="1.5"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r2 + '" fill="#fff"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r2 + '" fill="none" stroke="#2A2F6B" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + arc.toFixed(1) + ' ' + circ.toFixed(1) + '" transform="rotate(-90 ' + c + ' ' + c + ')"/>' +
      '<circle cx="' + c + '" cy="' + c + '" r="' + r3 + '" fill="none" stroke="#E5E9F5" stroke-width="1.5"/></svg>';
  }
  function scaleTarget() {
    // Metodo scalando: obiettivo di oggi, lineare fino a zero al giorno X.
    if (S.method !== 'scalare' || !isBefore() || !S.quitDate) return null;
    const total = Math.max(1, Math.ceil((S.quitDate - (S.planStart || S.quitDate - 7 * DAY)) / DAY));
    const left = Math.max(0, Math.ceil((S.quitDate - now()) / DAY));
    return Math.max(1, Math.round(S.cigsPerDay * left / (total + 1)));
  }
  function viewOggi() {
    const before = isBefore();
    const d = daysFree();
    const nm = nextMilestone();
    const pm = prevMilestone();
    const frac = before ? 0.04 : nm ? (since() / DAY - pm) / (nm - pm) : 1;
    const st = stage();
    const si = Math.max(0, stageIndex());
    const doneTasks = st.tasks.filter((t) => S.tasksDone[t.id]).length;
    const nextTask = st.tasks.find((t) => !S.tasksDone[t.id]);
    const daysLeft = before && S.quitDate ? Math.ceil((S.quitDate - now()) / DAY) : 0;
    const target = scaleTarget();
    const greeting = (() => { const h = new Date().getHours(); return h < 6 ? 'Buonanotte' : h < 13 ? 'Buongiorno' : h < 18 ? 'Buon pomeriggio' : 'Buonasera'; })();
    const msg = dailyMessage();

    return '<main class="screen">' +
      '<div class="top"><div class="brand">' + I.logo + 'respiro</div><button type="button" class="icon-btn" data-act="go" data-id="impostazioni" aria-label="Impostazioni">' + I.gear + '</button></div>' +
      '<h1 class="kicker" style="margin:0;font-family:var(--body);font-size:15px;font-weight:500;letter-spacing:0">' + greeting + (S.name ? ', ' + esc(S.name) : '') + '. ' + (before ? 'Ti stai preparando.' : 'Il tuo fiato, da quando hai smesso.') + '</h1>' +
      '<div class="hero" role="img" aria-label="' + (before ? daysLeft + ' giorni al giorno X' : d + ' giorni senza fumo') + '">' + bigRings(frac) +
      '<span class="num"><span class="big">' + (before ? daysLeft : d) + '</span><span class="unit">' + (before ? plural(daysLeft, 'giorno al giorno X', 'giorni al giorno X') : plural(d, 'giorno libero', 'giorni liberi')) + '</span><span class="tick" data-live="ticker">' + tickerText() + '</span></span></div>' +
      (before ? '' : '<div class="thread">' + threadSvg(frac) + '<span>' + (nm ? 'prossimo: ' + nm + ' giorni' : 'un anno: fatto') + '</span></div>') +
      (target ? '<div class="card sky"><span class="eyebrow" style="color:#2A2F6B">Metodo scalando</span><p>Oggi prova a restare entro <b>' + target + ' ' + plural(target, 'sigaretta', 'sigarette') + '</b>. Arrivi a zero il ' + esc(fmtDate(S.quitDate)) + '.</p></div>' : '') +
      '<button type="button" class="card stats" data-act="go" data-id="diario" aria-label="Apri il diario">' +
      '<span class="stat"><b data-live="cigs">' + cigsAvoided() + '</b><span>non fumate</span></span>' +
      '<span class="stat"><b data-live="money">' + euroShort(moneySaved()) + '</b><span>risparmiati</span></span>' +
      '<span class="stat"><b>' + cravingsBeaten() + '</b><span>voglie superate</span></span></button>' +
      '<button type="button" class="card" data-act="go" data-id="percorso"><span class="card-row">' + stageGlyph() +
      '<span style="flex:1;display:flex;flex-direction:column;gap:6px;min-width:0"><span class="eyebrow">Tappa ' + (si + 1) + ' di 6 · ' + doneTasks + '/' + st.tasks.length + ' fatti</span><span class="h-m">' + esc(st.title) + '</span>' +
      '<span class="seg">' + STAGES.map((s, i) => '<i class="' + (i < si ? 'done' : i === si ? 'now' : '') + '"></i>').join('') + '</span></span></span>' +
      (nextTask ? '<p style="font-size:14px;color:#4A5072;margin-top:4px">Prossimo: ' + esc(nextTask.t) + '</p>' : '') + '</button>' +
      '<button type="button" class="card peach" data-act="go" data-id="coach"><span class="eyebrow">Dal coach · oggi</span><p>' + esc(msg) + '</p></button>' +
      sosButton() +
      (before ? '' : '<button type="button" class="link-btn" data-act="go" data-id="lapse" style="align-self:center">Ho fumato</button>') +
      '</main>' + nav();
  }
  function threadSvg(frac) {
    const x = 6 + Math.min(Math.max(frac, 0), 1) * 208;
    return '<svg viewBox="0 0 220 16" height="16" aria-hidden="true" preserveAspectRatio="none"><path d="M2 8c8-8 14 8 22 0s14 8 22 0 12 6 18 0 10 3 16 0H218" fill="none" stroke="#2A2F6B" stroke-width="2" stroke-linecap="round"/><circle cx="' + x.toFixed(1) + '" cy="8" r="5" fill="#FF9F6E"/></svg>';
  }
  function dailyMessage() {
    const st = stage();
    const pool = COACH_DAILY[st.id] || COACH_DAILY[3];
    const idx = Math.floor(now() / DAY) % pool.length;
    return pool[idx].replace('{n}', S.name || 'ciao').replace('Ciao ciao', 'Ciao');
  }

  /* ---------- Percorso ---------- */
  function viewPercorso() {
    const cur = Math.max(0, stageIndex());
    const open = ui.openStage == null ? cur : ui.openStage;
    return '<main class="screen">' +
      '<span class="kicker">Il percorso' + (isBefore() ? ' · ti stai preparando' : ' · ' + daysFree() + ' ' + plural(daysFree(), 'giorno', 'giorni') + ' dentro') + '</span>' +
      '<h1 class="h-xl">Dal fumo all’aria,<br>una tappa alla volta</h1>' +
      '<div class="path">' + STAGES.map((s, i) => {
        const cls = i < cur ? 'done' : i === cur ? 'now' : 'later';
        const isOpen = open === i;
        return '<div class="step ' + cls + '"><div class="rail"><span class="node">' + (i < cur ? I.tick : i + 1) + '</span><span class="bar"></span></div>' +
          '<div class="body"><button type="button" class="step-head" data-act="stage" data-id="' + i + '" aria-expanded="' + isOpen + '"><span class="when">' + esc(s.when) + '</span><span class="title">' + esc(s.title) + '</span></button>' +
          (isOpen ? '<div class="card" style="margin-top:6px"><p style="font-size:14px;color:#2B3054">' + esc(s.text) + '</p><div class="list">' +
            s.tasks.map((t) => {
              const done = !!S.tasksDone[t.id];
              return '<div class="item"><button type="button" class="check' + (done ? ' on' : '') + '" data-act="task" data-id="' + t.id + '" aria-pressed="' + done + '" aria-label="Segna come fatto: ' + esc(t.t) + '">' + (done ? I.tick : '') + '</button>' +
                '<span class="grow"><b style="font-weight:600;' + (done ? 'text-decoration:line-through;color:#4A5072' : '') + '">' + esc(t.t) + '</b></span>' +
                (t.go ? '<button type="button" class="icon-btn" style="width:40px;height:40px" data-act="go" data-id="' + t.go + '" aria-label="Apri">' + I.chev.replace('class="chev"', '') + '</button>' : '') + '</div>';
            }).join('') + '</div></div>' : '') + '</div></div>';
      }).join('') + '</div></main>' + nav();
  }

  /* ---------- Kit ---------- */
  function viewKit() {
    const items = [
      ['strategie', 'Cosa funziona davvero', 'Le strategie con le prove più solide, spiegate semplici'],
      ['piani', 'I miei piani “se… allora”', S.triggers.length + S.customPlans.length + ' piani pronti per i momenti a rischio'],
      ['motivi', 'I miei motivi', S.reasons.length ? S.reasons.slice(0, 2).join(' · ') + (S.reasons.length > 2 ? '…' : '') : 'Scrivi perché lo fai'],
      ['diario', 'Diario delle voglie', S.cravings.length + ' ' + plural(S.cravings.length, 'voglia segnata', 'voglie segnate')],
      ['salvadanaio', 'Salvadanaio', S.reward.name ? esc(S.reward.name) + ' · ' + euroShort(moneySaved()) + ' messi da parte' : 'Scegli un premio con i soldi risparmiati'],
      ['giochi', 'Giochi per le mani', 'Spegni il fumo · Memory'],
      ['aiuti', 'Aiuti e contatti', 'Farmaci, sigaretta elettronica, Telefono Verde']
    ];
    return '<main class="screen"><span class="kicker">Il tuo kit</span><h1 class="h-xl">Tutto quello che ti serve, a portata</h1>' +
      '<div class="card" style="padding:4px 16px"><div class="list">' + items.map(([id, t, s]) =>
        '<button type="button" class="item" data-act="go" data-id="' + id + '"><span class="grow"><b>' + t + '</b><small>' + s + '</small></span>' + I.chev + '</button>').join('') + '</div></div>' +
      sosButton() + '</main>' + nav();
  }

  function viewStrategie() {
    return '<main class="screen no-nav">' + backBar('Cosa funziona davvero') +
      '<h1 class="h-xl">Le strategie con le prove migliori</h1>' +
      '<p class="lead">Riassunte dalle revisioni scientifiche più recenti. Usarne più di una insieme aumenta le probabilità di farcela.</p>' +
      STRATEGIE.map((s) => {
        const lv = LEVELS[s.level];
        const open = ui.openStrategy === s.id;
        return '<div class="card"><button type="button" data-act="strategy" data-id="' + s.id + '" aria-expanded="' + open + '" style="all:unset;cursor:pointer;display:flex;flex-direction:column;gap:6px">' +
          '<span class="lv ' + lv.cls + '">' + lv.label + '</span><span class="h-m">' + esc(s.title) + '</span><p style="color:#4A5072;font-size:14px">' + esc(s.short) + '</p></button>' +
          (open ? s.body.map((b) => '<p style="font-size:14px">' + esc(b) + '</p>').join('') +
            '<div class="card peach" style="padding:12px 14px"><span class="eyebrow">Come usarla</span><p style="font-size:14px">' + esc(s.how) + '</p></div>' +
            (s.go ? '<button type="button" class="btn ghost" data-act="go" data-id="' + s.go + '">Vai allo strumento</button>' : '') +
            (s.src.length ? '<div class="small">Fonti: ' + s.src.map((x) => '<a href="' + x.u + '" target="_blank" rel="noopener">' + esc(x.t) + '</a>').join(' · ') + '</div>' : '') : '') +
          '</div>';
      }).join('') +
      '<p class="note">Respiro dà informazioni generali e non sostituisce il parere del medico, soprattutto per i farmaci.</p></main>';
  }

  function viewPiani() {
    const trig = activeTriggers();
    const others = TRIGGERS.filter((t) => !S.triggers.includes(t.id));
    return '<main class="screen no-nav">' + backBar('Piani “se… allora”') +
      '<h1 class="h-xl">Decidi adesso, così dopo è facile</h1>' +
      '<p class="lead">Un piano per ogni momento a rischio. Scrivilo con parole tue: “Se succede…, allora faccio…”.</p>' +
      trig.map((t) => '<div class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span class="h-m">' + esc(t.label) + '</span><button type="button" class="link-btn" data-act="plan-remove" data-id="' + t.id + '">Togli</button></div>' +
        '<textarea class="input" data-plan="' + t.id + '" aria-label="Piano per ' + esc(t.label) + '">' + esc(planFor(t.id)) + '</textarea></div>').join('') +
      S.customPlans.map((p, i) => '<div class="card"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><input class="input" data-cplan-label="' + i + '" value="' + esc(p.label) + '" aria-label="Nome del momento" style="min-height:44px"><button type="button" class="link-btn" data-act="cplan-remove" data-id="' + i + '">Togli</button></div>' +
        '<textarea class="input" data-cplan="' + i + '" aria-label="Piano">' + esc(p.plan) + '</textarea></div>').join('') +
      (others.length ? '<span class="kicker">Aggiungi un momento</span><div class="chips">' + others.map((t) => '<button type="button" class="chip" data-act="plan-add" data-id="' + t.id + '">+ ' + esc(t.label) + '</button>').join('') + '</div>' : '') +
      '<button type="button" class="btn ghost" data-act="cplan-add">+ Un momento tutto mio</button>' +
      '<p class="note">I piani si salvano mentre scrivi.</p></main>';
  }

  function viewMotivi() {
    return '<main class="screen no-nav">' + backBar('I miei motivi') +
      '<h1 class="h-xl">Perché lo stai facendo</h1>' +
      '<p class="lead">Quando la voglia spinge, questi motivi ti ricordano cosa conta per te.</p>' +
      (S.reasons.length ? S.reasons.map((r, i) => '<div class="card" style="flex-direction:row;align-items:center"><span class="h-m" style="flex:1">' + esc(r) + '</span><button type="button" class="icon-btn" data-act="reason-remove" data-id="' + i + '" aria-label="Togli ' + esc(r) + '">' + I.close + '</button></div>').join('') : '<div class="empty">Ancora nessun motivo.</div>') +
      '<div class="row"><input class="input" id="newReason" placeholder="Aggiungi un motivo"><button type="button" class="btn primary" style="flex:none" data-act="reason-add">Aggiungi</button></div>' +
      '<span class="kicker">Spunti</span><div class="chips">' + REASONS.filter((r) => !S.reasons.includes(r)).map((r) => '<button type="button" class="chip" data-act="reason-quick" data-val="' + esc(r) + '">+ ' + esc(r) + '</button>').join('') + '</div></main>';
  }

  function viewAiuti() {
    return '<main class="screen no-nav">' + backBar('Aiuti e contatti') +
      '<h1 class="h-xl">Non devi farcela senza aiuto</h1>' +
      '<p class="lead">Gli aiuti più efficaci si scelgono con un professionista. Qui trovi da dove partire.</p>' +
      '<div class="card sky"><span class="eyebrow" style="color:#2A2F6B">Telefono Verde contro il Fumo · ISS</span><p>Gratuito e anonimo. Psicologi esperti ti seguono al telefono e ti indicano il centro antifumo più vicino.</p><p style="font-size:14px">Dal lunedì al venerdì, dalle 10 alle 16.</p>' +
      '<a class="btn primary" href="tel:800554088">Chiama l’800 554088</a></div>' +
      '<div class="card"><span class="h-m">Centri antifumo</span><p style="font-size:14px">Nei centri antifumo del Servizio sanitario trovi visite, supporto e terapia. La citisina (Recigar) è rimborsata quando la prescrive un centro antifumo.</p>' +
      '<a class="btn ghost" href="https://smettodifumare.iss.it" target="_blank" rel="noopener">Trova il centro più vicino</a></div>' +
      '<div class="card"><span class="h-m">Gli aiuti con le prove più forti</span><div class="list">' +
      [['Sigaretta elettronica con nicotina', 'Aiuta più della terapia sostitutiva classica, secondo Cochrane. L’obiettivo resta smettere di fumare tabacco.'],
        ['Citisina e vareniclina', 'Farmaci su prescrizione che riducono voglia e piacere della sigaretta.'],
        ['Cerotto più gomme o pastiglie', 'Il cerotto copre la giornata, la forma rapida aiuta nelle voglie improvvise.'],
        ['Bupropione', 'Un altro farmaco su prescrizione, con prove un po’ più deboli.']].map(([t, s]) => '<div class="item"><span class="grow"><b>' + t + '</b><small>' + s + '</small></span></div>').join('') + '</div>' +
      '<p class="note" style="padding:0">Respiro non indica dosi né quale scegliere: chiedi al medico o al farmacista, soprattutto se sei in gravidanza o prendi altri farmaci.</p></div>' +
      '<div class="card"><span class="h-m">La tua persona</span>' + (S.contact.name ? '<p>' + esc(S.contact.name) + (S.contact.phone ? ' · ' + esc(S.contact.phone) : '') + '</p>' : '<p style="color:#4A5072">Nessun contatto salvato.</p>') +
      '<button type="button" class="btn ghost" data-act="go" data-id="impostazioni">Modifica</button></div></main>';
  }

  function viewSalvadanaio() {
    const saved = moneySaved();
    const cost = Number(S.reward.cost) || 0;
    const frac = cost ? Math.min(saved / cost, 1) : 0;
    const perDay = S.cigsPerDay * S.packPrice / Math.max(S.packSize, 1);
    const daysTo = cost && saved < cost && perDay > 0 ? Math.ceil((cost - saved) / perDay) : 0;
    return '<main class="screen no-nav">' + backBar('Salvadanaio') +
      '<h1 class="h-xl">I soldi del fumo, per te</h1>' +
      '<p class="lead">Ogni giorno senza fumo mette da parte ' + euro(perDay) + '. Scegli un premio: vederlo avvicinarsi aiuta a tenere duro.</p>' +
      '<div class="card" style="align-items:center;text-align:center;gap:4px"><span class="small">Messi da parte</span><span style="font-family:var(--display);font-size:52px;font-weight:800;letter-spacing:-0.05em">' + euro(saved) + '</span>' +
      (cost ? '<div class="timebar" style="width:100%;margin-top:8px"><i style="width:' + Math.round(frac * 100) + '%"></i></div><span class="small" style="margin-top:6px">' + (frac >= 1 ? 'Premio raggiunto: è tuo.' : 'Mancano ' + euro(cost - saved) + ', circa ' + daysTo + ' ' + plural(daysTo, 'giorno', 'giorni')) + '</span>' : '') + '</div>' +
      '<label class="field">Il tuo premio<input class="input" data-set="reward.name" value="' + esc(S.reward.name) + '" placeholder="Es. un weekend al lago"></label>' +
      '<label class="field">Quanto costa (€)<input class="input" type="number" inputmode="decimal" min="0" data-set="reward.cost" data-num="1" value="' + esc(cost || '') + '" placeholder="Es. 200"></label>' +
      '<p class="note">Un consiglio: sposta davvero quei soldi su un conto o in un barattolo. Rendere il premio concreto lo rende più forte.</p></main>';
  }

  /* ---------- Diario ---------- */
  function viewDiario() {
    const days = [];
    for (let i = 13; i >= 0; i--) days.push(startOfDay(now() - i * DAY));
    const byDay = days.map((d) => ({
      d,
      ok: S.cravings.filter((c) => c.t >= d && c.t < d + DAY && c.outcome === 'superata').length,
      ko: S.cravings.filter((c) => c.t >= d && c.t < d + DAY && c.outcome === 'fumato').length + S.lapses.filter((l) => l.t >= d && l.t < d + DAY && !l.fromCraving).length
    }));
    const max = Math.max(3, ...byDay.map((x) => x.ok + x.ko));
    const trigCount = {};
    S.cravings.concat(S.lapses).forEach((c) => { if (c.trigger) trigCount[c.trigger] = (trigCount[c.trigger] || 0) + 1; });
    const top = Object.entries(trigCount).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const label = (id) => (TRIGGERS.find((t) => t.id === id) || {}).label || id;
    const entries = S.cravings.map((c) => Object.assign({ kind: 'c' }, c)).concat(S.lapses.filter((l) => !l.fromCraving).map((l) => Object.assign({ kind: 'l' }, l))).sort((a, b) => b.t - a.t).slice(0, 30);
    const avg = (() => { const r = S.cravings.filter((c) => c.after != null && c.intensity != null); if (!r.length) return null; return (r.reduce((a, c) => a + (c.intensity - c.after), 0) / r.length).toFixed(1); })();
    return '<main class="screen no-nav">' + backBar('Diario delle voglie', 'oggi') +
      '<h1 class="h-xl">Le tue onde</h1>' +
      '<p class="lead">Segnare le voglie ti mostra quando arrivano e quanto durano poco. ' + (avg ? 'Dopo la guida, la tua voglia cala in media di <b>' + avg + '</b> punti.' : '') + '</p>' +
      '<div class="card"><span class="eyebrow">Ultimi 14 giorni</span><div class="chart" role="img" aria-label="Voglie superate e sigarette fumate negli ultimi 14 giorni">' +
      byDay.map((x) => '<div class="col">' + (x.ok ? '<i style="height:' + (x.ok / max * 100) + '%"></i>' : '') + (x.ko ? '<i class="lapse" style="height:' + (x.ko / max * 100) + '%"></i>' : '') + '</div>').join('') + '</div>' +
      '<div class="chart-x">' + byDay.map((x) => '<span>' + new Date(x.d).getDate() + '</span>').join('') + '</div>' +
      '<div class="legend"><span><i style="background:#2A2F6B"></i>superate</span><span><i style="background:#C43D26"></i>fumate</span></div></div>' +
      (top.length ? '<div class="card"><span class="eyebrow">I tuoi momenti più duri</span>' + top.map(([id, n]) => '<div class="item"><span class="grow"><b>' + esc(label(id)) + '</b></span><span class="small">' + n + '</span></div>').join('') +
        '<button type="button" class="btn ghost" data-act="go" data-id="piani">Rivedi i piani</button></div>' : '') +
      '<button type="button" class="btn primary" data-act="quick-log">Segna una voglia superata</button>' +
      (isBefore() ? '<button type="button" class="btn ghost" data-act="log-cig">Segna una sigaretta (preparazione)</button>' : '') +
      '<div class="card" style="padding:4px 16px"><div class="list">' + (entries.length ? entries.map((e) =>
        '<div class="item"><span class="check' + (e.kind === 'c' && e.outcome === 'superata' ? ' on' : '') + '" style="' + (e.kind === 'l' || e.outcome === 'fumato' ? 'background:#C43D26;border-color:#C43D26' : '') + '">' + (e.kind === 'c' && e.outcome === 'superata' ? I.tick : '') + '</span>' +
        '<span class="grow"><b>' + (e.kind === 'l' ? (e.prep ? 'Sigaretta (preparazione)' : 'Ho fumato' + (e.count > 1 ? ' · ' + e.count : '')) : e.outcome === 'superata' ? 'Voglia superata' : 'Voglia, ho fumato') + '</b><small>' + esc(fmtDate(e.t, true)) + (e.trigger ? ' · ' + esc(label(e.trigger)) : '') + (e.intensity != null ? ' · forza ' + e.intensity + (e.after != null ? ' → ' + e.after : '') : '') + '</small></span></div>').join('') : '<div class="empty">Qui compariranno le voglie che segni.</div>') + '</div></div></main>';
  }

  /* ---------- SOS ---------- */
  function startSos() {
    ui.sos = { start: now(), mode: 'main', intensity: null, after: null, trigger: null, surf: 0, moveIdx: 0, moveStart: null };
  }
  function sosPhase() {
    const t = ((now() - ui.sos.start) / 1000) % 12;
    if (t < 4) return ['Inspira', Math.floor(t) + 1 + ' di 4'];
    if (t < 6) return ['Trattieni', Math.floor(t - 4) + 1 + ' di 2'];
    return ['Espira', Math.floor(t - 6) + 1 + ' di 6'];
  }
  function sosLeft() { const left = Math.max(0, 300 - Math.floor((now() - ui.sos.start) / 1000)); return Math.floor(left / 60) + ':' + pad(left % 60); }
  function viewSos() {
    if (!ui.sos) startSos();
    const s = ui.sos;
    const head = '<div class="top"><button type="button" class="icon-btn" data-act="sos-close" aria-label="Chiudi">' + I.close + '</button><span class="pill" data-live="sosleft">resisti ancora ' + sosLeft() + '</span></div>';
    if (s.mode === 'surf') {
      const step = SURF_STEPS[s.surf];
      return '<main class="screen dark no-nav">' + head +
        '<span class="kicker">Cavalca l’onda · ' + (s.surf + 1) + ' di ' + SURF_STEPS.length + '</span><h1 class="h-xl">' + esc(step.t) + '</h1><p class="lead">' + esc(step.d) + '</p>' +
        (s.surf === 0 ? '<span class="small">Quanto è forte adesso, da 1 a 10?</span>' + scale('intensity', s.intensity) : '') +
        (s.surf === SURF_STEPS.length - 1 ? '<span class="small">E adesso, da 1 a 10?</span>' + scale('after', s.after) : '') +
        '<div style="height:120px;display:flex;align-items:center;justify-content:center">' + waveSvg(s.surf) + '</div>' +
        '<div class="ob-foot"><button type="button" class="btn ghost" data-act="sos-mode" data-id="main">Torna al respiro</button><button type="button" class="btn sky" style="flex:1" data-act="surf-next">' + (s.surf === SURF_STEPS.length - 1 ? 'Fatto' : 'Avanti') + '</button></div></main>';
    }
    if (s.mode === 'move') {
      const mv = MOVES[s.moveIdx];
      const el = s.moveStart ? Math.floor((now() - s.moveStart) / 1000) : 0;
      return '<main class="screen dark no-nav">' + head +
        '<span class="kicker">Tre minuti di movimento · ' + (s.moveIdx + 1) + ' di ' + MOVES.length + '</span><h1 class="h-xl">' + esc(mv.t) + '</h1>' +
        '<p class="lead">Muoversi abbassa la voglia subito e per un po’ dopo. Va bene anche piano.</p>' +
        '<div class="breath" style="height:220px"><span class="label" style="color:#fff"><b style="font-size:64px" data-live="movecount">' + Math.max(0, mv.s - el) + '</b><span style="color:#C9CEE8">secondi</span></span></div>' +
        '<div class="ob-foot"><button type="button" class="btn ghost" data-act="sos-mode" data-id="main">Basta così</button><button type="button" class="btn sky" style="flex:1" data-act="move-next">' + (s.moveIdx === MOVES.length - 1 ? 'Finito' : 'Prossimo') + '</button></div></main>';
    }
    if (s.mode === 'end') {
      return '<main class="screen dark no-nav">' + head.replace(/<span class="pill"[^]*?<\/span>/, '') +
        '<h1 class="h-xl">Com’è andata?</h1><p class="lead">Segnarlo ti aiuta a vedere quali momenti sono più duri.</p>' +
        '<span class="small">Cosa l’ha accesa?</span><div class="chips">' + TRIGGERS.map((t) => '<button type="button" class="chip" data-act="sos-trigger" data-id="' + t.id + '" aria-pressed="' + (s.trigger === t.id) + '">' + esc(t.label) + '</button>').join('') + '</div>' +
        (s.intensity == null ? '<span class="small">Quanto era forte, da 1 a 10?</span>' + scale('intensity', s.intensity) : '') +
        '<div class="ob-foot" style="flex-direction:column"><button type="button" class="btn sky block" data-act="sos-save" data-id="superata">L’ho lasciata passare</button><button type="button" class="btn ghost block" data-act="sos-save" data-id="fumato">Ho fumato</button></div></main>';
    }
    const [ph, cnt] = sosPhase();
    const trig = activeTriggers();
    const plan = trig.length ? trig[Math.floor(now() / 60000) % trig.length] : null;
    const contact = S.contact.phone ? '<a class="tool" href="tel:' + esc(S.contact.phone.replace(/\s+/g, '')) + '">' + I.phone + 'Chiama ' + esc(S.contact.name || 'la tua persona') + '</a>' : '<a class="tool" href="tel:800554088">' + I.phone + 'Telefono Verde</a>';
    return '<main class="screen dark no-nav">' + head +
      '<h1 class="h-xl">È un’onda.<br>Arriva, sale, passa.</h1>' +
      '<p class="lead">' + (cravingsBeaten() ? 'Ne hai già superate ' + cravingsBeaten() + '. ' : '') + 'Respira con il cerchio finché il tempo non finisce.</p>' +
      '<div class="breath"><span class="orb" style="animation-delay:-' + (((now() - s.start) / 1000) % 12).toFixed(2) + 's"></span><span class="label"><b data-live="phase">' + ph + '</b><span data-live="count">' + cnt + '</span></span></div>' +
      (plan ? '<div class="plan-box"><span class="small">Il tuo piano · ' + esc(plan.label) + '</span><p>' + esc(planFor(plan.id)) + '</p></div>' : '') +
      (S.reasons.length ? '<div class="plan-box"><span class="small">Ricordati perché</span><p>' + esc(S.reasons[Math.floor(now() / 30000) % S.reasons.length]) + '</p></div>' : '') +
      '<div class="tools">' +
      '<button type="button" class="tool" data-act="sos-mode" data-id="surf">' + I.wave + 'Cavalca l’onda</button>' +
      '<button type="button" class="tool" data-act="sos-mode" data-id="move">' + I.move + '3 minuti di movimento</button>' +
      '<button type="button" class="tool" data-act="game" data-id="nuvole">' + I.cloud + 'Spegni il fumo</button>' +
      contact +
      '<button type="button" class="tool" data-act="go" data-id="coach">' + I.chat + 'Scrivi al coach</button>' +
      '<button type="button" class="tool" data-act="toast" data-msg="Un bicchiere d’acqua fresca, a piccoli sorsi.">' + I.water + 'Un bicchiere d’acqua</button>' +
      '</div>' +
      '<button type="button" class="btn sky block" data-act="sos-mode" data-id="end">È passata</button></main>';
  }
  function scale(field, val) {
    return '<div class="scale" role="group">' + Array.from({ length: 10 }, (_, i) => '<button type="button" data-act="sos-scale" data-field="' + field + '" data-id="' + (i + 1) + '" aria-pressed="' + (val === i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>';
  }
  function waveSvg(step) {
    const h = [10, 40, 60, 40, 15][step] || 20;
    return '<svg viewBox="0 0 300 100" width="300" height="100" aria-hidden="true"><path d="M0 80 C60 80 80 ' + (80 - h) + ' 150 ' + (80 - h) + ' S240 80 300 80" fill="none" stroke="#C7D2FA" stroke-width="4" stroke-linecap="round"/><circle cx="150" cy="' + (80 - h - 10) + '" r="8" fill="#FF9F6E"/></svg>';
  }
  function saveCraving(outcome) {
    const s = ui.sos;
    const entry = { t: now(), outcome, trigger: s.trigger, intensity: s.intensity, after: s.after };
    S.cravings.push(entry);
    if (outcome === 'fumato' && !isBefore()) S.lapses.push({ t: now(), count: 1, trigger: s.trigger, fromCraving: true });
    save();
    ui.sos = null;
    if (outcome === 'fumato' && !isBefore()) { ui.screen = 'lapse'; ui.lapseDraft = { count: 1, trigger: s.trigger, already: true }; }
    else { ui.screen = 'oggi'; toast(outcome === 'superata' ? 'Onda superata. Ne hai battute ' + cravingsBeaten() : 'Segnato. Domani è un altro giorno'); }
    render();
  }

  /* ---------- Ho fumato ---------- */
  function viewLapse() {
    const d = ui.lapseDraft || (ui.lapseDraft = { count: 1, trigger: null, already: false });
    return '<main class="screen no-nav">' + backBar('Ho fumato', 'oggi') +
      '<h1 class="h-xl">Una scivolata non cancella la strada fatta</h1>' +
      '<p class="lead">Succede a tante persone, e molte ce la fanno proprio dopo. Capiamo cosa è successo, senza giudicarti.</p>' +
      (d.already ? '' : '<div class="card"><span class="h-m">Quante sigarette?</span><div class="row" style="align-items:center"><button type="button" class="btn ghost" style="flex:none;width:52px;padding:0" data-act="lapse-count" data-id="-1" aria-label="Meno">−</button><span style="text-align:center;font-family:var(--display);font-size:32px;font-weight:800">' + d.count + '</span><button type="button" class="btn ghost" style="flex:none;width:52px;padding:0" data-act="lapse-count" data-id="1" aria-label="Più">+</button></div></div>') +
      '<div class="card"><span class="h-m">Cosa stava succedendo?</span><div class="chips">' + TRIGGERS.map((t) => '<button type="button" class="chip" data-act="lapse-trigger" data-id="' + t.id + '" aria-pressed="' + (d.trigger === t.id) + '">' + esc(t.label) + '</button>').join('') + '</div></div>' +
      (d.trigger ? '<div class="card peach"><span class="eyebrow">Il piano per questo momento</span><textarea class="input" data-plan="' + d.trigger + '" aria-label="Piano aggiornato">' + esc(planFor(d.trigger)) + '</textarea><p style="font-size:13px">Cambialo pensando a com’è andata: cosa faresti di diverso la prossima volta?</p></div>' : '') +
      '<div class="card"><span class="h-m">E adesso?</span><p style="font-size:14px;color:#4A5072">Se è stata una sigaretta isolata, continua il percorso: il contatore resta. Se hai ripreso a fumare come prima, puoi scegliere un nuovo giorno X.</p>' +
      '<button type="button" class="btn primary" data-act="lapse-save" data-id="continue">Continuo il percorso</button>' +
      '<button type="button" class="btn ghost" data-act="lapse-save" data-id="restart">Riparto da oggi</button></div></main>';
  }

  /* ---------- Giochi ---------- */
  function viewGiochi() {
    return '<main class="screen no-nav">' + backBar('Giochi per le mani') +
      '<h1 class="h-xl">Tieni occupate le mani</h1><p class="lead">Un minuto di gioco basta spesso a far passare l’onda più alta.</p>' +
      '<button type="button" class="card night" data-act="game" data-id="nuvole"><span class="card-row">' + I.cloud + '<span style="flex:1"><span class="h-m" style="display:block">Spegni il fumo</span><span class="small">Un minuto · record ' + (S.bestClouds || 0) + ' nuvole</span></span></span></button>' +
      '<button type="button" class="card night" data-act="game" data-id="memory"><span class="card-row">' + I.wave + '<span style="flex:1"><span class="h-m" style="display:block">Memory delle forme</span><span class="small">' + (S.bestMemory ? 'Record ' + S.bestMemory + ' mosse' : 'Trova le coppie') + '</span></span></span></button></main>';
  }
  function startClouds() {
    stopGame();
    ui.game = { kind: 'nuvole', on: [1, 5, 10], score: 0, time: 60 };
    ui.game.loop = setInterval(() => {
      const g = ui.game; if (!g || g.kind !== 'nuvole') return;
      if (g.time <= 0) { clearInterval(g.loop); return; }
      const free = []; for (let i = 0; i < 12; i++) if (!g.on.includes(i)) free.push(i);
      if (free.length) g.on.push(free[Math.floor(Math.random() * free.length)]);
      if (g.time > 30 && free.length > 1 && Math.random() < .25) g.on.push(free.filter((x) => !g.on.includes(x))[0]);
      g.time -= 1;
      if (g.time <= 0 && g.score > (S.bestClouds || 0)) { S.bestClouds = g.score; save(); }
      renderGame();
    }, 1000);
  }
  function startMemory() {
    stopGame();
    const deck = [0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5);
    ui.game = { kind: 'memory', deck, up: [], got: [], moves: 0, lock: false };
  }
  function stopGame() { if (ui.game && ui.game.loop) clearInterval(ui.game.loop); ui.game = null; }
  function gameBody() {
    const g = ui.game;
    if (g.kind === 'nuvole') {
      return '<div style="display:flex;align-items:center;gap:12px;padding:0 4px"><span style="font-family:var(--display);font-size:44px;font-weight:800;letter-spacing:-0.05em;line-height:1">' + g.score + '</span><span class="small" style="line-height:1.2">nuvole<br>spente</span>' +
        '<span style="flex:1;display:flex;flex-direction:column;gap:6px;margin-left:8px"><span class="small" style="align-self:flex-end;color:#14183A">' + g.time + ' s</span><span class="timebar"><i style="width:' + Math.round(g.time / 60 * 100) + '%"></i></span></span></div>' +
        '<div class="board">' + Array.from({ length: 12 }, (_, i) => {
          const on = g.on.includes(i);
          return '<button type="button" class="cell' + (on ? ' on' : '') + '" data-act="cloud" data-id="' + i + '" aria-label="' + (on ? 'Spegni la nuvola' : 'Cielo libero') + '">' + (on ? '<svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true"><circle cx="22" cy="26" r="14" fill="#8E9AC6"/><circle cx="38" cy="20" r="16" fill="#A7B1D6"/><circle cx="48" cy="30" r="10" fill="#8E9AC6"/><rect x="14" y="30" width="40" height="10" rx="5" fill="#A7B1D6"/></svg>' : (i % 4 === 1 ? '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><circle cx="10" cy="10" r="3" fill="#FFC9A8"/></svg>' : '')) + '</button>';
        }).join('') +
        (g.time <= 0 ? '<div class="over"><span style="font-family:var(--display);font-size:26px;font-weight:800;letter-spacing:-0.03em">Un minuto, senza fumare.</span><span style="font-size:15px;color:#C9CEE8">' + g.score + ' nuvole spente' + (g.score >= (S.bestClouds || 0) && g.score > 0 ? ' · nuovo record' : '') + '. La voglia com’è adesso?</span></div>' : '') + '</div>';
    }
    const done = g.got.length === 12;
    return '<div style="display:flex;justify-content:space-between;padding:0 4px"><span class="small">' + g.moves + ' mosse</span><span class="small">' + g.got.length / 2 + ' di 6 coppie</span></div>' +
      '<div class="mem">' + g.deck.map((v, i) => {
        const shown = g.up.includes(i) || g.got.includes(i);
        return '<button type="button" class="' + (g.got.includes(i) ? 'got' : g.up.includes(i) ? 'up' : '') + '" data-act="mem" data-id="' + i + '" aria-label="' + (shown ? 'Carta scoperta' : 'Carta coperta') + '">' + (shown ? MEM_SHAPES[v] : '') + '</button>';
      }).join('') + '</div>' +
      (done ? '<div class="card sky" style="text-align:center;align-items:center"><span class="h-m">Fatto in ' + g.moves + ' mosse</span><span class="small" style="color:#2A2F6B">' + (S.bestMemory === g.moves ? 'Nuovo record' : 'Record: ' + S.bestMemory) + '</span></div>' : '');
  }
  function viewGame() {
    const g = ui.game;
    const title = g.kind === 'nuvole' ? 'Spegni il fumo' : 'Memory delle forme';
    const sub = g.kind === 'nuvole' ? 'Tocca le nuvole prima che riempiano il cielo.' : 'Gira due carte alla volta e trova le coppie.';
    return '<main class="screen no-nav"><div class="top"><button type="button" class="icon-btn" data-act="game-exit" aria-label="Indietro">' + I.back + '</button><span class="top-date">Gioco</span></div>' +
      '<h1 class="h-xl">' + title + '</h1><p class="lead">' + sub + '</p><div id="gamebody" style="display:flex;flex-direction:column;gap:12px">' + gameBody() + '</div>' +
      '<div class="ob-foot"><button type="button" class="btn ghost" data-act="game" data-id="' + g.kind + '">Ancora</button><button type="button" class="btn primary" style="flex:1" data-act="game-done">La voglia è passata</button></div></main>';
  }
  function renderGame() { const el = document.getElementById('gamebody'); if (el && ui.game) el.innerHTML = gameBody(); }

  /* ---------- Coach ---------- */
  function viewCoach() {
    const times = [['m', 'mattina'], ['p', 'pomeriggio'], ['s', 'sera']];
    const log = S.chat.slice(-30);
    return '<main class="screen"><div class="top" style="justify-content:flex-start;gap:12px">' +
      '<svg viewBox="0 0 52 52" width="52" height="52" aria-hidden="true" style="flex:none"><circle cx="26" cy="26" r="25" fill="#2A2F6B"/><circle cx="26" cy="26" r="17" fill="none" stroke="#C7D2FA" stroke-width="2" opacity=".6"/><circle cx="26" cy="26" r="9" fill="#C7D2FA"/><circle cx="40" cy="12" r="5" fill="#FF9F6E"/></svg>' +
      '<div style="display:flex;flex-direction:column"><h1 class="h-l" style="letter-spacing:-0.04em">Il tuo coach</h1><span class="small">Ti scrive nei momenti che scegli tu</span></div></div>' +
      '<div class="card" style="padding:12px 14px"><span class="eyebrow">Promemoria nei tuoi momenti</span><div class="times">' +
      times.map(([id, l]) => { const r = S.reminders[id]; return '<button type="button" class="time-toggle" data-act="rem-toggle" data-id="' + id + '" aria-pressed="' + r.on + '"><b>' + esc(r.time) + '</b>' + (r.on ? l : 'spento') + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="link-btn" style="align-self:flex-start;padding-top:2px" data-act="go" data-id="impostazioni">Cambia orari e notifiche</button></div>' +
      '<div class="chat" id="chat">' + log.map((m) => '<div class="bubble ' + m.from + '">' + esc(m.text) + (m.go ? '<br><button type="button" class="link-btn" style="padding:6px 0 0;min-height:0" data-act="go" data-id="' + m.go + '">' + goLabel(m.go) + '</button>' : '') + '</div>').join('') + '</div>' +
      '<div class="chips">' + Object.keys(COACH_REPLIES).map((q) => '<button type="button" class="chip" data-act="ask" data-val="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' +
      '</main>' + nav();
  }
  function goLabel(go) { return ({ sos: 'Apri il respiro guidato', lapse: 'Registra cosa è successo', motivi: 'Apri i tuoi motivi' })[go] || 'Apri'; }
  function ask(q) {
    const [ans, go] = COACH_REPLIES[q];
    S.chat.push({ from: 'u', text: q, t: now() });
    let text = ans;
    if (ans === '__reasons__') text = S.reasons.length ? 'Lo hai scritto tu: ' + S.reasons.join(', ').toLowerCase() + '.' : 'Non hai ancora scritto i tuoi motivi. Facciamolo adesso?';
    S.chat.push({ from: 'c', text, t: now() + 1, go });
    if (S.chat.length > 80) S.chat = S.chat.slice(-80);
    save();
    render();
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }), 50);
  }

  /* ---------- Impostazioni ---------- */
  function viewImpostazioni() {
    const perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    return '<main class="screen no-nav">' + backBar('Impostazioni', 'oggi') +
      '<h1 class="h-xl">Impostazioni</h1>' +
      '<div class="card"><span class="h-m">Tu</span>' +
      '<label class="field">Nome<input class="input" data-set="name" value="' + esc(S.name) + '"></label>' +
      '<label class="field">Giorno X<input class="input" type="datetime-local" data-set="quitDate" data-date="1" value="' + (S.quitDate ? toLocalInput(S.quitDate) : '') + '"></label>' +
      '<span class="small">Metodo</span><div class="chips"><button type="button" class="chip" data-act="method" data-id="colpo" aria-pressed="' + (S.method === 'colpo') + '">Di colpo</button><button type="button" class="chip" data-act="method" data-id="scalare" aria-pressed="' + (S.method === 'scalare') + '">Scalando</button></div>' +
      '<div class="grid2"><label class="field">Sigarette al giorno<input class="input" type="number" inputmode="numeric" min="1" data-set="cigsPerDay" data-num="1" value="' + S.cigsPerDay + '"></label>' +
      '<label class="field">Prezzo pacchetto (€)<input class="input" type="number" inputmode="decimal" step="0.1" data-set="packPrice" data-num="1" value="' + S.packPrice + '"></label></div>' +
      '<label class="field">Sigarette nel pacchetto<input class="input" type="number" inputmode="numeric" min="1" data-set="packSize" data-num="1" value="' + S.packSize + '"></label></div>' +
      '<div class="card"><span class="h-m">La tua persona</span>' +
      '<label class="field">Nome<input class="input" data-set="contact.name" value="' + esc(S.contact.name) + '"></label>' +
      '<label class="field">Telefono<input class="input" type="tel" data-set="contact.phone" value="' + esc(S.contact.phone) + '"></label></div>' +
      '<div class="card"><span class="h-m">Promemoria</span>' +
      ['m', 'p', 's'].map((id) => { const r = S.reminders[id]; return '<div class="item"><span class="grow"><b>' + ({ m: 'Mattina', p: 'Pomeriggio', s: 'Sera' })[id] + '</b></span><input class="input" type="time" style="width:120px" data-rem="' + id + '" value="' + esc(r.time) + '" aria-label="Orario"><button type="button" class="check' + (r.on ? ' on' : '') + '" data-act="rem-toggle" data-id="' + id + '" aria-pressed="' + r.on + '" aria-label="Attiva">' + (r.on ? I.tick : '') + '</button></div>'; }).join('') +
      (perm === 'granted' ? '<p style="font-size:14px;color:#2E7A57;font-weight:600">Notifiche attive.</p>' : perm === 'unsupported' ? '<p style="font-size:14px;color:#4A5072">Per le notifiche su iPhone aggiungi Respiro alla schermata Home e aprilo da lì.</p>' : '<button type="button" class="btn ghost" data-act="notif">Attiva le notifiche</button>') +
      '<p class="note" style="padding:0">I promemoria arrivano quando Respiro è aperto o in sottofondo; quando lo riapri trovi il messaggio del momento. Per notifiche anche ad app chiusa serve un piccolo server, che si può aggiungere in seguito.</p></div>' +
      '<div class="card"><span class="h-m">I tuoi dati</span><p style="font-size:14px;color:#4A5072">Restano solo su questo telefono. Puoi salvarne una copia o spostarli su un altro dispositivo.</p>' +
      '<div class="row"><button type="button" class="btn ghost" data-act="export">Esporta</button><label class="btn ghost" style="cursor:pointer">Importa<input type="file" accept="application/json" data-act-change="import" class="sr"></label></div>' +
      '<button type="button" class="link-btn" style="color:#C43D26;align-self:flex-start" data-act="wipe">Cancella tutto e ricomincia</button></div>' +
      '<p class="note">Respiro dà informazioni generali e strumenti di supporto. Non sostituisce il medico. Se stai prendendo farmaci o sei in gravidanza, parla con un professionista prima di usare aiuti alla nicotina.</p></main>';
  }

  /* ---------- Render ---------- */
  function view() {
    if (!S.onboarded) return viewOnboarding();
    switch (ui.screen) {
      case 'oggi': return viewOggi();
      case 'percorso': return viewPercorso();
      case 'kit': return viewKit();
      case 'coach': return viewCoach();
      case 'strategie': return viewStrategie();
      case 'piani': return viewPiani();
      case 'motivi': return viewMotivi();
      case 'aiuti': return viewAiuti();
      case 'salvadanaio': return viewSalvadanaio();
      case 'diario': return viewDiario();
      case 'sos': return viewSos();
      case 'lapse': return viewLapse();
      case 'giochi': return viewGiochi();
      case 'game': return ui.game ? viewGame() : viewGiochi();
      case 'impostazioni': return viewImpostazioni();
      default: return viewOggi();
    }
  }
  function render(keepScroll) {
    const y = window.scrollY;
    $app.innerHTML = view();
    document.body.style.background = (ui.screen === 'sos' && S.onboarded) ? '#14183A' : '';
    document.querySelector('meta[name="theme-color"]').setAttribute('content', (ui.screen === 'sos' && S.onboarded) ? '#14183A' : '#EEF1F7');
    if (keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  }
  function go(id) {
    if (id === 'sos') startSos(); else ui.sos = null;
    stopGame();
    if (id !== 'lapse') ui.lapseDraft = null;
    ui.screen = id;
    ui.openStrategy = null;
    render();
  }

  /* ---------- Eventi ---------- */
  let lastTabTap = { id: null, t: 0 };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, id = el.dataset.id;
    const d = ui.obDraft;
    switch (act) {
      case 'tab': {
        const t = now();
        if (id === 'oggi' && lastTabTap.id === 'oggi' && t - lastTabTap.t < 350 && ui.screen === 'oggi') { checkUpdate(true); return; }
        lastTabTap = { id, t };
        go(id); break;
      }
      case 'go': go(id); break;
      case 'refresh-hint': break;
      case 'toast': toast(el.dataset.msg); break;
      case 'ob-next':
        if (ui.ob < OB_STEPS - 1) { ui.ob++; render(); } else finishOnboarding();
        break;
      case 'ob-back': ui.ob = Math.max(0, ui.ob - 1); render(); break;
      case 'ob-when': d.when = id; if (id === 'gia') d.quitInput = toLocalInput(now() - DAY); if (id === 'scelgo') d.quitInput = toLocalInput(now() + 2 * DAY); render(true); break;
      case 'ob-method': d.method = id; render(true); break;
      case 'ob-toggle': {
        const list = d[el.dataset.list], v = el.dataset.val;
        const i = list.indexOf(v);
        if (i >= 0) list.splice(i, 1); else list.push(v);
        if (el.dataset.list === 'aids' && v === 'nessuno' && i < 0) d.aids = ['nessuno'];
        else if (el.dataset.list === 'aids' && v !== 'nessuno') d.aids = d.aids.filter((x) => x !== 'nessuno');
        render(true); break;
      }
      case 'ob-add-reason': {
        const v = (d.customReason || '').trim();
        if (v && !d.reasons.includes(v)) d.reasons.push(v);
        d.customReason = ''; render(true); break;
      }
      case 'stage': ui.openStage = (ui.openStage == null ? Math.max(0, stageIndex()) : ui.openStage) === Number(id) ? -1 : Number(id); render(true); break;
      case 'task': {
        if (S.tasksDone[id]) delete S.tasksDone[id]; else S.tasksDone[id] = now();
        save(); render(true);
        if (S.tasksDone[id]) toast('Fatto. Un passo in più');
        break;
      }
      case 'strategy': ui.openStrategy = ui.openStrategy === id ? null : id; render(true); break;
      case 'plan-add': if (!S.triggers.includes(id)) S.triggers.push(id); if (!S.plans[id]) S.plans[id] = planFor(id); save(); render(true); break;
      case 'plan-remove': S.triggers = S.triggers.filter((x) => x !== id); save(); render(true); break;
      case 'cplan-add': S.customPlans.push({ label: 'Il mio momento', plan: 'Se…, allora…' }); save(); render(true); break;
      case 'cplan-remove': S.customPlans.splice(Number(id), 1); save(); render(true); break;
      case 'reason-add': {
        const inp = document.getElementById('newReason'); const v = inp && inp.value.trim();
        if (v && !S.reasons.includes(v)) { S.reasons.push(v); save(); render(true); }
        break;
      }
      case 'reason-quick': if (!S.reasons.includes(el.dataset.val)) { S.reasons.push(el.dataset.val); save(); render(true); } break;
      case 'reason-remove': S.reasons.splice(Number(id), 1); save(); render(true); break;
      case 'quick-log': S.cravings.push({ t: now(), outcome: 'superata', trigger: null, intensity: null, after: null }); save(); render(true); toast('Segnata. Ne hai battute ' + cravingsBeaten()); break;
      case 'log-cig': S.lapses.push({ t: now(), count: 1, trigger: null, prep: true }); save(); render(true); toast('Segnata. Ti aiuta a conoscere i tuoi momenti'); break;
      case 'sos-close': ui.sos = null; go('oggi'); break;
      case 'sos-mode':
        ui.sos.mode = id;
        if (id === 'surf') ui.sos.surf = 0;
        if (id === 'move') { ui.sos.moveIdx = 0; ui.sos.moveStart = now(); }
        render(); break;
      case 'surf-next':
        if (ui.sos.surf < SURF_STEPS.length - 1) { ui.sos.surf++; render(); }
        else { ui.sos.mode = 'end'; render(); }
        break;
      case 'move-next':
        if (ui.sos.moveIdx < MOVES.length - 1) { ui.sos.moveIdx++; ui.sos.moveStart = now(); render(); }
        else { ui.sos.mode = 'main'; render(); toast('Tre minuti fatti. Com’è la voglia adesso?'); }
        break;
      case 'sos-scale': ui.sos[el.dataset.field] = Number(id); render(true); break;
      case 'sos-trigger': ui.sos.trigger = ui.sos.trigger === id ? null : id; render(true); break;
      case 'sos-save': saveCraving(id); break;
      case 'lapse-count': ui.lapseDraft.count = Math.max(1, Math.min(40, ui.lapseDraft.count + Number(id))); render(true); break;
      case 'lapse-trigger': ui.lapseDraft.trigger = ui.lapseDraft.trigger === id ? null : id; render(true); break;
      case 'lapse-save': {
        const ld = ui.lapseDraft;
        if (!ld.already) S.lapses.push({ t: now(), count: ld.count, trigger: ld.trigger });
        if (ld.trigger && !S.triggers.includes(ld.trigger)) { S.triggers.push(ld.trigger); if (!S.plans[ld.trigger]) S.plans[ld.trigger] = planFor(ld.trigger); }
        if (id === 'restart') { S.quitDate = now(); S.starts = (S.starts || 1) + 1; }
        save();
        ui.lapseDraft = null;
        ui.screen = 'oggi'; render();
        toast(id === 'restart' ? 'Nuovo giorno X: oggi. Il percorso fatto resta tuo' : 'Segnato. Il percorso continua');
        break;
      }
      case 'game':
        ui.screen = 'game';
        if (id === 'nuvole') startClouds(); else startMemory();
        render(); break;
      case 'game-exit': stopGame(); if (ui.sos) { ui.screen = 'sos'; ui.sos.mode = 'main'; render(); } else go('giochi'); break;
      case 'game-done': stopGame(); if (ui.sos) { ui.screen = 'sos'; ui.sos.mode = 'end'; render(); } else go('oggi'); break;
      case 'cloud': {
        const g = ui.game; const n = Number(id);
        if (g && g.time > 0 && g.on.includes(n)) { g.on = g.on.filter((x) => x !== n); g.score++; if (navigator.vibrate) navigator.vibrate(8); renderGame(); }
        break;
      }
      case 'mem': {
        const g = ui.game; const n = Number(id);
        if (!g || g.lock || g.up.includes(n) || g.got.includes(n)) break;
        g.up.push(n);
        if (g.up.length === 2) {
          g.moves++;
          const [a, b] = g.up;
          if (g.deck[a] === g.deck[b]) {
            g.got.push(a, b); g.up = [];
            if (g.got.length === 12 && (!S.bestMemory || g.moves < S.bestMemory)) { S.bestMemory = g.moves; save(); }
          } else {
            g.lock = true;
            setTimeout(() => { if (ui.game === g) { g.up = []; g.lock = false; renderGame(); } }, 700);
          }
        }
        renderGame(); break;
      }
      case 'ask': ask(el.dataset.val); break;
      case 'rem-toggle': S.reminders[id].on = !S.reminders[id].on; save(); render(true); break;
      case 'method': S.method = id; if (id === 'scalare' && !S.planStart) S.planStart = now(); save(); render(true); break;
      case 'notif': askNotifications(); break;
      case 'export': exportData(); break;
      case 'wipe':
        if (confirmWipe()) { localStorage.removeItem(KEY); S = load(); ui.ob = 0; ui.obDraft = null; ui.screen = 'oggi'; render(); }
        break;
    }
  });

  function confirmWipe() {
    const el = document.querySelector('[data-act="wipe"]');
    if (el.dataset.armed) return true;
    el.dataset.armed = '1';
    el.textContent = 'Tocca di nuovo per cancellare tutto';
    setTimeout(() => { if (el.isConnected) { delete el.dataset.armed; el.textContent = 'Cancella tutto e ricomincia'; } }, 4000);
    return false;
  }

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.bind && ui.obDraft) {
      const path = el.dataset.bind.split('.');
      let o = ui.obDraft; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
      o[path[path.length - 1]] = el.dataset.num ? Number(el.value) : el.value;
      return;
    }
    if (el.dataset.set) {
      const path = el.dataset.set.split('.');
      let o = S; for (let i = 0; i < path.length - 1; i++) o = o[path[i]];
      let v = el.value;
      if (el.dataset.num) v = Math.max(0, Number(v) || 0);
      if (el.dataset.date) { const t = new Date(v).getTime(); if (!t) return; v = t; }
      o[path[path.length - 1]] = v;
      if (['cigsPerDay', 'packSize'].includes(path[0]) && !v) o[path[0]] = 1;
      save();
      return;
    }
    if (el.dataset.plan) { S.plans[el.dataset.plan] = el.value; save(); return; }
    if (el.dataset.cplan != null) { S.customPlans[Number(el.dataset.cplan)].plan = el.value; save(); return; }
    if (el.dataset.cplanLabel != null) { S.customPlans[Number(el.dataset.cplanLabel)].label = el.value; save(); return; }
    if (el.dataset.rem) { S.reminders[el.dataset.rem].time = el.value; save(); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.actChange === 'import' && el.files && el.files[0]) importData(el.files[0]);
    if (el.dataset.set === 'quitDate') render(true);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'newReason') { e.preventDefault(); document.querySelector('[data-act="reason-add"]').click(); }
    if (e.key === 'Enter' && e.target.dataset.bind === 'customReason') { e.preventDefault(); document.querySelector('[data-act="ob-add-reason"]').click(); }
  });

  /* ---------- Dati ---------- */
  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'respiro-dati-' + dayKey(now()) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (typeof data !== 'object' || !('quitDate' in data)) throw new Error('formato');
        S = Object.assign({}, DEFAULTS, data); save(); ui.screen = 'oggi'; render(); toast('Dati importati');
      } catch (err) { toast('Questo file non sembra un backup di Respiro'); }
    };
    r.readAsText(file);
  }

  /* ---------- Notifiche e promemoria ---------- */
  function askNotifications() {
    if (!('Notification' in window)) { toast('Aggiungi Respiro alla schermata Home per le notifiche'); return; }
    Notification.requestPermission().then((p) => { render(true); toast(p === 'granted' ? 'Notifiche attive' : 'Notifiche non attivate'); });
  }
  function reminderText(id) {
    const base = dailyMessage();
    return ({ m: 'Buongiorno. ', p: 'Pausa dopo pranzo? ', s: 'Serata: ' })[id] + base;
  }
  function checkReminders() {
    if (!S.onboarded) return;
    const d = new Date();
    const today = dayKey(now());
    ['m', 'p', 's'].forEach((id) => {
      const r = S.reminders[id];
      if (!r.on) return;
      const [hh, mm] = r.time.split(':').map(Number);
      const due = new Date(d); due.setHours(hh, mm, 0, 0);
      const key = today + id;
      if (now() >= due.getTime() && now() - due.getTime() < 3 * 3600000 && !S.remindersShown[key]) {
        S.remindersShown[key] = 1;
        const text = reminderText(id);
        S.chat.push({ from: 'c', text, t: now() });
        Object.keys(S.remindersShown).forEach((k) => { if (k.slice(0, 10) < dayKey(now() - 7 * DAY)) delete S.remindersShown[k]; });
        save();
        notify('Respiro', text);
      }
    });
  }
  function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'respiro-reminder', data: { url: './' } })).catch(() => {});
    } else { try { new Notification(title, { body }); } catch (e) { /* ignorato */ } }
  }

  /* ---------- Aggiornamento dal vivo ---------- */
  setInterval(() => {
    if (!S.onboarded) return;
    const set = (k, v) => { const el = document.querySelector('[data-live="' + k + '"]'); if (el && el.textContent !== v) el.textContent = v; };
    if (ui.screen === 'oggi') { set('ticker', tickerText()); set('cigs', String(cigsAvoided())); set('money', euroShort(moneySaved())); }
    if (ui.screen === 'sos' && ui.sos) {
      set('sosleft', 'resisti ancora ' + sosLeft());
      if (ui.sos.mode === 'main') { const [p, c] = sosPhase(); set('phase', p); set('count', c); }
      if (ui.sos.mode === 'move') { const mv = MOVES[ui.sos.moveIdx]; set('movecount', String(Math.max(0, mv.s - Math.floor((now() - ui.sos.moveStart) / 1000)))); }
    }
  }, 500);
  setInterval(checkReminders, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkReminders(); if (['oggi', 'coach'].includes(ui.screen)) render(true); } });

  /* ---------- Service worker ---------- */
  function checkUpdate(manual) {
    if (!('serviceWorker' in navigator)) { if (manual) location.reload(); return; }
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) { if (manual) location.reload(); return; }
      reg.update().finally(() => { if (manual) location.reload(); });
    });
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  /* ---------- Avvio ---------- */
  const hash = location.hash.replace('#', '');
  if (S.onboarded && hash && ['sos', 'coach', 'diario', 'percorso', 'kit'].includes(hash)) { if (hash === 'sos') startSos(); ui.screen = hash; }
  checkReminders();
  render();
})();
