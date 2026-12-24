/* Coach Palestra – traguardi (stile app per smettere di fumare).
   Si calcolano sempre da capo su tutti i dati (storico, pesate, misure, export, analisi): ogni traguardo
   dice la DATA in cui è stato raggiunto la prima volta, oppure quanto manca.
   Una volta salvato in dati.traguardi un traguardo non si perde più (lo fa app.js).
   Regole di sicurezza (da traguardi_bozza.md): niente massimali (serie da 5+ ripetizioni), niente premi con il dolore,
   massimo 1 allenamento valido al giorno e mai più di 3 a settimana richiesti, niente diete estreme
   (misure «in attesa» se il peso scende più dell'1% a settimana o BMI sotto 20), i traguardi del tempo chiedono di essere attivi.
   Valgono con la scheda a 3 e a 4 giorni (24/12): «un Lower» = L, L1 o L2. Le settimane con la palestra chiusa non rompono le serie.
   La categoria «Gradi raggiunti» arriverà con le statistiche. Usa funzioni di app.js (spec, partiDi, misureUnite…) solo al momento del calcolo. */
'use strict';

const TRAGUARDI = (() => {
  const DAY = 86400000, SETT = 7 * DAY;
  const PUNTI = { comune: 10, noncomune: 25, raro: 60, epico: 150, leggendario: 400 };   // per il livello, quando ci sarà
  const RARITA = { comune: 'Comune', noncomune: 'Non comune', raro: 'Raro', epico: 'Epico', leggendario: 'Leggendario' };
  const CATEGORIE = [
    ['costanza', 'Costanza e settimane di fila', '🔥'], ['tempo', 'Tempo dalla ripartenza', '⏱️'], ['totali', 'Allenamenti totali', '💪'],
    ['forza', 'Forza', '🏋️'], ['elastico', 'Dall\'elastico al corpo libero', '🧗'], ['volume', 'Volume', '🧱'],
    ['record', 'Record personali', '🏆'], ['misure', 'Misure e corpo', '📏'], ['abitudini', 'Abitudini', '✅'], ['segreti', 'Segreti', '❓']
  ];
  const L = [];
  const T = (cat, id, icona, nome, desc, rarita, f, nascosto) => L.push({ cat, id, icona, nome, desc, rarita, f, nascosto: !!nascosto });

  /* ---------- risultati ---------- */
  const fmt = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
  const R = (data, cur, max, unita = '') => ({ data: data || null, pct: max ? Math.max(0, Math.min(1, cur / max)) : (data ? 1 : 0), txt: max ? `${fmt(Math.min(cur, max))}/${fmt(max)}${unita}` : '' });
  const Rgiu = (data, ini, cur, obi, unita = '') => ({ data: data || null, pct: ini == null || cur == null ? 0 : ini <= obi ? 1 : Math.max(0, Math.min(1, (ini - cur) / (ini - obi))), txt: cur == null ? '' : `${fmt(cur)}${unita} → ${fmt(obi)}${unita}` });
  const conta = (lista, n, unita) => R(lista.length >= n ? lista[n - 1] : null, lista.length, n, unita);   // lista di date in ordine

  /* ---------- dati preparati una volta ---------- */
  function contesto(d0) {
    // tutto parte dal giorno zero: quello che è successo prima non conta (deciso da Umberto il 21/12)
    const zero = msGiornoZero();
    const d = Object.assign({}, d0, {
      storico: d0.storico.filter(r => r.inizio >= zero), pesate: d0.pesate.filter(p => p.t >= zero),
      misure: (d0.misure || []).filter(m => m.t >= zero), esportazioni: (d0.esportazioni || []).filter(t => t >= zero),
      analisi: (d0.analisi || []).filter(a => (a.ricevuta || Date.parse(a.data) || 0) >= zero)
    });
    const ora = Date.now();
    const tutti = d.storico.slice().sort((a, b) => a.inizio - b.inizio);
    const av = [], visti = new Set();                    // allenamenti validi: 6+ serie, uno al giorno
    for (const r of tutti) {
      const n = Object.values(r.esercizi).reduce((a, e) => a + e.serie.length, 0);
      const g = giornoMs(r.inizio);
      if (n < 6 || visti.has(g)) continue;
      visti.add(g); av.push(r);
    }
    const pesate = d.pesate.slice().sort((a, b) => a.t - b.t);
    const pc = t => { let v = null; for (const p of pesate) if (p.t <= t + DAY) v = p.kg; return v ?? (pesate[0] ? pesate[0].kg : d.profilo.peso) ?? null; };
    const voci = av.map(vociDi);
    const vol = voci.map(vs => vs.reduce((a, v) => a + (v.tipo === 'kg' ? v.serie.reduce((b, x) => b + (x.kg || 0) * (x.rip || 0) * v.molt, 0) : 0), 0));
    // settimane da quella del primo allenamento a questa
    const sett = [];
    if (av.length) for (let s0 = inizioSett(av[0].inizio); s0 <= inizioSett(ora); s0 = inizioSett(s0 + SETT + 3 * 3600000)) sett.push({ s0, chiusa: GRADO.settChiusa(d0, s0), av: av.filter(r => r.inizio >= s0 && r.inizio < inizioSett(s0 + SETT + 3 * 3600000)) });
    const L_ELASTICO = (d.impostazioni.elastici || IMP_DEFAULT.elastici).length - 1;
    return { d, ora, av, voci, vol, sett, pc, pesate, zero: msGiornoZero(), L: L_ELASTICO, mu: misureUnite(d.misure || []), alt: d.profilo.altezza };
  }
  /* Le «voci» di un allenamento: esercizi e parti dei superset, con le loro serie */
  function vociDi(r) {
    const out = [];
    for (const [id, e] of Object.entries(r.esercizi)) {
      if (!e.serie.length) continue;
      const s = spec(id) || { tipo: e.tipo };
      const dolore = !!e.dolore || (e.dolori || []).some(x => x.intensita >= 4);
      if (s.tipo === 'superset' && s.parti) partiDi(s).forEach((p, i) => out.push({ id: p.legacy ? null : s.parti[i].id, tipo: 'kg', molt: p.molt || 1, ripMin: p.ripMin, ripMax: p.ripMax, nSerie: s.serie, dolore,
        serie: e.serie.filter(g => g.parti && g.parti[i]).map(g => ({ kg: g.parti[i].kg, rip: g.parti[i].rip, sens: g.sens })) }));
      else out.push({ id, tipo: s.tipo, molt: s.molt || 1, ripMin: s.ripMin || 1, ripMax: s.ripMax || 1, nSerie: (spec(id, r.giorno) || s).serie || 1, dolore, serie: e.serie, e });
    }
    return out;
  }
  /* Settimane consecutive con almeno n allenamenti: la data in cui la serie arriva a «quante» */
  function fila(c, n, quante) {
    let run = 0, data = null, best = 0;
    c.sett.forEach((w, i) => {
      const ultima = i === c.sett.length - 1;
      if (w.av.length >= n) { run++; if (run >= quante && !data) data = w.av[n - 1].inizio; }
      else if (!ultima && !w.chiusa) run = 0;                     // la settimana in corso e quelle di chiusura non rompono la serie
      best = Math.max(best, run);
    });
    return R(data, run, quante, ' sett.');
  }
  const settCon = (c, n) => c.sett.filter(w => w.av.length >= n).map(w => w.av[n - 1].inizio);
  /* prima serie buona (senza dolore quel giorno) che soddisfa la prova */
  function primaSB(c, ids, prova, valore) {
    let data = null, best = 0;
    c.av.forEach((r, i) => c.voci[i].forEach(v => {
      if (!ids.includes(v.id)) return;
      for (const x of v.serie) {
        if (!v.dolore && valore) best = Math.max(best, valore(x, r, v));
        if (!data && !v.dolore && prova(x, r, v)) data = r.inizio;
      }
    }));
    return { data, best };
  }
  const round = (kg, passo) => Math.round(kg / passo) * passo;

  /* ======================= 1. COSTANZA ======================= */
  T('costanza', 'sett_doppietta', '🌱', 'Doppietta', 'Prima settimana con 2 allenamenti', 'comune', c => conta(settCon(c, 2), 1));
  T('costanza', 'sett_tripletta', '☘️', 'Tripletta', 'Prima settimana con 3 allenamenti', 'comune', c => conta(settCon(c, 3), 1));
  // un giro della scheda = Upper 1, Upper 2 e un Lower (L, L1 o L2): vale sia con 3 sia con 4 giorni
  const GIRO = ['U1', 'L', 'U2'], tipoG = g => /^L\d?$/.test(g) ? 'L' : g === 'U1' || g === 'U2' ? g : null;
  T('costanza', 'sett_poker', '🍀', 'Settimana completa', 'Upper 1, Lower e Upper 2 nella stessa settimana', 'noncomune', c => {
    for (const w of c.sett) { const fatti = new Set(); for (const r of w.av) { fatti.add(tipoG(r.giorno)); if (GIRO.every(g => fatti.has(g))) return R(r.inizio, 3, 3); } }
    const ult = c.sett[c.sett.length - 1]; return R(null, ult ? new Set(ult.av.map(r => tipoG(r.giorno)).filter(Boolean)).size : 0, 3);
  });
  [[2, '🔥', 'Si scalda', 'comune'], [3, '🔥', 'Fiammella', 'comune'], [4, '🔥', 'Un mese senza mollare', 'noncomune'], [6, '🔥', 'Brace', 'noncomune'], [8, '🔥🔥', 'Due mesi di ferro', 'raro'],
    [12, '🔥🔥', 'Trimestre d\'acciaio', 'raro'], [16, '🔥🔥', 'Fuoco vivo', 'raro'], [26, '🔥🔥🔥', 'Mezzo anno', 'epico'], [39, '🔥🔥🔥', 'Inarrestabile', 'epico'], [52, '🌋', 'Un anno senza mollare', 'leggendario']]
    .forEach(([n, ic, nome, r]) => T('costanza', 'fila_' + n, ic, nome, `${n} settimane di fila con almeno 2 allenamenti`, r, c => fila(c, 2, n)));
  [[5, '🥉', 'I', 'noncomune'], [15, '🥈', 'II', 'raro'], [40, '🥇', 'III', 'epico']].forEach(([n, ic, liv, r]) =>
    T('costanza', 'piene_' + n, ic, 'Settimane piene ' + liv, `${n} settimane da 3+ allenamenti (anche non di fila)`, r, c => conta(settCon(c, 3), n, ' sett.')));
  [[4, '🎵', 'Ritmo trovato', 'noncomune'], [8, '🎶', 'A tempo', 'raro'], [12, '🥁', 'Metronomo', 'epico']].forEach(([n, ic, nome, r]) =>
    T('costanza', 'ritmo_' + n, ic, nome, `${n} settimane di fila da 3+ allenamenti`, r, c => fila(c, 3, n)));
  function mesi(c) { const m = new Map(); for (const r of c.av) { const d = new Date(r.inizio), k = d.getFullYear() * 12 + d.getMonth(); if (!m.has(k)) m.set(k, []); m.get(k).push(r.inizio); } return m; }
  T('costanza', 'mese_pieno', '📅', 'Mese pieno', 'Un mese con almeno 12 allenamenti', 'noncomune', c => {
    const m = mesi(c); let data = null, best = 0; for (const v of m.values()) { best = Math.max(best, v.length); if (v.length >= 12 && (!data || v[11] < data)) data = v[11]; }
    const ora = new Date(), cur = (m.get(ora.getFullYear() * 12 + ora.getMonth()) || []).length; return R(data, data ? 12 : cur, 12);
  });
  T('costanza', 'tre_mesi_pieni', '🗓️', 'Stagione piena', '3 mesi di fila con almeno 12 allenamenti ciascuno', 'epico', c => {
    const m = mesi(c); let run = 0, data = null; const ks = [...m.keys()].sort((a, b) => a - b);
    for (let k = ks[0]; ks.length && k <= ks[ks.length - 1]; k++) { const v = m.get(k) || []; if (v.length >= 12) { run++; if (run >= 3 && !data) data = v[11]; } else run = 0; }
    return R(data, run, 3, ' mesi');
  });
  // le settimane di chiusura non si aspettano allenamenti (ma ne servono sempre almeno 15 fatti)
  const costanza = (c, t) => {
    const chiuse = c.sett.filter(w => w.chiusa && w.av.length < 3 && w.s0 > t - 56 * DAY && w.s0 <= t).length;
    return c.av.filter(r => r.inizio > t - 56 * DAY && r.inizio <= t).length / Math.max(15, 24 - 3 * chiuse);
  };
  [[75, '📈', 'Affidabile', 'Costanza al 75% sulle ultime 8 settimane (18 allenamenti su 24)', 'noncomune'], [85, '📈', 'Costanza da A', 'Costanza all\'85% sulle ultime 8 settimane', 'raro'], [95, '📈', 'Costanza da S', 'Costanza al 95% sulle ultime 8 settimane', 'epico']]
    .forEach(([p, ic, nome, desc, r]) => T('costanza', 'costanza_' + p, ic, nome, desc, r, c => {
      const r0 = c.av.find(x => costanza(c, x.inizio) >= p / 100);
      return R(r0 && r0.inizio, Math.round(costanza(c, c.ora) * 100), p, '%');
    }));
  T('costanza', 'ritorno', '🔙', 'Il ritorno', 'Sei tornato dopo una pausa di 2 settimane: è questo che conta', 'comune', c => {
    const r = c.av.find((x, i) => i > 0 && x.inizio - c.av[i - 1].inizio >= 14 * DAY); return R(r && r.inizio, 0, 0);
  });
  T('costanza', 'rimbalzo', '🏀', 'Rimbalzo', 'Settimana storta (0–1 allenamenti), poi settimana piena (3+)', 'comune', c => {
    for (let i = 1; i < c.sett.length; i++) if (c.sett[i - 1].av.length <= 1 && c.sett[i].av.length >= 3 && i - 1 > 0) return R(c.sett[i].av[2].inizio, 1, 1);
    return R(null, 0, 0);
  });
  function giri(c) {
    const out = []; let finestra = [];
    for (const r of c.av) {
      if (!tipoG(r.giorno)) continue;
      finestra = finestra.filter(x => r.inizio - x.inizio <= 10 * DAY); finestra.push(r);
      if (GIRO.every(g => finestra.some(x => tipoG(x.giorno) === g))) { out.push(r.inizio); finestra = []; }
    }
    return out;
  }
  T('costanza', 'giro_completo', '🔄', 'Giro completo', 'Upper 1, Lower e Upper 2 in 10 giorni', 'comune', c => conta(giri(c), 1));
  T('costanza', 'giri_10', '🔄', 'Dieci giri', '10 giri completi della scheda', 'raro', c => conta(giri(c), 10, ' giri'));
  T('costanza', 'gambe_non_saltate', '🦵', 'Le gambe non si saltano', '16 allenamenti di fila senza mai tre Upper uno dopo l\'altro', 'noncomune', c => {
    let run = 0, upper = 0, data = null;
    for (const r of c.av) {
      const up = /^U/.test(r.giorno), low = /^L/.test(r.giorno);
      upper = up ? upper + 1 : 0;
      if (!up && !low) run = 0; else if (upper >= 3) run = 2; else run++;   // tre Upper: si riparte dagli ultimi due
      if (upper >= 3) upper = 2;
      if (run >= 16 && !data) data = r.inizio;
    }
    return R(data, run, 16);
  });

  /* ======================= 2. TEMPO DALLA RIPARTENZA ======================= */
  // la ripartenza è il «giorno zero» (impostazioni); il traguardo arriva quando sei attivo (un allenamento negli ultimi 14 giorni)
  const dopoZero = c => c.av.filter(r => r.inizio >= c.zero);
  T('tempo', 't_ripartito', '🚀', 'Ripartito', 'Primo allenamento dal giorno zero', 'comune', c => { const a = dopoZero(c); return R(a[0] && a[0].inizio, a.length ? 1 : 0, 1); });
  function maturato(c, giorni) {
    const a = dopoZero(c); if (!a.length) return R(null, 0, giorni, ' giorni');
    const obi = c.zero + giorni * DAY;
    let data = null;
    if (obi <= c.ora && a.some(r => r.inizio <= obi && r.inizio > obi - 14 * DAY)) data = obi;
    else { const r = a.find(x => x.inizio >= obi); if (r) data = r.inizio; }
    const fatti = Math.floor((c.ora - c.zero) / DAY);
    return Object.assign(R(data, fatti, giorni, ' giorni'), !data && fatti >= giorni ? { attesa: 'Si sblocca al prossimo allenamento' } : {});
  }
  [[3, '⏱️', '3 giorni', 'comune'], [7, '⏱️', 'Una settimana', 'comune'], [14, '🎓', 'Fine rodaggio', 'comune'], [30, '🗓️', 'Un mese', 'comune'],
    [66, '🧠', 'Abitudine', 'noncomune'], [91, '🌿', 'Tre mesi', 'noncomune'], [100, '💯', 'Centenario', 'raro'], [182, '🌳', 'Sei mesi', 'raro'],
    [365, '🎂', 'Compleanno in palestra', 'epico'], [500, '🏛️', '500 giorni', 'epico'], [730, '👑', 'Veterano', 'leggendario']]
    .forEach(([g, ic, nome, r]) => T('tempo', { 3: 't_3giorni', 7: 't_1sett', 14: 't_2sett', 30: 't_1mese', 66: 't_66giorni', 91: 't_3mesi', 100: 't_100giorni', 182: 't_6mesi', 365: 't_1anno', 500: 't_500giorni', 730: 't_2anni' }[g], ic, nome,
      g === 66 ? '66 giorni dalla ripartenza: secondo uno studio (Lally, 2010) è il tempo tipico perché un\'abitudine diventi automatica' : g === 14 ? 'Finite le prime 2 settimane «con 2–3 in canna»' : `${g} giorni dalla ripartenza, continuando ad allenarti`, r, c => maturato(c, g)));
  const oreCum = c => { let s = 0; return c.av.map(r => { s += Math.min(150 * 60000, Math.max(0, r.fine - r.inizio)) / 3600000; return [r.inizio, s]; }); };
  const daCum = (cum, soglia, unita) => { const x = cum.find(([, v]) => v >= soglia); return R(x && x[0], cum.length ? cum[cum.length - 1][1] : 0, soglia, unita); };
  [[10, '⌛', '10 ore', 'comune'], [24, '⌛', 'Un giorno intero', 'noncomune'], [50, '⌛', '50 ore', 'raro'], [100, '⏳', 'Cento ore', 'epico'], [250, '🏠', 'Residente', 'leggendario']]
    .forEach(([h, ic, nome, r]) => T('tempo', 'ore_' + h, ic, nome, `${h} ore passate ad allenarti`, r, c => daCum(oreCum(c), h, ' h')));

  /* ======================= 3. ALLENAMENTI TOTALI ======================= */
  [[3, '💪', 'Tre volte', 'comune'], [5, '💪', 'Cinque', 'comune'], [10, '💪', 'Doppia cifra', 'comune'], [15, '💪', 'Quindici', 'comune'], [20, '💪', 'Venti', 'noncomune'],
    [25, '🏅', 'Venticinque', 'noncomune'], [30, '🏅', 'Trenta', 'noncomune'], [40, '🏅', 'Quaranta', 'noncomune'], [50, '🎖️', 'Mezzo centinaio', 'raro'], [75, '🎖️', 'Settantacinque', 'raro'],
    [100, '🏆', 'Cento', 'raro'], [150, '🏆', 'Centocinquanta', 'epico'], [200, '🏆', 'Duecento', 'epico'], [250, '🏆', 'Duecentocinquanta', 'epico'], [300, '💎', 'Trecento', 'leggendario'], [400, '💎', 'Quattrocento', 'leggendario']]
    .forEach(([n, ic, nome, r]) => T('totali', 'all_' + n, ic, nome, `${n} allenamenti`, r, c => conta(c.av.map(x => x.inizio), n)));
  [[10, 'raro'], [25, 'epico']].forEach(([n, r]) => T('totali', 'giorni_' + n, '🧩', 'Ognuno ' + n + ' volte', `Upper 1, Lower e Upper 2 fatti ${n} volte ciascuno`, r, c => {
    const k = { U1: 0, L: 0, U2: 0 }; let data = null;
    for (const x of c.av) if (tipoG(x.giorno)) { k[tipoG(x.giorno)]++; if (!data && Object.values(k).every(v => v >= n)) data = x.inizio; }
    return R(data, Math.min(...Object.values(k)), n);
  }));

  /* ======================= 4. FORZA ======================= */
  // multipli del peso corporeo per serie da 5: circa 0,87 × la soglia del massimale (squat da A = 1,1 × peso; da S ≈ 1,3 ×)
  function forzaPC(cat, id, ic, nome, desc, r, es, molt, rip) {
    T(cat, id, ic, nome, desc, r, c => {
      const salto = +(c.d.impostazioni.saltoBilanciere) || 5;
      const soglia = t => round(molt * (c.pc(t) || 70), salto);
      const x = primaSB(c, [es], (s, rr) => s.kg >= soglia(rr.inizio) && s.rip >= rip, (s) => s.rip >= rip ? s.kg : 0);
      return R(x.data, x.best, soglia(c.ora), ' kg');
    });
  }
  function forzaKg(cat, id, ic, nome, desc, r, ids, kg, rip) {
    T(cat, id, ic, nome, desc, r, c => { const x = primaSB(c, ids, s => s.kg >= kg - 0.01 && s.rip >= rip, s => s.rip >= rip ? s.kg : 0); return R(x.data, x.best, kg, ' kg'); });
  }
  forzaKg('forza', 'squat_60', '🥉', 'Squat 60', '5 squat con 60 kg', 'comune', ['squat'], 60, 5);
  forzaPC('forza', 'squat_pc', '🥈', 'Il tuo peso sulle spalle', '5 squat con il tuo peso corporeo', 'noncomune', 'squat', 1.0, 5);
  forzaPC('forza', 'squat_1_1', '🥇', 'Squat da A', '5 squat con 1,1 volte il tuo peso', 'raro', 'squat', 1.1, 5);
  forzaPC('forza', 'squat_1_3', '💎', 'Squat da S', '5 squat con 1,3 volte il tuo peso', 'leggendario', 'squat', 1.3, 5);
  forzaPC('forza', 'trap_pc', '🥉', 'Su da terra', '5 trap bar con il tuo peso corporeo', 'comune', 'trapbar', 1.0, 5);
  forzaPC('forza', 'trap_1_1', '🥈', 'Trap bar 1,1', '5 trap bar con 1,1 volte il tuo peso', 'noncomune', 'trapbar', 1.1, 5);
  forzaPC('forza', 'trap_1_3', '🥇', 'Trap bar da A', '5 trap bar con 1,3 volte il tuo peso', 'raro', 'trapbar', 1.3, 5);
  forzaPC('forza', 'trap_1_5', '💎', 'Trap bar da S', '5 trap bar con 1,5 volte il tuo peso', 'leggendario', 'trapbar', 1.5, 5);
  forzaPC('forza', 'rumeni_0_65', '🥉', 'Femorali svegli', '8 stacchi rumeni con 0,65 volte il tuo peso', 'comune', 'rumeni', 0.65, 8);
  forzaPC('forza', 'rumeni_0_85', '🥈', 'Rumeni pesanti', '8 stacchi rumeni con 0,85 volte il tuo peso', 'raro', 'rumeni', 0.85, 8);
  forzaPC('forza', 'rumeni_1_1', '🥇', 'Catena posteriore', '8 stacchi rumeni con 1,1 volte il tuo peso', 'epico', 'rumeni', 1.1, 8);
  // manubri: kg per manubrio, 8 ripetizioni. Solo pesi che in palestra ci sono (1–10, poi 12,5 · 15 · 17,5 …);
  // il quarto valore è il numero nell'id quando il peso è cambiato (gli id salvati non si toccano)
  [['panca', 'pancamanubri', 'Panca', [[15, '🥉', 'comune', 14], [17.5, '🥈', 'noncomune', 18], [20, '🥇', 'raro'], [25, '💎', 'leggendario', 24]], 8, '8 ripetizioni di panca piana con i manubri da'],
    ['panca30', 'panca30', 'Petto alto', [[12.5, '🥉', 'comune', 12], [15, '🥈', 'noncomune', 16], [20, '🥇', 'epico']], 8, '8 ripetizioni di panca 30° con i manubri da'],
    ['spalle', 'shoulderpress', 'Spalle', [[10, '🥉', 'comune'], [12.5, '🥈', 'noncomune', 14], [17.5, '🥇', 'epico', 18]], 8, '8 shoulder press con i manubri da'],
    ['rematore', 'rematoremanubrio', 'Rematore', [[17.5, '🥉', 'comune', 18], [22.5, '🥈', 'noncomune', 24], [30, '🥇', 'epico']], 8, '8 rematori per braccio con il manubrio da'],
    ['alzate', 'alzate', 'Spalle larghe', [[5, '🥉', 'comune'], [7, '🥈', 'noncomune'], [9, '🥇', 'epico']], 12, '12 alzate laterali pulite con i manubri da'],
    ['affondi', 'affondi', 'Affondi', [[10, '🥉', 'comune'], [12.5, '🥈', 'noncomune', 14], [17.5, '🥇', 'raro', 18]], 8, '8 affondi per gamba con i manubri da']
  ].forEach(([pre, es, nome, livelli, rip, desc]) => livelli.forEach(([kg, ic, r, vecchio]) => forzaKg('forza', pre + '_' + (vecchio || kg), ic, nome + ' ' + fmt(kg), `${desc} ${fmt(kg)} kg`, r, [es], kg, rip)));
  T('forza', 'fondamentali', '🔱', 'Tris dei fondamentali', 'Squat col tuo peso, rumeni a 0,85 e panca con i 17,5', 'raro', (c, res) => {
    const ds = ['squat_pc', 'rumeni_0_85', 'panca_18'].map(id => res[id] && res[id].data);
    return R(ds.every(Boolean) ? Math.max(...ds) : null, ds.filter(Boolean).length, 3);
  });
  // sbarra EZ: peso totale (sbarra 9 kg + dischi), pesi montabili
  [[14, '🥉', 'comune'], [19, '🥈', 'noncomune'], [24, '🥇', 'raro'], [27.5, '💎', 'epico']].forEach(([kg, ic, r]) =>
    forzaKg('forza', 'curlez_' + String(kg).replace('.', '_'), ic, 'Curl ' + fmt(kg), `10 curl con la sbarra EZ a ${fmt(kg)} kg, senza dondolare`, r, ['curlez'], kg, 10));
  [[19, '🥉', 'noncomune'], [24, '🥈', 'raro'], [27.5, '🥇', 'epico']].forEach(([kg, ic, r]) =>
    forzaKg('forza', 'french_' + String(kg).replace('.', '_'), ic, 'French ' + fmt(kg), `10 French press con la sbarra EZ a ${fmt(kg)} kg`, r, ['frenchez'], kg, 10));
  // cavi e macchine: rispetto al primo peso (i pacchi pesi cambiano da palestra a palestra)
  const CAVI = ['pushdown', 'estensionecavo', 'curlcavo', 'crocicavo', 'alzatecavo', 'facepull', 'legext', 'legcurl', 'polpacci'];
  function primoPeso(c, id) { for (let i = 0; i < c.av.length; i++) for (const v of c.voci[i]) if (v.id === id && v.serie.length) return Math.max(...v.serie.map(x => x.kg || 0)); return null; }
  function sopraPrimo(c, ids, f) {
    let data = null, best = 0;
    for (const id of ids) {
      const p0 = primoPeso(c, id); if (!p0) continue;
      const x = primaSB(c, [id], (s, r, v) => s.kg >= f * p0 && s.rip >= v.ripMin, (s, r, v) => s.rip >= v.ripMin ? s.kg / p0 : 0);
      if (x.data && (!data || x.data < data)) data = x.data;
      best = Math.max(best, x.best);
    }
    return R(data, Math.round(best * 100), Math.round(f * 100), '%');
  }
  T('forza', 'cavo_piu25', '📶', 'Primo +25%', 'Un esercizio ai cavi o alle macchine con +25% rispetto all\'inizio', 'comune', c => sopraPrimo(c, CAVI, 1.25));
  T('forza', 'cavo_doppio', '✖️', 'Il doppio', 'Un esercizio ai cavi o alle macchine con il doppio del peso iniziale', 'epico', c => sopraPrimo(c, CAVI, 2));
  [['pushdown', 'pushdown', '🔱', 'Push down +50%', 'noncomune'], ['estensione', 'estensionecavo', '🔱', 'Sopra la testa +50%', 'noncomune'], ['curlcavo', 'curlcavo', '💪', 'Curl al cavo +50%', 'noncomune'],
    ['croci', 'crocicavo', '🦋', 'Croci +50%', 'noncomune'], ['alzatecavo', 'alzatecavo', '🪽', 'Alzate al cavo +50%', 'raro'], ['facepull', 'facepull', '🎯', 'Face pull +50%', 'noncomune'],
    ['legext', 'legext', '🦿', 'Leg extension +50%', 'noncomune'], ['legcurl', 'legcurl', '🦵', 'Leg curl +50%', 'noncomune'], ['polpacci', 'polpacci', '🐄', 'Polpacci +50%', 'noncomune']]
    .forEach(([pre, id, ic, nome, r]) => T('forza', pre + '_150', ic, nome, `${spec(id) ? spec(id).nome : nome}: una volta e mezzo il primo peso, con almeno le ripetizioni minime`, r, c => sopraPrimo(c, [id], 1.5)));

  /* ======================= 5. DALL'ELASTICO AL CORPO LIBERO ======================= */
  const libera = (c, es, rip) => primaSB(c, [es], s => s.banda === c.L && s.rip >= rip, s => s.banda === c.L ? s.rip : 0);
  T('elastico', 'elastico_giu', '🎗️', 'Elastico più sottile', 'Prima volta con un elastico più sottile di quello iniziale', 'comune', c => {
    let data = null;
    for (const es of ['trazioni', 'chinup', 'dips']) {
      let b0 = null;
      c.av.forEach((r, i) => c.voci[i].forEach(v => { if (v.id !== es) return; if (b0 == null) { b0 = Math.min(...v.serie.map(x => x.banda ?? 0)); return; } if (v.serie.some(x => (x.banda ?? 0) > b0 && x.rip >= v.ripMin) && (!data || r.inizio < data)) data = r.inizio; }));
    }
    return R(data, 0, 0);
  });
  [['trazioni', 'Trazioni', '🧗'], ['chinup', 'Chin-up', '🙌'], ['dips', 'Dips', '🤸']].forEach(([es, nome, ic]) =>
    T('elastico', es + '_sottile', ic, nome + ': ultimo elastico', `Serie completa di ${nome.toLowerCase()} con l'elastico più sottile`, es === 'dips' ? 'comune' : 'noncomune',
      c => { const x = primaSB(c, [es], (s, r, v) => s.banda === c.L - 1 && s.rip >= v.ripMin, () => 0); return R(x.data, 0, 0); }));
  const LIB = {
    trazioni: [[1, '🧗', 'La prima trazione', 'noncomune'], [3, '🧗', 'Tre trazioni', 'noncomune'], [5, '🧗', 'Cinque trazioni', 'raro'], [8, '🧗', 'Otto trazioni', 'raro'], [10, '🦅', 'Trazioni da A', 'epico'], [12, '🦅', 'Dodici trazioni', 'epico'], [15, '🦅', 'Trazioni da S', 'leggendario']],
    chinup: [[1, '🙌', 'Il primo chin-up', 'noncomune'], [5, '🙌', 'Cinque chin-up', 'raro'], [8, '🙌', 'Otto chin-up', 'raro'], [12, '🙌', 'Dodici chin-up', 'epico']],
    dips: [[1, '🤸', 'Il primo dip', 'noncomune'], [5, '🤸', 'Cinque dips', 'noncomune'], [10, '🤸', 'Dieci dips', 'raro'], [15, '🤸', 'Quindici dips', 'epico'], [20, '🤸', 'Dips da S', 'leggendario']]
  };
  for (const [es, liv] of Object.entries(LIB)) for (const [n, ic, nome, r] of liv)
    T('elastico', es + '_' + n, ic, nome, `${n} ${es === 'dips' ? 'dips' : es === 'chinup' ? 'chin-up' : 'trazioni'} di fila senza elastico`, r, c => { const x = libera(c, es, n); return R(x.data, x.best, n, ' rip'); });
  T('elastico', 'addio_elastici', '✂️', 'Addio elastici', 'Trazioni, chin-up e dips: 5 di fila senza elastico', 'raro', (c, res) => {
    const ds = ['trazioni_5', 'chinup_5', 'dips_5'].map(id => res[id] && res[id].data); return R(ds.every(Boolean) ? Math.max(...ds) : null, ds.filter(Boolean).length, 3);
  });
  T('elastico', 'trazioni_3x5', '🧱', '3×5 libere', 'Tre serie da 5 trazioni senza elastico nello stesso allenamento', 'raro', c => {
    let data = null, best = 0;
    c.av.forEach((r, i) => c.voci[i].forEach(v => { if (v.id !== 'trazioni' || v.dolore) return; const n = v.serie.filter(x => x.banda === c.L && x.rip >= 5).length; best = Math.max(best, n); if (n >= 3 && !data) data = r.inizio; }));
    return R(data, best, 3, ' serie');
  });
  function cumRip(c, ids, prova) { let s = 0; return c.av.map((r, i) => { for (const v of c.voci[i]) if (ids.includes(v.id)) for (const x of v.serie) if (prova(x)) s += x.rip || 0; return [r.inizio, s]; }); }
  T('elastico', 'libere_100', '🪜', '100 trazioni libere', '100 trazioni o chin-up senza elastico in tutto', 'raro', c => daCum(cumRip(c, ['trazioni', 'chinup'], x => x.banda === c.L), 100, ' rip'));
  T('elastico', 'libere_500', '🪜', '500 trazioni libere', '500 trazioni o chin-up senza elastico in tutto', 'epico', c => daCum(cumRip(c, ['trazioni', 'chinup'], x => x.banda === c.L), 500, ' rip'));
  T('elastico', 'trx_500', '⛵', 'Marinaio', '500 ripetizioni al TRX', 'noncomune', c => daCum(cumRip(c, ['trx'], () => true), 500, ' rip'));

  /* ======================= 6. VOLUME ======================= */
  const cumVol = c => { let s = 0; return c.av.map((r, i) => [r.inizio, (s += c.vol[i]) / 1000]); };
  [[1, '🧱', 'La prima tonnellata', '1.000 kg sollevati', 'comune'], [6, '🐘', 'Un elefante', '6 tonnellate: quanto un elefante africano', 'comune'], [18, '🚌', 'Un autobus', '18 tonnellate: un autobus di città', 'comune'],
    [50, '🚂', 'Una locomotiva', '50 tonnellate sollevate', 'noncomune'], [150, '🐋', 'Una balenottera azzurra', '150 tonnellate: l\'animale più grande del mondo', 'raro'],
    [400, '✈️', 'Un jumbo jet', '400 tonnellate: un Boeing 747 al decollo', 'epico'], [1000, '🚀', 'Mille tonnellate', '1.000 tonnellate sollevate', 'leggendario']]
    .forEach(([t, ic, nome, desc, r]) => T('volume', 'kg_' + t + 't', ic, nome, desc, r, c => daCum(cumVol(c), t, ' t')));
  const cumSerie = c => { let s = 0; return c.av.map(r => [r.inizio, s += Object.values(r.esercizi).reduce((a, e) => a + e.serie.length, 0)]); };
  [[100, 'comune'], [500, 'noncomune'], [1000, 'raro'], [2500, 'epico'], [5000, 'leggendario']].forEach(([n, r]) =>
    T('volume', 'serie_' + n, '📊', n.toLocaleString('it-IT') + ' serie', `${n.toLocaleString('it-IT')} serie fatte`, r, c => daCum(cumSerie(c), n)));
  const cumRipTot = c => { let s = 0; return c.av.map((r, i) => [r.inizio, s += c.voci[i].reduce((a, v) => a + v.serie.reduce((b, x) => b + (x.rip || 0), 0), 0)]); };
  [[1000, 'Mille ripetizioni', 'comune'], [10000, 'Diecimila', 'raro'], [25000, 'Venticinquemila', 'epico'], [50000, 'Cinquantamila', 'leggendario']].forEach(([n, nome, r]) =>
    T('volume', 'rip_' + n, '🔁', nome, `${n.toLocaleString('it-IT')} ripetizioni in tutto`, r, c => daCum(cumRipTot(c), n)));

  /* ======================= 7. RECORD PERSONALI ======================= */
  // record di peso: kg più alto di sempre (elastico più sottile) in una serie buona con le ripetizioni minime;
  // record di ripetizioni: più ripetizioni di sempre a un peso uguale o più alto. Massimo uno di tipo per esercizio per allenamento.
  function records(c) {
    if (c._rec) return c._rec;
    const stato = {}, perAv = [], primi = {}, presi = {}, doppie = [], muri = [];
    c.av.forEach((r, i) => {
      let n = 0;
      for (const v of c.voci[i]) {
        if (!v.id || !['kg', 'elastico', 'corpo'].includes(v.tipo)) continue;
        const val = x => v.tipo === 'kg' ? x.kg : v.tipo === 'elastico' ? (x.banda ?? 0) : 0;
        const st = stato[v.id];
        // intervallo conquistato: ogni peso conta una volta sola (con la doppia progressione si resta anche settimane oltre il massimo)
        if (v.serie.length >= v.nSerie && v.serie.every(x => (x.rip || 0) >= v.ripMax)) {
          const m = Math.min(...v.serie.map(val));
          if (presi[v.id] == null || m > presi[v.id] + 0.01) { presi[v.id] = m; doppie.push(r.inizio); }
        }
        const buone = v.dolore ? [] : v.serie.filter(x => (x.rip || 0) >= v.ripMin);
        if (st) {
          const maxOra = buone.length ? Math.max(...buone.map(val)) : -Infinity;
          const peso = v.tipo !== 'corpo' && maxOra > st.best;
          const rip = buone.some(x => !st.serie.some(y => y.kg >= val(x) && y.rip >= x.rip));
          if (peso) {
            // fermo = il record di peso è lo stesso da 4+ volte e 4 settimane (gli scalini non riusciti non contano)
            if (st.volte >= 4 && r.inizio - st.da >= 28 * DAY) muri.push(r.inizio);
          }
          if (peso || rip) { n += (peso ? 1 : 0) + (rip ? 1 : 0); if (!primi[v.id]) primi[v.id] = r.inizio; }
        }
        const s = stato[v.id] = stato[v.id] || { best: -Infinity, serie: [], da: 0, volte: 0 };
        const mx = buone.length ? Math.max(...buone.map(val)) : -Infinity;
        if (mx > s.best) { s.best = mx; s.da = r.inizio; s.volte = 1; } else if (s.best > -Infinity) s.volte++;
        s.serie.push(...v.serie.map(x => ({ kg: val(x), rip: x.rip || 0 })));
      }
      perAv.push([r.inizio, n]);
    });
    return (c._rec = { perAv, primi, doppie, muri });
  }
  const cumRec = c => { let s = 0; return records(c).perAv.map(([t, n]) => [t, s += n]); };
  T('record', 'pr_primo', '🏆', 'Primo record', 'Il tuo primo record personale', 'comune', c => daCum(cumRec(c), 1));
  T('record', 'pr_rip', '➕', 'Una in più', 'Più ripetizioni di sempre allo stesso peso', 'comune', c => daCum(cumRec(c), 1));
  [[10, 'comune'], [25, 'noncomune'], [50, 'raro'], [100, 'epico'], [200, 'leggendario']].forEach(([n, r]) => T('record', 'pr_' + n, '🏆', n + ' record', `${n} record personali (peso o ripetizioni)`, r, c => daCum(cumRec(c), n)));
  T('record', 'pr_giornata', '🌟', 'Giornata di gloria', '3 record nello stesso allenamento', 'comune', c => { const x = records(c).perAv.find(([, n]) => n >= 3); return R(x && x[0], Math.max(0, ...records(c).perAv.map(([, n]) => n)), 3); });
  T('record', 'pr_tris', '🎯', 'Tris di record', 'Almeno un record in 3 allenamenti di fila', 'noncomune', c => { let run = 0, data = null; for (const [t, n] of records(c).perAv) { run = n ? run + 1 : 0; if (run >= 3 && !data) data = t; } return R(data, run, 3); });
  T('record', 'pr_collezionista', '🗂️', 'Collezionista', 'Almeno un record in ogni esercizio con pesi o elastico', 'raro', c => {
    const ids = new Set();
    for (const g of rotazione()) for (const id of SCHEDA.giorni[g].esercizi) { const s = spec(id); if (s.tipo === 'superset') s.parti.forEach(p => ids.add(p.id)); else if (s.tipo === 'kg' || s.tipo === 'elastico') ids.add(id); }   // al TRX niente pesi: se parti da 3×12 non ci sarebbe un record
    const p = records(c).primi, ds = [...ids].map(id => p[id]);
    return R(ds.every(Boolean) ? Math.max(...ds) : null, ds.filter(Boolean).length, ids.size, ' esercizi');
  });
  T('record', 'pr_mese', '📆', 'Mese da record', 'Almeno un record ogni settimana per 4 settimane di fila', 'noncomune', c => {
    const pa = records(c).perAv; let run = 0, data = null;
    for (const w of c.sett) { const n = pa.filter(([t, k]) => k && t >= w.s0 && t < w.s0 + SETT).length; if (n) { run++; if (run >= 4 && !data) data = pa.find(([t, k]) => k && t >= w.s0)[0]; } else if (!w.chiusa && w !== c.sett[c.sett.length - 1]) run = 0; }
    return R(data, run, 4, ' sett.');
  });
  T('record', 'pr_muro', '🧨', 'Muro sfondato', 'Record di peso in un esercizio fermo da almeno 4 volte e 4 settimane', 'raro', c => R(records(c).muri[0], 0, 0));
  T('record', 'doppia_prog', '🪜', 'Intervallo conquistato', 'Tutte le serie di un esercizio al massimo dell\'intervallo', 'comune', c => conta(records(c).doppie, 1));
  T('record', 'doppia_prog_25', '🪜', 'Scalatore', '25 intervalli conquistati: ogni peso conta una volta per esercizio', 'raro', c => conta(records(c).doppie, 25));

  /* ======================= 8. MISURE E CORPO ======================= */
  // in attesa se il peso scende più dell'1% a settimana (media di 4 settimane) o se il BMI è sotto 20
  function attesa(c, t) {
    const p = c.pesate.filter(x => x.t <= t + DAY && x.t >= t - 28 * DAY);
    if (p.length >= 2) { const span = (p[p.length - 1].t - p[0].t) / SETT; if (span >= 2 && (p[0].kg - p[p.length - 1].kg) / p[0].kg / span > 0.01) return 'Stai scendendo troppo in fretta: mangia un po\' di più. Si sblocca quando il calo rallenta.'; }
    const kg = c.pc(t); if (kg && c.alt && kg / Math.pow(c.alt / 100, 2) < 20) return 'Peso sotto il normale (BMI sotto 20): qui non si premia dimagrire ancora.';
    return null;
  }
  function misura(c, prova, cur, conAttesa = true) {
    let data = null, att = null;
    for (const m of c.mu) { if (!prova(m)) continue; const a = conAttesa ? attesa(c, m.t) : null; if (a) { att = a; continue; } data = m.t; break; }
    const out = cur(); if (!data && att) out.attesa = att; out.data = data; if (data) out.pct = 1; return out;
  }
  const prima = (c, k) => { const m = c.mu.find(x => x[k] != null); return m ? m[k] : null; };
  const ultima = (c, k) => { for (let i = c.mu.length - 1; i >= 0; i--) if (c.mu[i][k] != null) return c.mu[i][k]; return null; };
  const grasso = (c, m) => m.vita != null && m.collo != null ? grassoMarina(m.vita, m.collo, c.alt) : null;
  const ultGrasso = c => { for (let i = c.mu.length - 1; i >= 0; i--) { const g = grasso(c, c.mu[i]); if (g != null) return g; } return null; };
  const primoGrasso = c => { for (const m of c.mu) { const g = grasso(c, m); if (g != null) return g; } return null; };
  [[1, '📏', 'Primo centimetro', 'comune'], [3, '📏', 'Tre centimetri', 'noncomune']].forEach(([n, ic, nome, r]) => T('misure', 'vita_meno' + n, ic, nome, `Vita −${n} cm rispetto alla prima misura`, r,
    c => misura(c, m => m.vita != null && prima(c, 'vita') != null && m.vita <= prima(c, 'vita') - n, () => Rgiu(null, prima(c, 'vita'), ultima(c, 'vita'), prima(c, 'vita') == null ? 0 : prima(c, 'vita') - n, ' cm'))));
  T('misure', 'vita_80', '🎯', 'Sotto gli 80', 'Vita sotto gli 80 cm', 'noncomune', c => misura(c, m => m.vita != null && m.vita < 80, () => Rgiu(null, prima(c, 'vita'), ultima(c, 'vita'), 79.9, ' cm')));
  [[0.45, '🎯', 'Vita da A', 'raro'], [0.44, '🎯', 'Vita da S', 'epico']].forEach(([f, ic, nome, r]) => T('misure', f === 0.45 ? 'vita_78' : 'vita_76', ic, nome,
    `Vita sotto il ${Math.round(f * 100)}% dell'altezza${f === 0.44 ? '. Più in basso non serve' : ''}`, r,
    c => misura(c, m => m.vita != null && c.alt && m.vita / c.alt <= f, () => Rgiu(null, prima(c, 'vita'), ultima(c, 'vita'), c.alt ? Math.round(f * c.alt * 10) / 10 : 0, ' cm'))));
  [[15, '🔥', 'Sotto il 15%', 'comune'], [13, '💚', 'Definizione da A', 'raro'], [11, '💚', 'Addominali in vista', 'epico'], [10, '🟡', 'Definizione da S', 'leggendario']].forEach(([p, ic, nome, r]) =>
    T('misure', 'grasso_' + p, ic, nome, `Grasso stimato al ${p}% o meno${p === 10 ? '. È l\'ultimo traguardo del grasso: più in basso non serve' : ''}`, r,
      c => misura(c, m => { const g = grasso(c, m); return g != null && g <= p; }, () => Rgiu(null, primoGrasso(c), ultGrasso(c), p, '%'))));
  T('misure', 'grasso_tenuto', '🧊', 'Asciutto e stabile', 'Grasso al 13% o meno in tutte le misure di 3 mesi (almeno 5)', 'epico', c => {
    let data = null;
    for (const m of c.mu) { const fin = c.mu.filter(x => x.t <= m.t && x.t > m.t - 84 * DAY); if (fin.length >= 5 && fin.every(x => { const g = grasso(c, x); return g != null && g <= 13; }) && !attesa(c, m.t)) { data = m.t; break; } }
    return R(data, 0, 0);
  });
  [[1.40, '🔺', 'Forma a V', 'comune'], [1.45, '🔺', 'V da A', 'raro'], [1.50, '🔺', 'V marcata', 'epico'], [1.55, '🔻', 'V da S', 'epico'], [1.60, '👑', 'Proporzioni da statua', 'leggendario']].forEach(([f, ic, nome, r]) =>
    T('misure', 'sv_' + String(f.toFixed(2)).replace('.', '_'), ic, nome, `Spalle ÷ vita almeno ${String(f.toFixed(2)).replace('.', ',')}`, r,
      c => misura(c, m => m.spalle != null && m.vita != null && m.spalle / m.vita >= f, () => { const s = ultima(c, 'spalle'), v = ultima(c, 'vita'); return R(null, s && v ? Math.round(s / v * 100) / 100 : 0, f); })));
  const piu = (k, n, extra) => c => misura(c, m => m[k] != null && prima(c, k) != null && m[k] >= prima(c, k) + n && (!extra || extra(c, m)), () => R(null, ultima(c, k) != null && prima(c, k) != null ? Math.max(0, ultima(c, k) - prima(c, k)) : 0, n, ' cm'), false);
  const vitaFerma = (c, m) => m.vita != null && prima(c, 'vita') != null && m.vita <= prima(c, 'vita');
  T('misure', 'spalle_piu3', '🪽', 'Spalle +3 cm', 'Circonferenza delle spalle +3 cm rispetto alla prima misura', 'raro', piu('spalle', 3));
  [[1, 'noncomune'], [2, 'raro'], [3, 'epico']].forEach(([n, r]) => T('misure', 'braccio_piu' + n, '💪', `Braccio +${n} cm`, `Braccio contratto +${n} cm rispetto alla prima misura`, r, piu('braccio', n)));
  T('misure', 'braccio_38', '🦾', 'Braccio da 38', 'Braccio contratto al 22% dell\'altezza (38 cm per 173 cm)', 'leggendario', c => misura(c, m => m.braccio != null && c.alt && m.braccio >= c.alt * 0.22, () => R(null, ultima(c, 'braccio') || 0, c.alt ? Math.round(c.alt * 0.22 * 10) / 10 : 38, ' cm'), false));
  T('misure', 'petto_piu3', '🛡️', 'Petto +3 cm', 'Petto +3 cm senza allargare la vita', 'raro', piu('petto', 3, vitaFerma));
  T('misure', 'coscia_piu2', '🦵', 'Coscia +2 cm', 'Coscia +2 cm senza allargare la vita', 'raro', piu('coscia', 2, vitaFerma));
  const pesoMedio = (c, t) => { const p = c.pesate.filter(x => Math.abs(x.t - t) <= 7 * DAY); return p.length ? p.reduce((a, x) => a + x.kg, 0) / p.length : null; };
  T('misure', 'ricomposizione', '♻️', 'Ricomposizione', 'In 8 settimane: vita −2 cm e peso uguale (±1 kg). Hai cambiato grasso con muscolo', 'raro', c => {
    for (const m of c.mu) for (const a of c.mu) {
      if (a.t >= m.t || m.t - a.t > 56 * DAY || a.vita == null || m.vita == null || a.vita - m.vita < 2) continue;
      const p1 = pesoMedio(c, a.t), p2 = pesoMedio(c, m.t); if (p1 == null || p2 == null || Math.abs(p2 - p1) > 1 || attesa(c, m.t)) continue;
      return R(m.t, 1, 1);
    }
    return R(null, 0, 0);
  });
  T('misure', 'massa_pulita', '🧱', 'Massa pulita', 'In 6 mesi: +2 kg di peso senza allargare la vita (più di mezzo centimetro)', 'epico', c => {
    const p = c.pesate;
    for (let i = 3; i < p.length; i++) {
      const fine = p.slice(i - 3, i + 1).reduce((a, x) => a + x.kg, 0) / 4;
      for (let j = 3; j < i; j++) {
        if (p[i].t - p[j].t > 182 * DAY) continue;
        const ini = p.slice(j - 3, j + 1).reduce((a, x) => a + x.kg, 0) / 4;
        if (fine - ini < 2) continue;
        const vA = [...c.mu].reverse().find(m => m.t <= p[j].t + 3 * DAY && m.vita != null), vB = [...c.mu].reverse().find(m => m.t <= p[i].t + 3 * DAY && m.vita != null);
        if (vA && vB && vB.vita - vA.vita <= 0.5) return R(p[i].t, 1, 1);
      }
    }
    return R(null, 0, 0);
  });

  /* ======================= 10. ABITUDINI ======================= */
  T('abitudini', 'pesata_prima', '⚖️', 'Sulla bilancia', 'Prima pesata salvata', 'comune', c => R(c.pesate[0] && c.pesate[0].t, 0, 0));
  function lunedi(c) { // settimane con una pesata il lunedì (o il martedì, se il lunedì è saltato)
    const w = new Map(); for (const p of c.pesate) { const g = new Date(p.t).getDay(); if (g === 1 || g === 2) { const s0 = inizioSett(p.t); if (!w.has(s0)) w.set(s0, p.t); } }
    return w;
  }
  [[4, 'Lunedì di bilancia', 'comune'], [12, 'Bilancia fedele', 'noncomune'], [26, 'Sei mesi di pesate', 'raro']].forEach(([n, nome, r]) => T('abitudini', 'pesate_' + n, '⚖️', nome, `${n} lunedì di fila con la pesata (vale anche il martedì)`, r, c => {
    const w = lunedi(c), ks = [...w.keys()].sort((a, b) => a - b); let run = 0, data = null, prec = null;
    for (const k of ks) { run = prec != null && Math.round((k - prec) / SETT) === 1 ? run + 1 : 1; prec = k; if (run >= n && !data) data = w.get(k); }
    const corrente = prec != null && Math.round((inizioSett(c.ora) - prec) / SETT) <= 1 ? run : 0;
    return R(data, corrente, n);
  }));
  const complete = c => c.mu.filter(m => CIRC.every(k => m[k] != null));
  T('abitudini', 'misure_prima', '📐', 'Metro alla mano', 'Prima misura completa (tutte e 6 le circonferenze)', 'comune', c => { const m = complete(c); return R(m[0] && m[0].t, c.mu.length ? Math.max(...c.mu.map(x => CIRC.filter(k => x[k] != null).length)) : 0, 6); });
  T('abitudini', 'misure_4', '📐', 'Sarto di fiducia', '4 misure complete di fila, ogni 2 settimane (± 3 giorni)', 'noncomune', c => {
    const m = complete(c); let run = 1, data = null;
    for (let i = 1; i < m.length; i++) { const g = (m[i].t - m[i - 1].t) / DAY; run = g >= 11 && g <= 17 ? run + 1 : 1; if (run >= 4 && !data) data = m[i].t; }
    return R(data, m.length ? run : 0, 4);
  });
  [[13, 'Sei mesi di misure', 'raro'], [26, 'Un anno di misure', 'epico']].forEach(([n, nome, r]) => T('abitudini', 'misure_' + n, '📐', nome, `${n} misure complete`, r, c => conta(complete(c).map(m => m.t), n)));
  const esportazioni = c => (c.d.esportazioni || []).slice().sort((a, b) => a - b);
  T('abitudini', 'export_primo', '💾', 'Al sicuro', 'Primo backup esportato', 'comune', c => conta(esportazioni(c), 1));
  [[4, 'Backup settimanale', 'noncomune'], [12, 'Archivista', 'raro']].forEach(([n, nome, r]) => T('abitudini', 'export_' + n, '💾', nome, `${n} settimane di fila con un export`, r, c => {
    const ws = [...new Set(esportazioni(c).map(inizioSett))]; let run = 0, data = null, prec = null;
    for (const k of ws) { run = prec != null && Math.round((k - prec) / SETT) === 1 ? run + 1 : 1; prec = k; if (run >= n && !data) data = esportazioni(c).find(t => t >= k); }
    return R(data, run, n, ' sett.');
  }));
  const analisi = c => (c.d.analisi || []).map(a => a.ricevuta || Date.parse(a.data) || c.ora).sort((a, b) => a - b);
  [[1, 'analisi_prima', 'Parola al coach', 'Prima analisi del coach importata', 'comune'], [5, 'analisi_5', 'Allievo attento', '5 analisi del coach importate', 'noncomune'], [20, 'analisi_20', 'Squadra fissa', '20 analisi del coach importate', 'raro']]
    .forEach(([n, id, nome, desc, r]) => T('abitudini', id, '🧑‍🏫', nome, desc, r, c => conta(analisi(c), n)));
  const note = c => { const out = []; for (const r of c.d.storico.slice().sort((a, b) => a.inizio - b.inizio)) for (const e of Object.values(r.esercizi)) if (e.nota) out.push(r.inizio); return out; };
  T('abitudini', 'nota_prima', '📝', 'Prima nota', 'Prima nota su un esercizio', 'comune', c => conta(note(c), 1));
  T('abitudini', 'note_25', '📝', 'Diario di bordo', '25 note sugli esercizi', 'noncomune', c => conta(note(c), 25));
  const risc = c => c.av.filter(r => r.riscaldamento && r.riscaldamento.fatto).map(r => r.inizio);
  T('abitudini', 'risc_10', '🔥', 'Motore caldo', '10 riscaldamenti fatti (timer finito o 4 esercizi di mobilità)', 'noncomune', c => conta(risc(c), 10));
  T('abitudini', 'risc_fila_10', '🔥', 'Mai a freddo', '10 allenamenti di fila con il riscaldamento', 'raro', c => { let run = 0, data = null; for (const r of c.av) { run = r.riscaldamento && r.riscaldamento.fatto ? run + 1 : 0; if (run >= 10 && !data) data = r.inizio; } return R(data, run, 10); });
  T('abitudini', 'risc_50', '🔥', 'Riscaldamento da pro', '50 riscaldamenti fatti', 'raro', c => conta(risc(c), 50));
  const sinceri = c => c.av.filter(r => { const ss = Object.entries(r.esercizi).filter(([id, e]) => { const t = (spec(id) || e).tipo; return ['kg', 'elastico', 'superset'].includes(t); }).flatMap(([, e]) => e.serie); return ss.length && ss.every(x => x.sens); }).map(r => r.inizio);
  T('abitudini', 'sensazioni', '🎚️', 'Onestà', '«Com\'era la serie?» risposto in tutte le serie di un allenamento', 'comune', c => conta(sinceri(c), 1));
  T('abitudini', 'sensazioni_10', '🎚️', 'Sincero', '10 allenamenti con tutte le sensazioni segnate', 'noncomune', c => conta(sinceri(c), 10));
  T('abitudini', 'checkup_10', '🩺', 'Check-up', 'Hai risposto «Hai sentito dolore?» in ogni esercizio per 10 allenamenti', 'noncomune',
    c => conta(c.av.filter(r => Object.values(r.esercizi).filter(e => e.serie.length).every(e => e.nessunDolore || (e.dolori && e.dolori.length))).map(r => r.inizio), 10));
  T('abitudini', 'saggio', '🦉', 'Saggio', 'Dopo un dolore hai alleggerito o cambiato esercizio, e poi stavi bene', 'noncomune', c => {
    const ids = new Set(c.av.flatMap(r => Object.keys(r.esercizi)));
    let data = null;
    for (const id of ids) {
      const volte = c.av.map(r => { const e = r.esercizi[id] || Object.values(r.esercizi).find(x => x.alPostoDi === id); return e ? { r, e, alt: !r.esercizi[id] } : null; }).filter(Boolean);
      for (let i = 0; i + 1 < volte.length; i++) {
        const a = volte[i], b = volte[i + 1];
        const dol = !!a.e.dolore || (a.e.dolori || []).some(x => x.intensita >= 4);
        if (!dol) continue;
        const kgA = Math.max(0, ...a.e.serie.map(x => x.kg || 0)), kgB = Math.max(0, ...b.e.serie.map(x => x.kg || 0));
        const bA = Math.min(99, ...a.e.serie.map(x => x.banda ?? 99)), bB = Math.min(99, ...b.e.serie.map(x => x.banda ?? 99));
        const prudente = b.alt || b.e.saltato || (kgA && kgB < kgA) || (bB < bA);
        if (!prudente) continue;
        const dopo = volte.slice(i + 1).find(v => !(v.e.dolore || (v.e.dolori || []).some(x => x.intensita >= 4)) && v.e.serie.length);
        if (dopo && (!data || dopo.r.inizio < data)) data = dopo.r.inizio;
      }
    }
    return R(data, 0, 0);
  });
  T('abitudini', 'riposo_campione', '😴', 'Riposo da campione', '4 settimane da 3+ allenamenti senza mai 3 giorni di fila in palestra', 'noncomune', c => {
    let run = 0, data = null;
    for (const w of c.sett) {
      const gg = w.av.map(r => giornoMs(r.inizio));
      const tre = gg.some(g => gg.includes(g + DAY) && (gg.includes(g + 2 * DAY) || gg.includes(g + 2 * DAY + 3600000) || gg.includes(g + 2 * DAY - 3600000)));
      if (w.av.length >= 3 && !tre) { run++; if (run >= 4 && !data) data = w.av[w.av.length - 1].inizio; } else if (tre || !(w.chiusa || w === c.sett[c.sett.length - 1])) run = 0;
    }
    return R(data, run, 4, ' sett.');
  });
  const completi = c => c.av.filter(r => { const G = SCHEDA.giorni[r.giorno]; const es = Object.values(r.esercizi); return G && es.length >= G.esercizi.length && es.every(e => e.serie.length && !e.saltato); }).map(r => r.inizio);
  T('abitudini', 'completo_1', '✅', 'Niente scorciatoie', 'Tutti gli esercizi del giorno, nessuno saltato', 'comune', c => conta(completi(c), 1));
  T('abitudini', 'completo_25', '✅', 'Sempre fino in fondo', '25 allenamenti completi', 'raro', c => conta(completi(c), 25));
  T('abitudini', 'addome_20', '🍫', 'Tartaruga in costruzione', '20 giri di addome', 'noncomune', c => { let s = 0; return daCum(c.av.map(r => [r.inizio, s += Object.entries(r.esercizi).filter(([id]) => /^addome/.test(id)).reduce((a, [, e]) => a + e.serie.length, 0)]), 20, ' giri'); });

  /* ======================= 11. SEGRETI ======================= */
  const ora = t => { const d = new Date(t); return d.getHours() * 60 + d.getMinutes(); };
  const primo = (c, f) => { const r = c.av.find(f); return R(r && r.inizio, 0, 0); };
  T('segreti', 'mattiniero', '🌅', 'Mattiniero', 'Allenamento iniziato prima delle 7:30', 'noncomune', c => primo(c, r => ora(r.inizio) < 450), true);
  T('segreti', 'nottambulo', '🦉', 'Nottambulo', 'Allenamento iniziato dopo le 21:30', 'noncomune', c => primo(c, r => ora(r.inizio) > 1290), true);
  T('segreti', 'capodanno', '🎆', 'Buoni propositi', 'Allenamento tra il 1° e il 7 gennaio', 'noncomune', c => primo(c, r => { const d = new Date(r.inizio); return d.getMonth() === 0 && d.getDate() <= 7; }), true);
  T('segreti', 'ferragosto', '🏖️', 'Ferragosto in palestra', 'Allenamento il 15 agosto', 'raro', c => primo(c, r => { const d = new Date(r.inizio); return d.getMonth() === 7 && d.getDate() === 15; }), true);
  T('segreti', 'venerdi17', '🐈‍⬛', 'Venerdì 17', 'Allenamento di venerdì 17: la sfortuna non ti ferma', 'raro', c => primo(c, r => { const d = new Date(r.inizio); return d.getDay() === 5 && d.getDate() === 17; }), true);
  T('segreti', 'chest_day', '🫡', 'Lunedì del petto', '4 allenamenti Upper di lunedì, come da tradizione delle palestre', 'comune', c => conta(c.av.filter(r => /^U/.test(r.giorno) && new Date(r.inizio).getDay() === 1).map(r => r.inizio), 4), true);
  T('segreti', 'orologio', '🕰️', 'Orologio svizzero', '4 allenamenti di fila iniziati alla stessa ora (± 15 minuti)', 'raro', c => {
    for (let i = 3; i < c.av.length; i++) { const m = c.av.slice(i - 3, i + 1).map(r => ora(r.inizio)); if (Math.max(...m) - Math.min(...m) <= 30) return R(c.av[i].inizio, 0, 0); }
    return R(null, 0, 0);
  }, true);
  T('segreti', 'palindromo', '🔢', 'Palindromo', 'I kg sollevati in un allenamento si leggono uguali al contrario (es. 4.554)', 'raro', c => {
    const i = c.vol.findIndex(v => { const s = String(Math.round(v)); return v >= 1000 && s === [...s].reverse().join(''); }); return R(i >= 0 && c.av[i].inizio, 0, 0);
  }, true);
  T('segreti', 'romanziere', '📖', 'Romanziere', 'Una nota di più di 300 caratteri', 'comune', c => {
    const r = c.d.storico.slice().sort((a, b) => a.inizio - b.inizio).find(r => (r.note || '').length > 300 || Object.values(r.esercizi).some(e => (e.nota || '').length > 300)); return R(r && r.inizio, 0, 0);
  }, true);
  /* segreti aggiunti il 21/12 (sempre dal giorno zero, solo allenamenti validi; niente premi per dolore, massimali o allenarsi ogni giorno) */
  const il = (r, mese, da, a = da) => { const d = new Date(r.inizio); return d.getMonth() === mese && d.getDate() >= da && d.getDate() <= a; };
  T('segreti', 'natale', '🎄', 'Ho ho ho… squat!', 'Allenamento tra il 24 e il 26 dicembre', 'raro', c => primo(c, r => il(r, 11, 24, 26)), true);
  T('segreti', 'san_silvestro', '🥂', 'Chiudi l\'anno in bellezza', 'Allenamento il 31 dicembre', 'raro', c => primo(c, r => il(r, 11, 31)), true);
  T('segreti', 'san_valentino', '💘', 'Amore per il ferro', 'Allenamento il 14 febbraio', 'noncomune', c => primo(c, r => il(r, 1, 14)), true);
  T('segreti', 'pi_greco', '🥧', 'Pi greco', 'Allenamento il 14 marzo (3,14)', 'noncomune', c => primo(c, r => il(r, 2, 14)), true);
  T('segreti', 'halloween', '🎃', 'Dolcetto o squat?', 'Allenamento il 31 ottobre, ad Halloween', 'noncomune', c => primo(c, r => il(r, 9, 31)), true);
  T('segreti', 'data_palindroma', '🪞', 'Data allo specchio', 'Allenamento in una data che si legge uguale al contrario (es. 7/2/27)', 'raro', c => primo(c, r => {
    const d = new Date(r.inizio), s = `${d.getDate()}${d.getMonth() + 1}${String(d.getFullYear()).slice(2)}`; return s === [...s].reverse().join('');
  }), true);
  T('segreti', 'sette_in_punto', '⏰', 'Sveglia alle 7', 'Allenamento iniziato alle 7 in punto (± 5 minuti)', 'noncomune', c => primo(c, r => { const m = ora(r.inizio); return m >= 415 && m <= 425; }), true);
  T('segreti', 'pausa_pranzo', '🥪', 'Pausa pranzo', 'Allenamento iniziato tra mezzogiorno e le 14', 'comune', c => primo(c, r => { const m = ora(r.inizio); return m >= 720 && m < 840; }), true);
  T('segreti', 'weekend_pieno', '🛋️', 'Il divano può aspettare', 'Allenamento sia il sabato sia la domenica dello stesso fine settimana', 'comune', c => {
    for (const r of c.av) { if (new Date(r.inizio).getDay() !== 6) continue; const g = giornoMs(r.inizio), dom = c.av.find(x => giornoMs(x.inizio) > g && giornoMs(x.inizio) - g < 1.5 * DAY); if (dom) return R(dom.inizio, 0, 0); }
    return R(null, 0, 0);
  }, true);
  T('segreti', 'maratona_zen', '🧘', 'Maratona zen', 'Almeno 100 minuti e 22 serie, senza mai più di 8 minuti tra una serie e l\'altra', 'raro', c => primo(c, r => {
    const ts = Object.values(r.esercizi).flatMap(e => e.serie.map(x => x.t)).filter(Number.isFinite).sort((a, b) => a - b);
    if (ts.length < 22 || !(r.fine - r.inizio >= 100 * 60000)) return false;
    for (let i = 1; i < ts.length; i++) if (ts[i] - ts[i - 1] > 8 * 60000) return false;
    return true;
  }), true);
  T('segreti', 'cecchino', '🎯', 'Cecchino', 'Tutte le serie di un allenamento (almeno 15) segnate «giusta»: 2 in canna, né troppo né poco', 'raro', c => primo(c, r => {
    const s = Object.values(r.esercizi).flatMap(e => e.serie.filter(x => !x.giro)); return s.length >= 15 && s.every(x => x.sens === 'giusto');
  }), true);
  T('segreti', 'sequenza_perfetta', '🧩', 'Sequenza perfetta', 'Upper 1, Lower e Upper 2 nella stessa settimana, sempre con almeno un giorno di riposo in mezzo', 'noncomune', c => {
    for (const w of c.sett) for (let i = 0; i + 2 < w.av.length; i++) {
      const tre = w.av.slice(i, i + 3), gg = tre.map(r => giornoMs(r.inizio));
      if (new Set(tre.map(r => tipoG(r.giorno))).size === 3 && tre.every(r => tipoG(r.giorno)) && gg[1] - gg[0] > 1.5 * DAY && gg[2] - gg[1] > 1.5 * DAY) return R(tre[2].inizio, 0, 0);
    }
    return R(null, 0, 0);
  }, true);
  T('segreti', 'fenice', '🐦‍🔥', 'Fenice', 'Dopo uno stop di almeno 4 settimane, 4 settimane di fila con almeno 2 allenamenti', 'epico', c => {
    for (let i = 1; i < c.av.length; i++) {
      if (c.av[i].inizio - c.av[i - 1].inizio < 28 * DAY) continue;
      const k = c.sett.findIndex(w => w.av.includes(c.av[i]));
      if (k >= 0 && k + 3 < c.sett.length && c.sett.slice(k, k + 4).every(w => w.av.length >= 2)) return R(c.sett[k + 3].av[1].inizio, 0, 0);
    }
    return R(null, 0, 0);
  }, true);
  T('segreti', 'scala_1234', '🔢', '1-2-3-4', 'I kg sollevati in un allenamento sono cifre in scala (1.234, 2.345, 3.456…)', 'epico', c => {
    const scale = ['1234', '2345', '3456', '4567', '5678', '6789', '12345', '23456', '34567'];
    const i = c.vol.findIndex(v => scale.includes(String(Math.round(v)))); return R(i >= 0 && c.av[i].inizio, 0, 0);
  }, true);
  T('segreti', 'cifra_tonda', '💯', 'Cifra tonda', 'I kg sollevati in un allenamento sono un numero tondo esatto (es. 4.500 o 6.000)', 'raro', c => {
    const i = c.vol.findIndex(v => v >= 1000 && Math.round(v) % 500 === 0); return R(i >= 0 && c.av[i].inizio, 0, 0);
  }, true);
  T('segreti', 'paparazzo', '📸', 'Paparazzo', 'Foto del fisico fatte 3 volte', 'noncomune', c => conta(Object.values(c.d.fotoFatte || {}).filter(t => t >= c.zero).sort((a, b) => a - b), 3), true);
  T('segreti', 'lunedi_puntuale', '🗓️', 'Lunedì da manuale', '4 lunedì di fila con il peso segnato quella mattina', 'noncomune', c => {
    const lun = c.pesate.filter(p => { const d = new Date(p.t); return d.getDay() === 1 && d.getHours() < 12; });
    let run = 0, prec = null;
    for (const p of lun) {
      const s0 = inizioSett(p.t);
      if (prec !== null && s0 === prec) continue;
      run = prec !== null && Math.round((s0 - prec) / SETT) === 1 ? run + 1 : 1; prec = s0;
      if (run >= 4) return R(p.t, 0, 0);
    }
    return R(null, 0, 0);
  }, true);
  T('segreti', 'studente_modello', '🧑‍🏫', 'Studente modello', 'Hai letto 3 analisi del coach', 'noncomune', c => conta(c.d.analisi.filter(a => a.letta).map(a => a.ricevuta || Date.parse(a.data) || 0).filter(t => t > 0).sort((a, b) => a - b), 3), true);
  T('segreti', 'compleanno_coach', '🎂', 'Buon compleanno, Coach', 'Allenamento a un anno esatto dal giorno zero (± 3 giorni)', 'epico', c => primo(c, r => Math.abs(giornoMs(r.inizio) - giornoMs(c.zero + 365 * DAY)) <= 3 * DAY + 3600000), true);

  /* traguardi di esercizi che nella scheda di adesso non ci sono (trap bar con 3 giorni): in pausa, fuori dal conteggio finché non tornano */
  for (const t of L) if (/^trap_/.test(t.id)) t.richiede = 'trapbar';
  const inPausa = t => !!t.richiede && !rotazione().some(g => SCHEDA.giorni[g].esercizi.includes(t.richiede));

  /* ---------- calcolo ---------- */
  function calcola(d) {
    const c = contesto(d), res = {};
    for (const t of L) {
      let r;
      try { r = t.f(c, res); } catch (e) { console.warn('traguardo', t.id, e); r = R(null, 0, 0); }
      if (r.data && r.data > c.ora + 60000) r.data = null;     // mai nel futuro
      if (!r.data && inPausa(t)) r = Object.assign(R(null, 0, 0), { attesa: 'torna con la scheda a 4 giorni' });
      res[t.id] = r;
    }
    return res;
  }
  function nuovi(d, salvati) {
    const res = calcola(d);
    return L.filter(t => res[t.id].data && !salvati[t.id]).map(t => ({ id: t.id, data: res[t.id].data, icona: t.icona, nome: t.nome, desc: t.desc, rarita: t.rarita })).sort((a, b) => a.data - b.data);
  }
  function vicino(d) {
    const res = calcola(d);
    const cand = L.filter(t => !t.nascosto && !d.traguardi[t.id] && !res[t.id].data && res[t.id].pct > 0 && res[t.id].pct < 1 && res[t.id].txt).sort((a, b) => res[b.id].pct - res[a.id].pct);
    return cand[0] ? Object.assign({ txt: res[cand[0].id].txt }, cand[0], { cur: res[cand[0].id].txt }) : null;
  }
  return { L, inPausa, CATEGORIE, RARITA, PUNTI, calcola, nuovi, vicino };
})();

/* ================= PAGINA PROGRESSI ================= */
function vProgressi() {
  // i traguardi ancora coperti (carte da scoprire in Home) qui non compaiono come sbloccati
  const res = TRAGUARDI.calcola(dati), coperti = new Set(dati.daSvelare || []);
  const sbl = Object.fromEntries(Object.entries(dati.traguardi).filter(([id]) => !coperti.has(id)));
  const attivi = TRAGUARDI.L.filter(t => sbl[t.id] || !TRAGUARDI.inPausa(t));
  const tot = attivi.length, n = TRAGUARDI.L.filter(t => sbl[t.id]).length;
  const dataBreve = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' });
  let h = `<div class="testata"><h1>Progressi</h1></div>${pannelloGrado()}
    <div class="carta riassunto-trag"><div class="riga"><div class="cresci"><div class="etichetta">Traguardi</div><b class="num grande-num">${n}<small class="tenue"> / ${tot}</small></b></div>${medagliaTraguardo('leggendario', true, 52)}</div>
      <div class="barra-prog"><i style="width:${(100 * n / tot).toFixed(1)}%"></i></div>
      <div class="chip-riga">${Object.entries(TRAGUARDI.RARITA).map(([k, v]) => `<span class="chip r-${k}">${v} ${TRAGUARDI.L.filter(t => t.rarita === k && sbl[t.id]).length}/${attivi.filter(t => t.rarita === k).length}</span>`).join('')}</div></div>`;
  const recenti = TRAGUARDI.L.filter(t => sbl[t.id]).sort((a, b) => sbl[b.id] - sbl[a.id]).slice(0, 3);
  const vicini = TRAGUARDI.L.filter(t => !t.nascosto && !sbl[t.id] && res[t.id].pct > 0 && res[t.id].txt).sort((a, b) => res[b.id].pct - res[a.id].pct).slice(0, 3);
  const riga = (t, apri) => {
    const r = res[t.id], ok = sbl[t.id];
    if (!ok && t.nascosto) return `<div class="trag-riga segreto"><span class="trag-ico">${medagliaTraguardo(null, false)}</span><span class="cresci"><b>Traguardo segreto</b><br><span class="tenue piccolo">Continua ad allenarti per scoprirlo.</span></span></div>`;
    return `<div class="trag-riga ${ok ? 'sbloccato' : 'bloccato'} r-${t.rarita}"><span class="trag-ico">${medagliaTraguardo(t.rarita, !!ok)}</span><span class="cresci"><b>${esc(t.nome)}</b> <span class="rarita">${TRAGUARDI.RARITA[t.rarita]}</span><br><span class="tenue piccolo">${esc(t.desc)}</span>
      ${ok ? `<div class="data-sbl">✓ ${dataBreve(ok)}</div>` : r.attesa ? `<div class="attesa">In pausa: ${esc(r.attesa)}</div>` : r.txt ? `<div class="barra-prog piccola"><i style="width:${(100 * r.pct).toFixed(0)}%"></i></div><div class="tenue piccolo num">${esc(r.txt)}</div>` : ''}</span></div>`;
  };
  if (recenti.length) h += `<h3 class="etichetta sezione">Ultimi sbloccati</h3><div class="carta">${recenti.map(t => riga(t)).join('')}</div>`;
  if (vicini.length) h += `<h3 class="etichetta sezione">Quasi fatti</h3><div class="carta">${vicini.map(t => riga(t)).join('')}</div>`;
  h += `<h3 class="etichetta sezione">Tutti i traguardi</h3>`;
  for (const [cat, nome, ic] of TRAGUARDI.CATEGORIE) {
    const lista = TRAGUARDI.L.filter(t => t.cat === cat);
    const k = lista.filter(t => sbl[t.id]).length, quanti = lista.filter(t => attivi.includes(t)).length;
    const ord = lista.slice().sort((a, b) => (!!sbl[b.id] - !!sbl[a.id]) || (sbl[a.id] && sbl[b.id] ? sbl[a.id] - sbl[b.id] : (res[b.id].pct - res[a.id].pct)));
    h += `<details class="carta categoria"><summary><span class="cresci"><b>${esc(nome)}</b><div class="barra-prog piccola"><i style="width:${(100 * k / quanti).toFixed(0)}%"></i></div></span><span class="num tenue">${k}/${quanti}</span></summary>${ord.map(t => riga(t)).join('')}</details>`;
  }
  return h + `<div class="tenue piccolo" style="text-align:center;margin:14px 0">Un traguardo sbloccato resta tuo per sempre.</div>`;
}
