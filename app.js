/* Coach Palestra – ti segue durante l'allenamento.
   Tutto resta sul telefono (localStorage), funziona offline. */
'use strict';

const VERSIONE_APP = '3.5.0';
const CHIAVE = 'cp-dati';
const IMP_DEFAULT = {
  elastici: ['Molto spesso', 'Spesso', 'Medio', 'Sottile', 'Senza elastico'],
  bilanciere: 20, trapbar: 25, bilanciereCorto: 13, bilanciereEz: 9,
  saltoBilanciere: 5, saltoMacchina: 5,
  dischettiCavi: '1,75 2,5', // dischetti da agganciare al pacco pesi dei cavi: danno i pesi intermedi tra un 5 e l'altro
  giornoZero: '2026-12-21', // ripartenza con la scheda Upper/Lower: da qui partono i traguardi del tempo (e le statistiche)
  suono: true, vibrazione: true, voce: false
};

/* ================= DATI ================= */
let dati = carica();
function carica() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) { /* vuoto */ }
  d = d || {};
  d.storico = d.storico || [];
  d.impostazioni = Object.assign({}, IMP_DEFAULT, d.impostazioni || {});
  d.sessione = d.sessione || null;
  d.profilo = d.profilo || {};
  d.pesate = d.pesate || [];
  d.analisi = d.analisi || [];
  d.override = d.override || {};
  d.modifiche = d.modifiche || {}; // serie / ripetizioni / recupero cambiati dal coach (restano finché non li cambia di nuovo)
  d.misure = d.misure || [];       // { t, vita, collo, spalle, petto, braccio, coscia } in cm (anche parziali)
  d.esportazioni = d.esportazioni || (d.ultimoExport ? [d.ultimoExport] : []);
  d.traguardi = d.traguardi || {}; // { id: data di sblocco in ms } – un traguardo non si perde mai
  d.daSvelare = Array.isArray(d.daSvelare) ? d.daSvelare : []; // traguardi raggiunti ma ancora da scoprire (carte in Home)
  pulisciTraguardi(d);
  d.fotoFatte = d.fotoFatte || {}; // settimane in cui le foto del fisico sono state fatte
  // quanti giorni a settimana, con la data di ogni cambio: { da: ms, n: 3 o 4 }. Dal giorno zero 3 (deciso da Umberto il 24/12)
  d.programmi = programmiValidi(d.programmi);
  // lunedì delle settimane con la palestra chiusa ('AAAA-MM-GG'); quella di Natale 2026 è già segnata
  d.chiuse = Array.isArray(d.chiuse) ? d.chiuse.filter(x => /^\d{4}-\d\d-\d\d$/.test(x)) : ['2026-12-21'];
  d.promViste = Array.isArray(d.promViste) ? d.promViste : []; // chiavi dei promemoria già visti nella campanella (per il «!»)
  return d;
}
function programmiValidi(p) {
  const ok = (Array.isArray(p) ? p : []).filter(x => x && SCHEDA.programmi[x.n] && Number.isFinite(x.da)).sort((a, b) => a.da - b.da);
  return ok.length ? ok : [{ da: 0, n: 3 }];
}
function salva() {
  try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); }
  catch (e) { avviso('Memoria piena: esporta un backup dalle Impostazioni'); }
}
const imp = () => dati.impostazioni;
const S = () => dati.sessione;

/* ================= UTILITÀ ================= */
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fk = n => (Math.round(n * 100) / 100).toString().replace('.', ',');
const arrot = (n, p) => Math.round(n / p) * p;
function mmss(sec) {
  const neg = sec < 0; sec = Math.abs(Math.round(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return (neg ? '+' : '') + m + ':' + String(s).padStart(2, '0');
}
function durataTxt(ms) {
  const min = Math.round(ms / 60000);
  return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
}
const GIORNI_SETT = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];
function dataTxt(ts) {
  const d = new Date(ts);
  return GIORNI_SETT[d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0');
}
function giorniFa(ts) {
  const a = new Date(); a.setHours(0, 0, 0, 0);
  const b = new Date(ts); b.setHours(0, 0, 0, 0);
  const g = Math.round((a - b) / 86400000);
  return g === 0 ? 'oggi' : g === 1 ? 'ieri' : g + ' giorni fa';
}
function inizioSett(ts) { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function inizioSettimana() {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
const CAMPI_SCHEDA = ['serie', 'ripMin', 'ripMax', 'recupero'];
/* La scheda di un esercizio. Con il giorno: anche le serie diverse in quel giorno (es. leg curl 2 serie in Lower 1).
   Le modifiche del coach valgono su tutti i giorni. */
function spec(id, g) {
  const base = SCHEDA.esercizi[id] || SCHEDA.alternative[id];
  if (!base) return base;
  const gs = g && SCHEDA.giorni[g] && SCHEDA.giorni[g].serie && SCHEDA.giorni[g].serie[id];
  const m = dati.modifiche[id];
  return gs || m ? Object.assign({}, base, gs ? { serie: gs } : {}, m || {}) : base;
}
/* Rientro: se le gambe sono ferme da settimane, la prima volta si fanno 2 serie per esercizio (vedi giorni.L.rientro) */
function rientro(g) {
  const r = SCHEDA.giorni[g] && SCHEDA.giorni[g].rientro;
  if (!r) return 0;
  const fam = g[0], ultimo = Math.max(0, ...dati.storico.filter(x => x.giorno && x.giorno[0] === fam && serieFatte(x) >= 6).map(x => x.inizio));
  return Date.now() - ultimo >= r.giorni * 86400000 ? r.serie : 0;
}
const serieFatte = r => Object.values(r.esercizi).reduce((a, e) => a + e.serie.length, 0);
function limita(s, max) { return max && s.serie > max ? Object.assign({}, s, { serie: max }) : s; }
const specS = id => { const se = S(), s = spec(id, se && se.giorno); return se && s ? limita(s, se.maxSerie) : s; };
/* la scheda di oggi per un giorno non ancora iniziato */
const specG = (id, g) => limita(spec(id, g), rientro(g));
/* Le parti di un superset come esercizi veri (push down, curl…); i superset vecchi avevano parti «finte» */
function partiDi(s) {
  return s.parti.map(p => SCHEDA.esercizi[p.id] ? spec(p.id) : Object.assign({ tipo: 'kg', attrezzo: 'manubri', ripMin: p.rip, ripMax: p.rip, serie: s.serie, unita: 'kg per manubrio', molt: 2, legacy: true }, p));
}
/* Nomi dei giorni: Upper 1, Lower 2… (i vecchi A, B, C restano «Giorno A – Gambe + petto») */
function nomeGiorno(g) { const G = SCHEDA.giorni[g]; return G ? (G.vecchio ? 'Giorno ' + g : G.nome) : 'Giorno ' + g; }
function sottoGiorno(g) { const G = SCHEDA.giorni[g]; return G ? (G.sotto || G.nome) : ''; }
function badge(g, cl = '') { return `<span class="lettera ${/^U/.test(g) ? 'up' : /^L/.test(g) ? 'low' : 'old'} ${cl}">${esc(g)}</span>`; }
function ripTxt(s) { return (s.ripMin === s.ripMax ? s.ripMin : s.ripMin + '–' + s.ripMax) + (s.ripNota ? ' ' + s.ripNota : ''); }
function recTxt(sec) { return sec >= 60 ? (Math.floor(sec / 60) + "'" + (sec % 60 ? (sec % 60) + '"' : '')) : sec + '"'; }
/* Il salto di peso più piccolo che si può fare con quell'attrezzo (dischi della palestra, pacco pesi) */
function passoDi(s) {
  if (s.carico || s.attrezzo === 'bilanciere' || s.attrezzo === 'trap bar') return +imp().saltoBilanciere || s.passo;
  if (s.attrezzo === 'macchina' || s.attrezzo === 'cavo') return +imp().saltoMacchina || s.passo;
  return s.passo;
}
const BARRE = { bilanciere: ['bilanciere', 'bilanciere'], trapbar: ['trapbar', 'trap bar'], corto: ['bilanciereCorto', 'bilanciere'], ez: ['bilanciereEz', 'sbarra a zig zag'] };
function pesoBarra(s) { return BARRE[s.carico] ? +imp()[BARRE[s.carico][0]] : 0; }
/* Bilancieri piccoli: tutti i pesi totali che si possono davvero montare, con i dischi da mettere per lato */
function scalaDi(s) {
  if (s.carico !== 'corto' && s.carico !== 'ez') return null;
  const barra = pesoBarra(s), m = new Map();
  // dischi della palestra: 1,75 · 2,5 · 5 · 10 · 15 · 20 … (Umberto, 22/12); per lato i grandi il meno possibile, 2,5 e 1,75 uno solo
  for (let a = 0; a <= 12; a++) for (let b = 0; b <= 1; b++) for (let c = 0; c <= 1; c++) {
    const kg = Math.round((barra + 2 * (a * 5 + b * 2.5 + c * 1.75)) * 100) / 100;
    const d = []; let r = a * 5;
    for (const g of [20, 15, 10, 5]) while (r >= g) { d.push(g); r -= g; }
    if (b) d.push(2.5);
    if (c) d.push(1.75);
    if (!m.has(kg) || m.get(kg).length > d.length) m.set(kg, d);
  }
  return [...m].map(([kg, d]) => ({ kg, d })).sort((x, y) => x.kg - y.kg);
}
/* Manubri della palestra: di 1 kg in 1 kg fino a 10, poi di 2,5 in 2,5 (12,5 · 15 · 17,5 …) */
const MANUBRI = [...Array.from({ length: 10 }, (_, i) => i + 1), ...Array.from({ length: 20 }, (_, i) => 12.5 + i * 2.5)].map(kg => ({ kg }));
/* Cavi: il pacco sale di 5, in mezzo un dischetto agganciato (5 · 6,75 · 7,5 · 10 …) */
function dischettiCavi() {
  return String(imp().dischettiCavi ?? '').split(/[^\d.,]+/).map(x => parseFloat(x.replace(',', '.'))).filter(x => x > 0 && x < passoDi({ attrezzo: 'cavo', passo: 5 })).sort((a, b) => a - b);
}
function scalaCavi(s) {
  const p = passoDi(s) || 5, extra = [0, ...dischettiCavi()], out = [];
  for (let k = 1; k * p <= 150; k++) for (const x of extra) out.push({ kg: Math.round((k * p + x) * 100) / 100, pacco: k * p, extra: x });
  return out;
}
const scalaPesi = s => s.carico ? scalaDi(s) : s.attrezzo === 'manubri' ? MANUBRI : s.attrezzo === 'cavo' ? scalaCavi(s) : null;
/* Il peso subito sopra (dir 1) o subito sotto (dir -1) */
function pesoAccanto(s, kg, dir) {
  const sc = scalaPesi(s);
  if (!sc) return Math.max(0, Math.round((kg + dir * passoDi(s)) * 100) / 100);
  const x = dir > 0 ? sc.find(p => p.kg > kg + 0.01) : sc.filter(p => p.kg < kg - 0.01).pop();
  return x ? x.kg : kg;
}
function pesoMontabile(s, kg) {
  const sc = scalaPesi(s);
  return sc ? sc.reduce((m, p) => Math.abs(p.kg - kg) < Math.abs(m.kg - kg) ? p : m).kg : arrot(kg, passoDi(s));
}

/* ================= STORICO E PROGRESSIONE ================= */
/* Le serie di un esercizio in un allenamento, comprese quelle fatte dentro un superset (es. push down nel superset al cavo) */
function serieDi(r, id) {
  const e = r.esercizi[id];
  let out = e && e.serie.length ? e.serie : [];
  for (const [sid, se] of Object.entries(r.esercizi)) {
    const ss = SCHEDA.esercizi[sid];
    if (sid === id || !ss || ss.tipo !== 'superset' || !se.serie.length) continue;
    const i = ss.parti.findIndex(p => p.id === id);
    if (i < 0) continue;
    out = out.concat(se.serie.filter(g => g.parti && g.parti[i]).map(g => ({ kg: g.parti[i].kg, rip: g.parti[i].rip, sens: g.sens, t: g.t })));
  }
  return out;
}
function storiaDi(id, storico = dati.storico) {
  return storico.map(r => ({ data: r.inizio, giorno: r.giorno, serie: serieDi(r, id) })).filter(x => x.serie.length);
}
function primeSettimane() {
  const tutti = dati.storico.map(r => r.inizio);
  if (S()) tutti.push(S().inizio);
  if (!tutti.length) return true;
  const inizio = Math.max(Math.min(...tutti), msGiornoZero());   // dalla ripartenza con la scheda nuova
  return Date.now() - inizio < SCHEDA.regole.primeSettimane * 86400000;
}
function serieTxt(serie, s) {
  if (s.tipo === 'kg') return serie.map(x => fk(x.kg) + '×' + x.rip).join(' · ');
  if (s.tipo === 'elastico') return serie.map(x => x.rip).join(' · ') + ' rip';
  if (s.tipo === 'corpo') return serie.map(x => x.rip).join(' · ') + ' rip';
  if (s.tipo === 'superset' && serie.every(g => g.parti)) return serie.map(g => g.parti.map(p => fk(p.kg) + '×' + p.rip).join(' + ')).join(' · ');
  return serie.length + ' giri';
}

/* Quanto è andata bene una serie di serie allo stesso carico */
function valuta(rif, s, nSerie = s.serie) {
  const deficit = rif.reduce((a, x) => a + Math.max(0, s.ripMin - x.rip), 0);
  const completo = rif.length >= nSerie && rif.every(x => x.rip >= s.ripMax);   // doppia progressione: tutte le serie al massimo dell'intervallo
  const duro = rif.some(x => x.sens === 'duro');
  const duriTanti = rif.filter(x => x.sens === 'duro').length > rif.length / 2;
  const oltre = rif.some(x => x.rip >= s.ripMax + 2);           // almeno una serie ben oltre il massimo
  const moltoFacile = rif.every(x => x.sens === 'facile') || rif.every(x => x.rip >= s.ripMax + 3);
  return { deficit, completo, duro, duriTanti, oltre, moltoFacile };
}
/* Un «passo» di peso: manubri 1 kg fino a 10 poi 2,5, bilancieri piccoli con i dischi veri, il resto come da impostazioni */
function passoPeso(s, kg, dir) {
  if (scalaPesi(s)) return Math.abs(pesoAccanto(s, kg, dir) - kg) || (kg >= 10 ? 2.5 : 1);
  return passoDi(s) || 2.5;
}
const RIR = { facile: 4, giusto: 2, duro: 0.5 };
/* Durante l'allenamento: dalla serie appena fatta stima il peso giusto per la prossima */
function calibra(id) {
  const se = S(), e = se.es[id], s = specS(idEff(id)), x = e.serie[e.serie.length - 1];
  if (!x) return null;
  const inp = inputDi(id);
  if (s.tipo === 'kg') {
    const sg = suggerisci(idEff(id)), i = e.serie.length - 1;
    if (sg.ponte && i < sg.ponte.n && Math.abs(x.kg - sg.ponte.su) < 0.01) {
      if (i + 1 < sg.ponte.n) return { ok: true, testo: `Ancora una serie a ${fk(sg.ponte.su)} kg` };
      return { ok: true, testo: `${x.rip >= s.ripMin ? 'Scalino riuscito' : 'Scalino fatto'}: ora torna a ${fk(sg.ponte.giu)} kg` };
    }
    let rir = RIR[x.sens];
    if (rir == null) { if (x.rip < s.ripMin) rir = 0; else return null; }
    const e1 = x.kg * (1 + (x.rip + rir) / 30);                       // forza stimata
    const obiettivo = e1 / (1 + (s.ripMax + (primeSettimane() ? 2.5 : 2)) / 30);
    const tondo = passoDi(s);
    let k = Math.max(0, scalaPesi(s) ? pesoMontabile(s, obiettivo) : Math.round(obiettivo / tondo) * tondo);
    const passo = passoPeso(s, x.kg, Math.sign(k - x.kg) || 1);
    k = Math.min(x.kg + 3 * passo, Math.max(x.kg - 3 * passo, k));
    if (scalaPesi(s)) k = pesoMontabile(s, k);
    if (Math.abs(k - x.kg) < passo * 0.75) return { ok: true, testo: 'Peso giusto: tienilo così ✓' };
    // se le ripetizioni le hai fatte tutte, non si scende: al limite va bene
    if (k < x.kg && x.rip >= s.ripMin) return { ok: true, testo: 'Al limite ma le hai fatte tutte: tieni questo peso ✓' };
    if (k === inp.kg) return { ok: true, testo: `Prossima serie a ${fk(k)} kg ✓` };
    return { kg: k, su: k > x.kg, testo: k > x.kg ? `Era facile: per la prossima serie prova ${fk(k)} kg` : `Troppo pesante: per la prossima serie scendi a ${fk(k)} kg` };
  }
  if (s.tipo === 'elastico') {
    const b = imp().elastici, bi = x.banda ?? 0, sg = suggerisci(idEff(id)), i = e.serie.length - 1;
    if (sg.ponte && i < sg.ponte.n && bi === sg.ponte.su)
      return { ok: true, testo: i + 1 < sg.ponte.n ? `Ancora una serie con «${b[bi]}»` : `Scalino fatto: ora torna a «${b[sg.ponte.giu]}»` };
    if (x.sens === 'facile' && x.rip >= s.ripMax && bi < b.length - 1 && inp.banda === bi) return { banda: bi + 1, su: true, testo: `Era facile: prova «${b[bi + 1]}»` };
    if (x.rip < s.ripMin && bi > 0 && inp.banda === bi) return { banda: bi - 1, su: false, testo: `Troppo dura: passa a «${b[bi - 1]}», più spesso` };
  }
  return null;
}

/* ---------- Doppia progressione bilanciata sul salto di peso (Umberto, 22/12) ----------
   Il peso dopo può essere +5% (squat) o +100% (cavo da 5 a 10 kg): la stessa regola per tutti farebbe scattare troppo presto.
   ripAttese = ripetizioni che verrebbero al peso nuovo con lo stesso margine (Epley).
   - salto piccolo (al peso nuovo restano almeno le ripetizioni minime −1): tutte le serie al massimo → sale tutto;
   - salto grande: prima qualche ripetizione oltre il massimo (soglia), poi si sale a SCALINI: 1 serie al peso nuovo,
     poi 2, poi tutte. Uno scalino in più ogni volta che le serie pesanti arrivano alle ripetizioni minime. */
const ripAttese = (kg, rip, nuovo) => 30 * (kg * (1 + rip / 30) / nuovo - 1);
function scatto(s, kg) {
  const su = pesoAccanto(s, kg, 1), max = s.ripMax, oltre = max <= 10 ? 2 : max <= 12 ? 3 : 5;
  if (!(su > kg) || !(kg > 0)) return { su, soglia: max, scalini: false };
  if (ripAttese(kg, max, su) >= s.ripMin - 1) return { su, soglia: max, scalini: false };
  let soglia = max;
  while (soglia < max + oltre && ripAttese(kg, soglia, su) < s.ripMin - 2) soglia++;
  return { su, soglia, scalini: true, perc: Math.round((su / kg - 1) * 100) };
}
function progressione(s, st, quando) {
  const last = st[0], tutte = last.serie, nS = (last.giorno && spec(s.id || '', last.giorno) || s).serie;
  const base = `Ultima volta (${quando}): ${serieTxt(tutte, s)}.`, H = Math.max(...tutte.map(x => x.kg));
  const min = l => Math.min(...l.map(x => x.rip)), alte = tutte.filter(x => x.kg >= H - 0.01), basse = tutte.filter(x => x.kg < H - 0.01);
  const ferme = (kg, rip, msg) => ({ kg, rip, msg: `${base} ${msg}`, cl: '' });
  const intere = (kg, da) => ({ kg, rip: s.ripMin, msg: `${base} Completato → ${fk(kg)} kg in tutte le serie (+${fk(kg - da)} kg), ripartendo da circa ${s.ripMin} ripetizioni.`, cl: 'su' });
  const scalino = (n, su, giu, ripSu, msg, cl = 'su') => ({ kg: su, rip: ripSu, ponte: { n, su, giu, ripSu, ripGiu: s.ripMax }, msg: `${base} ${msg}`, cl });
  let kg = H, rif = alte;
  if (basse.length) {
    // allenamento con due pesi: uno scalino (o una prima serie più pesante)
    const ultimo = tutte[tutte.length - 1].kg, L = ultimo < H - 0.01 ? ultimo : Math.max(...basse.map(x => x.kg)), r = min(alte);
    if (r >= s.ripMax || (r >= s.ripMin && alte.length + 1 >= nS)) return intere(H, L);
    if (r >= s.ripMin - 1 && alte.length + 1 < nS) return scalino(alte.length + 1, H, L, s.ripMin, `Scalino ${r >= s.ripMin ? 'riuscito' : 'quasi pieno'} → ora ${alte.length + 1} serie a ${fk(H)} kg, poi le altre a ${fk(L)}.`);
    if (r >= s.ripMin - 3 && min(basse) >= s.ripMax - 2) return scalino(alte.length, H, L, Math.min(s.ripMin, r + 1), `Rifai lo stesso: a ${fk(H)} kg punta a ${s.ripMin} ripetizioni, poi aggiungi una serie pesante.`, '');
    // il peso alto era troppo: si ragiona su quello basso; la serie pesante conta solo se alza il giudizio (convertita al peso basso)
    kg = L; rif = tutte.filter(x => x.kg >= L - 0.01).map(x => x.kg > L + 0.01 ? Object.assign({}, x, { rip: Math.max(x.rip, Math.floor(ripAttese(x.kg, x.rip, L))) }) : x).filter((x, i, l) => x.kg <= L + 0.01 || x.rip >= Math.min(...l.filter(y => y.kg <= L + 0.01).map(y => y.rip)));
  }
  const deficit = rif.reduce((a, x) => a + Math.max(0, s.ripMin - x.rip), 0), minimo = min(rif);
  if (deficit === 0) {
    if (tutte.length < nS) return ferme(kg, Math.min(s.ripMax, minimo + 1), `Hai trovato il peso: rifai tutte le serie a ${fk(kg)} kg.`);
    const sc = scatto(s, kg);
    if (minimo < s.ripMax) { const o = minimo + 1; return ferme(kg, o, `Resta a ${fk(kg)} kg e punta a ${o} in ogni serie. Quando arrivi a ${sc.soglia} in tutte, sali${sc.scalini ? ' a scalini' : ''}.`); }
    // completato: una serie «facile» vale 2 ripetizioni in più
    const eff = Math.min(...rif.map(x => x.rip + (x.sens === 'facile' ? 2 : 0))), due = pesoAccanto(s, sc.su, 1);
    if (!(sc.su > kg)) return ferme(kg, minimo + 1, 'È il peso più alto disponibile: aggiungi ripetizioni.');
    if (due > sc.su && ripAttese(kg, eff, due) >= s.ripMin) return intere(due, kg);
    if (!sc.scalini || ripAttese(kg, eff, sc.su) >= s.ripMin - 1) return intere(sc.su, kg);
    const att = Math.round(ripAttese(kg, eff, sc.su)) + 1, enorme = att < 3;   // enorme: es. cavo da 5 a 10 kg
    if ((enorme ? minimo : eff) < sc.soglia) return ferme(kg, minimo + 1, `Completato, ma ${fk(sc.su)} kg sono il ${sc.perc}% in più: prima arriva a ${sc.soglia} in tutte le serie${enorme ? ', con la discesa lenta (3")' : ''}.`);
    // se al peso nuovo ci hai già provato da poco senza riuscirci, si consolida prima di riprovare
    const pausa = enorme ? 8 : 3, prova = st.findIndex(x => x.serie.some(y => y.kg > kg + 0.01));
    if (prova >= 0 && prova < pausa) return ferme(kg, sc.soglia, `${fk(sc.su)} kg erano ancora troppi: resta a ${fk(kg)} con la discesa lenta (3") e riprovi tra ${pausa - prova} ${pausa - prova === 1 ? 'volta' : 'volte'}.`);
    return scalino(1, sc.su, kg, Math.max(3, Math.min(s.ripMin, att)), `Completato → solo la prima serie a ${fk(sc.su)} kg (+${sc.perc}%), le altre a ${fk(kg)}. Alla prima bastano ${Math.max(3, Math.min(s.ripMin, att))} ripetizioni pulite.`);
  }
  const mancate = deficit === 1 ? 'Ti è mancata 1 ripetizione' : `Ti sono mancate ${deficit} ripetizioni`;
  const giu = n => { let k = kg; for (let i = 0; i < n; i++) { const p = pesoAccanto(s, k, -1); if (p > 0) k = p; } return k; };
  if (deficit <= Math.max(2, rif.length)) return ferme(kg, s.ripMin, `${mancate} sotto le ${s.ripMin}: riprova a ${fk(kg)} kg.`);
  // peso nuovo troppo duro in tutte le serie: si torna indietro di uno scalino, non da capo
  const sotto = giu(1);
  if (sotto < kg && rif.length > 1 && minimo >= s.ripMin - 2 && scatto(s, sotto).scalini) {
    const n = Math.max(1, Math.min(rif.length - 1, rif.filter(x => x.rip >= s.ripMin).length));
    return scalino(n, kg, sotto, s.ripMin, `${mancate} → un passo indietro: ${n} serie a ${fk(kg)} kg e le altre a ${fk(sotto)}.`, 'giu');
  }
  const k = giu(deficit <= rif.length * 3 ? 1 : 2);
  return k < kg ? { kg: k, rip: s.ripMin, msg: `${base} ${mancate} → scendi a ${fk(k)} kg.`, cl: 'giu' } : ferme(kg, s.ripMin, `${mancate}, ma è il peso più basso: riprova con più recupero.`);
}
/* Elastici: stessa idea a scalini. Dal più spesso a «senza» ogni passo toglie 7–9 kg di aiuto, quindi si cambia una serie alla volta */
function progElastico(s, st, b, quando, nS) {
  const last = st[0], tutte = last.serie.map(x => ({ rip: x.rip, b: x.banda ?? 0 })), H = Math.max(...tutte.map(x => x.b)), top = b.length - 1;
  const nome = k => '«' + (b[k] || '?') + '»', min = l => Math.min(...l.map(x => x.rip));
  const usati = [...new Set(tutte.map(x => x.b))];
  const base = usati.length === 1 ? `Ultima volta (${quando}): ${serieTxt(last.serie, s)} con ${nome(H)}.` : `Ultima volta (${quando}): ${tutte.map(x => x.rip + ' ' + nome(x.b)).join(' · ')}.`;
  const alte = tutte.filter(x => x.b === H), basse = tutte.filter(x => x.b < H);
  const scalino = (n, su, giu, ripSu, msg, cl = 'su') => ({ banda: su, rip: ripSu, ponte: { n, su, giu, ripSu, ripGiu: s.ripMax }, msg: `${base} ${msg}`, cl });
  const tutteA = k => ({ banda: k, rip: s.ripMin, msg: `${base} Scalini finiti → tutte le serie con ${nome(k)}.`, cl: 'su' });
  let k = H, rif = alte;
  if (basse.length) {
    const L = Math.max(...basse.map(x => x.b)), r = min(alte), poche = H === top ? 1 : s.ripMin - 3;   // senza elastico vale anche 1 ripetizione
    if (r >= s.ripMax || (r >= s.ripMin && alte.length + 1 >= nS)) return tutteA(H);
    if (r >= s.ripMin - 1 && alte.length + 1 < nS) return scalino(alte.length + 1, H, L, s.ripMin, `Bene → ora ${alte.length + 1} serie con ${nome(H)}, le altre con ${nome(L)}.`);
    if (r >= poche && min(basse) >= s.ripMin) return scalino(alte.length, H, L, Math.min(s.ripMin, r + 1), `Rifai lo stesso: con ${nome(H)} punta a ${Math.min(s.ripMin, r + 1)}, poi piano piano a ${s.ripMin}.`, '');
    k = L; rif = basse;
  }
  const deficit = rif.reduce((a, x) => a + Math.max(0, s.ripMin - x.rip), 0), minimo = min(rif);
  if (deficit > Math.max(2, rif.length) && k > 0) {
    const n = Math.min(rif.length - 1, rif.filter(x => x.rip >= s.ripMin).length);
    if (n >= 1 || (rif.length > 1 && minimo >= s.ripMin - 3)) return scalino(Math.max(1, n), k, k - 1, s.ripMin, `Ti sono mancate ${deficit} ripetizioni → un passo indietro: ${Math.max(1, n)} serie con ${nome(k)}, le altre con ${nome(k - 1)}.`, 'giu');
    return { banda: k - 1, rip: s.ripMin, msg: `${base} Ti sono mancate ${deficit} ripetizioni → torna a ${nome(k - 1)}, più spesso.`, cl: 'giu' };
  }
  if (minimo >= s.ripMax && tutte.length >= nS) {
    if (k >= top) return { banda: k, rip: minimo + 1, msg: `${base} Tutto senza elastico! Ora aggiungi ripetizioni o fai la discesa lenta (3–5").`, cl: 'su' };
    const prova = st.findIndex(x => x.serie.some(y => (y.banda ?? 0) > k));
    if (prova >= 0 && prova < 3) return { banda: k, rip: s.ripMax, msg: `${base} ${nome(k + 1)} era ancora troppo: resta così e riprovi tra ${3 - prova} ${3 - prova === 1 ? 'volta' : 'volte'}.`, cl: '' };
    const r = k + 1 === top ? Math.max(1, s.ripMin - 3) : s.ripMin - 1;
    return scalino(1, k + 1, k, r, `Completato → solo la prima serie ${k + 1 === top ? 'senza elastico' : 'con ' + nome(k + 1)}, le altre con ${nome(k)}.${k + 1 === top ? ' Anche 1–2 ripetizioni pulite vanno bene.' : ''}`);
  }
  const o = Math.max(s.ripMin, minimo + 1);
  return { banda: k, rip: k >= top ? o : Math.min(s.ripMax, o), msg: `${base} Resta con ${nome(k)} e aggiungi ripetizioni finché non arrivi a ${s.serie}×${s.ripMax}.`, cl: '' };
}

/* il peso della serie i (da 0) e la scritta breve: «1×12,5 + 2×10 kg» */
const di = (sg, v, rip) => sg.banda != null ? { banda: v, rip } : { kg: v, rip };
const serieDelPiano = (sg, i) => sg.ponte ? (i < sg.ponte.n ? di(sg, sg.ponte.su, sg.ponte.ripSu) : di(sg, sg.ponte.giu, sg.ponte.ripGiu)) : di(sg, sg.banda ?? sg.kg, sg.rip);
function bandaTxt(sg, serie) {
  const b = imp().elastici, p = sg.ponte;
  return !p || p.n >= serie ? b[sg.banda] || '' : `${p.n}×${b[p.su] || '?'} + ${serie - p.n}×${b[p.giu] || '?'}`;
}
function caricoTxt(sg, serie) {
  const p = sg.ponte;
  return !p || p.n >= serie ? fk(sg.kg) : `${p.n}×${fk(p.su)} + ${serie - p.n}×${fk(p.giu)}`;
}

/* Cosa fare oggi in base all'ultima volta */
function suggerisci(id, storico = dati.storico) {
  const s = spec(id), st = storiaDi(id, storico), last = st[0];
  const quando = last ? giorniFa(last.data) : '';
  const ov = dati.override[id];
  if (ov && (!last || ov.t > last.data) && (s.tipo === 'kg' || s.tipo === 'elastico'))
    return { kg: ov.kg, banda: ov.banda, rip: s.ripMin, msg: '🧑‍🏫 Consiglio del coach: ' + (ov.motivo || ''), cl: 'su' };
  if (s.tipo === 'kg') {
    if (!last) {
      if (s.partenza) {
        const r = s.partenza.min === s.partenza.max ? fk(s.partenza.min) : fk(s.partenza.min) + '–' + fk(s.partenza.max);
        return { kg: s.partenza.min, msg: `Riparti da ${r} kg${s.partenza.min !== s.partenza.max ? ': inizia con ' + fk(s.partenza.min) : ''} (${s.prima}).`, cl: '' };
      }
      return { kg: s.inizio || 10, msg: `Da provare: scegli un peso con cui fai ${s.ripMin}–${s.ripMax} ripetizioni${s.ripNota ? " " + s.ripNota : ""} e ne avresti ancora 2. Peso di partenza indicativo: ${fk(s.inizio || 10)} kg.`, cl: '' };
    }
    return progressione(Object.assign({ id }, s), st, quando);
  }
  if (s.tipo === 'elastico') {
    const b = imp().elastici;
    if (!last) return { banda: 0, rip: s.ripMin, msg: "Parti con l'elastico più spesso che ti fa fare tutte le ripetizioni con tecnica pulita (va bene anche la macchina assistita).", cl: "" };
    return progElastico(s, st, b, quando, (spec(id, last.giorno) || s).serie);
  }
  if (s.tipo === 'corpo') {
    if (!last) return { rip: s.ripMax, msg: s.tecnica.consiglio, cl: '' };
    const completo = last.serie.length >= s.serie && last.serie.every(x => x.rip >= s.ripMax);
    const base = `Ultima volta (${quando}): ${serieTxt(last.serie, s)}.`;
    return completo
      ? { rip: s.ripMax, msg: `${base} Tutte complete → avvicina un po' i piedi all'aggancio per renderlo più duro.`, cl: 'su' }
      : { rip: s.ripMax, msg: `${base} Stessa inclinazione finché non chiudi ${s.serie}×${s.ripMax}.`, cl: '' };
  }
  if (s.tipo === 'superset') {
    // ogni parte è un esercizio vero con la sua doppia progressione (storico comune con l'esercizio fatto da solo)
    const ps = partiDi(s);
    const parti = ps.map((p, i) => {
      if (p.legacy) return { kg: p.partenza, rip: p.rip, msg: '' };
      const sg = suggerisci(s.parti[i].id, storico);
      return { kg: sg.kg, rip: sg.rip || p.ripMax, ponte: sg.ponte, su: sg.cl === 'su', giu: sg.cl === 'giu', msg: sg.msg };
    });
    const msg = ps.map((p, i) => `${p.nome}: ${parti[i].msg}`).join('  •  ');
    return { parti, msg, cl: parti.some(p => p.su) ? 'su' : parti.some(p => p.giu) ? 'giu' : '' };
  }
  if (s.tipo === 'circuito') {
    return { msg: `${s.serie}–${s.serieMax} giri: ` + s.parti.map(p => p.nome + (p.rip ? ' ×' + p.rip : ' ' + p.secondi + '"')).join(' + ') + `, recupero ${recTxt(s.recupero)}.`, cl: '' };
  }
  return { msg: '', cl: '' };
}
function obiettivoTxt(id, sg) {
  const s = spec(id);
  if (s.tipo === 'kg') return `${s.serie}×${ripTxt(s)} · ${caricoTxt(sg, s.serie)} kg`;
  if (s.tipo === 'elastico') return `${s.serie}×${ripTxt(s)} · ${bandaTxt(sg, s.serie)}`;
  if (s.tipo === 'corpo') return `${s.serie}×${ripTxt(s)}`;
  if (s.tipo === 'superset') return `${s.serie} giri · ${caricoTxt(sg.parti[0], s.serie)} / ${caricoTxt(sg.parti[1], s.serie)} kg`;
  if (s.tipo === 'circuito') return `${s.serie}–${s.serieMax} giri`;
  return '';
}
function dischi(kg, s) {
  if (s.attrezzo === 'cavo') { const p = scalaCavi(s).find(x => Math.abs(x.kg - kg) < 0.01); return p && p.extra ? `pacco ${fk(p.pacco)} + dischetto ${fk(p.extra)}` : ''; }
  if (!s.carico) return '';
  const barra = pesoBarra(s), sc = scalaDi(s);
  if (sc) {
    const p = sc.find(x => Math.abs(x.kg - kg) < 0.01), nome = `${BARRE[s.carico][1]} ${fk(barra)}`;
    return !p ? '' : p.d.length ? `per lato ${p.d.map(fk).join(' + ')} (${nome})` : `solo ${nome}`;
  }
  let lato = (kg - barra) / 2;
  if (lato <= 0) return '';
  const minimo = (+imp().saltoBilanciere || 2.5) / 2 - 0.001;
  const pezzi = [], dischiDisp = [20, 15, 10, 5, 2.5, 1.25].filter(d => d >= minimo);
  for (const d of dischiDisp) while (lato >= d - 0.001) { pezzi.push(d); lato -= d; }
  const resto = lato > 0.01 ? ' (circa)' : '';
  return `per lato ${pezzi.map(fk).join(' + ')}${resto} (${s.carico === 'trapbar' ? 'trap bar' : 'bilanciere'} ${fk(barra)})`;
}
function avvicinamento(kg, s) {
  const barra = pesoBarra(s);
  if (kg - barra < 10) return `1 serie leggera ×8 prima di partire.`;
  const passi = [[barra, 8], [pesoMontabile(s, kg * 0.5), 5], [pesoMontabile(s, kg * 0.75), 3]]
    .filter(([k], i, a) => k >= barra && k < kg && (i === 0 || k > a[i - 1][0]));
  return passi.map(([k, r]) => `${fk(k)} kg ×${r}`).join(' · ');
}

/* ================= SUONI, VOCE, SCHERMO ACCESO ================= */
let audio = null;
function sblocca() {
  if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* niente audio */ } }
  if (audio && audio.state === 'suspended') audio.resume();
}
function bip(freq = 880, dur = 0.12, vol = 0.25) {
  if (!imp().suono || !audio) return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = freq; o.type = 'sine';
  g.gain.setValueAtTime(vol, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
  o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
}
function vibra(p) { if (imp().vibrazione && navigator.vibrate) navigator.vibrate(p); }
function parla(t) {
  if (!imp().voce || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
let wakeLock = null;
async function schermoAcceso(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { /* non supportato */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { schermoAcceso(!!S()); tick(true); } });

/* ================= NAVIGAZIONE ================= */
let vista = { nome: S() ? 'allenamento' : 'home' };
function vai(nome, extra = {}) {
  vista = Object.assign({ nome }, extra);
  history.pushState({ v: 1 }, '');
  render(); window.scrollTo(0, 0);
}
history.replaceState({ v: 0 }, '');
history.pushState({ v: 1 }, '');
window.addEventListener('popstate', () => {
  if (FESTE.aperta()) { history.pushState({ v: 1 }, ''); return FESTE.chiudi(); }
  const foglioAperto = !$('#foglio').classList.contains('nascosto');
  if (vista.nome === 'home' && !foglioAperto) { history.back(); return; } // esce dall'app
  history.pushState({ v: 1 }, '');
  if (foglioAperto) return chiudiFoglio();
  if (vista.nome === 'allenamento') return menuAllenamento();
  const padre = { guidaEs: 'guida', dettaglio: 'storico', anteprima: 'home', storico: 'stats' }[vista.nome] || 'home';
  vista = { nome: padre, giorno: vista.giorno }; render();
});

function apriFoglio(html) {
  const f = $('#foglio');
  f.innerHTML = `<div class="dentro"><div class="maniglia"></div>${html}</div>`;
  f.classList.remove('nascosto');
  ANIM.avvia();
}
function chiudiFoglio() { $('#foglio').classList.add('nascosto'); $('#foglio').innerHTML = ''; }
$('#foglio').addEventListener('click', e => { if (e.target.id === 'foglio') chiudiFoglio(); });
let timerAvviso;
function avviso(testo, azione) {
  const a = $('#avviso');
  a.innerHTML = esc(testo) + (azione ? `<button data-a="${azione.a}">${esc(azione.testo)}</button>` : '');
  a.classList.remove('nascosto');
  clearTimeout(timerAvviso);
  timerAvviso = setTimeout(() => a.classList.add('nascosto'), azione ? 12000 : 2600);
}

/* ================= RENDER ================= */
function render() {
  const app = $('#app');
  const v = vista.nome;
  let html = '';
  if (v === 'home') html = vHome();
  else if (v === 'anteprima') html = vAnteprima(vista.giorno);
  else if (v === 'allenamento') html = vAllenamento();
  else if (v === 'storico') html = vStorico();
  else if (v === 'dettaglio') html = vDettaglio(vista.id);
  else if (v === 'guida') html = vGuida();
  else if (v === 'guidaEs') html = vGuidaEs(vista.id);
  else if (v === 'impostazioni') html = vImpostazioni();
  else if (v === 'stats') html = vStats();
  else if (v === 'progressi') html = vProgressi();
  const conNav = ['home', 'storico', 'stats', 'guida', 'impostazioni', 'progressi'].includes(v);
  app.innerHTML = html + (conNav ? navbar(v) : '');
  tick(true);
  ANIM.avvia(); ANIM.inquadra(); guardaStemmi();
  if (v === 'home' && ultimoGrado) setTimeout(() => { if (vista.nome === 'home') FESTE.controlla(ultimoGrado); }, 600);
}
const ICONE = {
  campanella: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  progressi: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v1.5A3.5 3.5 0 0 1 16.5 10M7 5H4v1.5A3.5 3.5 0 0 0 7.5 10"/>',
  stats: '<path d="M3 21h18M6 17v-5M11 17V7M16 17v-8M21 17V4"/>',
  guida: '<path d="M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"/>',
  impostazioni: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'
};
const icona = (n, cl = '') => `<svg class="ico ${cl}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONE[n]}</svg>`;
function navbar(attivo) {
  if (attivo === 'storico') attivo = 'stats';
  const b = (n, t) => `<button data-a="nav" data-v="${n}" class="${attivo === n ? 'attivo' : ''}">${icona(n)}<span>${t}</span></button>`;
  return `<nav class="navbar">${b('home', 'Oggi')}${b('progressi', 'Progressi')}${b('stats', 'Statistiche')}${b('guida', 'Esercizi')}${b('impostazioni', 'Altro')}</nav>`;
}
function segmentoStats(attivo) {
  return `<div class="testata"><h1>Statistiche</h1></div><div class="segmento"><button data-a="nav" data-v="stats" class="${attivo === 'stats' ? 'attivo' : ''}">📊 Grafici</button><button data-a="nav" data-v="storico" class="${attivo === 'storico' ? 'attivo' : ''}">📅 Storico</button></div>`;
}

/* ---------- HOME ---------- */
const programma = () => dati.programmi[dati.programmi.length - 1].n;
const rotazione = () => SCHEDA.programmi[programma()].rotazione;
function prossimoGiorno() {
  // un allenamento con meno di 6 serie non vale come giorno fatto: la volta dopo tocca ancora a lui
  const rot = rotazione(), fatti = dati.storico.filter(r => /^[UL]/.test(r.giorno) && serieFatte(r) >= 6).sort((a, b) => b.inizio - a.inizio), ultimo = fatti[0];
  if (!ultimo) return rot[0];
  const lower = g => g[0] === 'L', i = rot.indexOf(ultimo.giorno);
  if (rot.filter(lower).length === 1) {
    // un solo Lower: tocca al giorno fatto meno di recente (un giorno saltato non si perde); L1 e L2 valgono come Lower
    const quando = g => { const r = fatti.find(x => lower(g) ? lower(x.giorno) : x.giorno === g); return r ? r.inizio : 0; };
    const dopo = rot.map((_, k) => rot[((i < 0 ? rot.findIndex(lower) : i) + 1 + k) % rot.length]);
    return dopo.reduce((a, g) => quando(g) < quando(a) ? g : a);
  }
  if (i >= 0) return rot[(i + 1) % rot.length];
  // l'ultimo è il Lower unico della scheda a 3 giorni: adesso l'Upper che non hai fatto prima
  const up = fatti.find(r => !lower(r.giorno));
  return up && up.giorno === 'U1' ? 'U2' : 'U1';
}
/* Cambio della scheda: conta la data, così le settimane passate restano giudicate con la scheda di allora */
function cambiaProgramma(n) {
  const ora = Date.now(), p = dati.programmi.filter(x => x.da === 0 || giornoMs(x.da) !== giornoMs(ora));
  if (!p.length) p.push({ da: 0, n }); else if (p[p.length - 1].n !== n) p.push({ da: ora, n });
  dati.programmi = p; delete dati.quartoRimandato;
}
const chiusaOra = () => GRADO.settChiusa(dati, inizioSettimana());
/* Continuità presa: 6 delle ultime 8 settimane finite (con questa scheda, senza le chiusure) con 3+ allenamenti → si propone il quarto giorno */
function propostaQuarto() {
  if (programma() !== 3 || (dati.quartoRimandato && Date.now() - dati.quartoRimandato < 28 * 86400000)) return false;
  const da = Math.max(msGiornoZero(), dati.programmi[dati.programmi.length - 1].da), buone = [];
  for (let l = inizioSett(inizioSettimana() - 43200000); l >= inizioSett(da) && buone.length < 8; l = inizioSett(l - 43200000)) {
    const fine = inizioSett(l + 8 * 86400000), gg = new Set(dati.storico.filter(r => r.inizio >= l && r.inizio < fine && serieFatte(r) >= 6).map(r => giornoMs(r.inizio)));
    if (gg.size >= 3 || !GRADO.settChiusa(dati, l)) buone.push(gg.size >= 3);
  }
  return buone.filter(Boolean).length >= 6;
}
function vHome() {
  const g = prossimoGiorno(), G = SCHEDA.giorni[g];
  const sett = dati.storico.filter(r => r.inizio >= inizioSettimana()).length;
  const ultimo = dati.storico[0];
  const oggi = new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  let h = `<div class="testata"><div class="cresci"><div class="sopratitolo">${esc(oggi)}</div><h1>Coach Palestra</h1></div><button class="pill" data-a="ricarica-app" title="Ricarica i file dell'app">v${VERSIONE_APP} ↻</button>${bottoneCampanella()}</div>`;
  if (typeof cartaHomeGrado === 'function') h += cartaHomeGrado();
  h += promemoria();
  if (S()) {
    const s = S();
    h += `<div class="carta eroe"><div class="etichetta">Allenamento in corso</div>
      <div class="riga" style="margin-top:8px">${badge(s.giorno, 'grande')}<div class="cresci"><div class="titolo">${esc(nomeGiorno(s.giorno))}</div>
      <div class="tenue">iniziato alle ${new Date(s.inizio).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}</div></div></div>
      <button class="btn primario enorme" style="margin-top:16px" data-a="riprendi">▶ Riprendi</button></div>`;
  } else {
    if (propostaQuarto()) h += `<div class="carta bordo-blu"><b>Hai preso continuità</b><div class="tenue piccolo" style="margin-top:4px">6 delle ultime 8 settimane con 3 allenamenti. Vuoi rimettere il secondo Lower e passare a 4 giorni?</div>
      <div class="riga" style="margin-top:10px"><button class="btn primario stretto" style="margin-top:0" data-a="programma" data-n="4">Passa a 4 giorni</button><button class="btn stretto" style="margin-top:0" data-a="quarto-no">Resto a 3</button></div></div>`;
    h += `<div class="carta eroe"><div class="etichetta">${chiusaOra() ? 'Alla riapertura tocca a' : 'Oggi tocca a'}</div>
      <div class="riga" style="margin-top:8px">${badge(g, 'grande')}
      <div class="cresci"><div class="titolo">${esc(G.nome)}</div><div class="tenue">${esc(sottoGiorno(g))}</div><div class="tenue piccolo">${G.esercizi.length} esercizi · circa ${minutiGiorno(g)} min</div></div></div>
      <button class="btn primario enorme" style="margin-top:16px" data-a="anteprima" data-g="${g}">Inizia ${esc(G.nome)}</button></div>`;
  }
  h += `<div class="stat-riga">
    <div class="stat"><b class="num">${sett}<small class="tenue">/${GRADO.obiettivoSett(dati, inizioSettimana())}</small></b><small>${chiusaOra() ? 'settimana di chiusura' : 'questa settimana'}</small></div>
    <div class="stat"><b class="num">${dati.storico.filter(r => r.inizio >= msGiornoZero()).length}</b><small>allenamenti<br>dal giorno zero</small></div>
    <div class="stat"><b>${ultimo ? giorniFa(ultimo.inizio) : '–'}</b><small>ultimo<br>allenamento</small></div></div>`;
  const nS = daSvelare().length, nT = Object.keys(dati.traguardi).length - nS;
  if (nS) h += `<button class="carta sblocca-carte tocca" data-a="svela"><span class="mazzo">${'<i></i>'.repeat(Math.min(3, nS))}</span><span class="cresci"><b>Sblocca ${nS === 1 ? 'il traguardo' : nS + ' traguardi'}</b><br><span class="piccolo">Tocca per scoprire ${nS === 1 ? 'la carta' : 'le carte'}</span></span><span class="freccia">›</span></button>`;
  if (typeof TRAGUARDI !== 'undefined') h += `<button class="carta riga tocca" data-a="nav" data-v="progressi"><span class="trag-ico">${typeof medagliaTraguardo === 'function' ? medagliaTraguardo('leggendario', true, 34) : ''}</span><span class="cresci"><b>${nT} traguardi sbloccati</b><br><span class="tenue piccolo">${esc(prossimoTraguardoTxt())}</span></span><span class="freccia">›</span></button>`;
  // note del coach ed export della settimana: ora stanno nella campanella in alto
  if (primeSettimane()) h += `<div class="banner">🔰 <b>Prime 2 settimane:</b> chiudi ogni serie con 2–3 ripetizioni ancora in canna.</div>`;
  h += `<h3 class="etichetta sezione">Oppure scegli il giorno</h3><div class="giorni-lista">`;
  for (const k of rotazione()) {
    const ul = dati.storico.find(r => r.giorno === k);
    h += `<button class="carta riga tocca" data-a="anteprima" data-g="${k}">${badge(k)}
      <span class="cresci"><b>${esc(SCHEDA.giorni[k].nome)}</b> <span class="tenue piccolo">· ${esc(sottoGiorno(k))}</span><br><span class="tenue piccolo">${ul ? 'ultima volta ' + giorniFa(ul.inizio) : 'mai fatto'}</span></span><span class="freccia">›</span></button>`;
  }
  return h + '</div>';
}

/* ---------- PESO, MISURE E PROMEMORIA ---------- */
const CIRC = ['vita', 'collo', 'spalle', 'petto', 'braccio', 'coscia'];
const MISURE_INFO = {
  peso: ['Peso', 'kg', 'La mattina appena alzato, dopo il bagno, prima di mangiare e bere. Sempre la stessa bilancia, su un pavimento duro, senza vestiti o in intimo.'],
  vita: ['Vita all\'ombelico', 'cm', 'In piedi, metro orizzontale all\'altezza dell\'ombelico. Pancia rilassata (non tirarla in dentro): misura alla fine di un respiro normale.'],
  collo: ['Collo', 'cm', 'Subito sotto il pomo d\'Adamo, sguardo dritto e spalle rilassate. Il metro scende un po\' verso davanti, come una cravatta.'],
  spalle: ['Spalle', 'cm', 'Il giro più largo delle spalle, sopra i muscoli delle spalle, braccia rilassate lungo i fianchi. Metro orizzontale; davanti allo specchio o con un aiuto.'],
  petto: ['Petto', 'cm', 'All\'altezza dei capezzoli, sotto le ascelle, braccia giù. Misura alla fine di un respiro normale, senza gonfiare il petto.'],
  braccio: ['Braccio contratto', 'cm', 'Sempre lo stesso braccio (es. il destro). Gomito piegato, bicipite contratto forte: misura nel punto più grosso.'],
  coscia: ['Coscia', 'cm', 'Sempre la stessa (es. la destra). In piedi con il peso su tutte e due le gambe: nel punto più largo, appena sotto il gluteo.']
};
function giornoMs(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
function isoGiorno(t) { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function msGiornoZero() { const t = new Date((imp().giornoZero || '2026-12-21') + 'T00:00:00').getTime(); return isNaN(t) ? Date.now() : t; }
/* % di grasso stimata, formula della Marina USA (uomini, cm). Errore tipico ±3%: conta l'andamento, non il numero preciso. */
function grassoMarina(vita, collo, altezza) {
  if (!(vita > collo && collo > 0 && altezza > 0)) return null;
  return 495 / (1.0324 - 0.19077 * Math.log10(vita - collo) + 0.15456 * Math.log10(altezza)) - 450;
}
/* Le misure prese in due giorni vicini (anche parziali) diventano una misura sola */
function misureUnite(lista = dati.misure) {
  const out = [];
  for (const m of lista.slice().sort((a, b) => a.t - b.t)) {
    const u = out[out.length - 1];
    if (u && m.t - u.t0 <= 2.5 * 86400000) { for (const k of CIRC) if (m[k] != null) u[k] = m[k]; u.t = m.t; }
    else { const n = { t0: m.t, t: m.t }; for (const k of CIRC) n[k] = m[k] ?? null; out.push(n); }
  }
  return out;
}
/* ---------- PROMEMORIA E CAMPANELLA ----------
   Tutti i promemoria stanno nella campanella in alto a destra della Home. In Home resta solo «peso e circonferenze», e solo il lunedì.
   Il «!» rosso c'è quando un promemoria attivo non è ancora stato visto (aprendo la campanella diventano «visti»).
   Chiavi: misure = una al giorno (lun–mer, finché non le segni), foto = una a settimana, export = una per ogni export scaduto, note del coach = una per analisi.
   Visti ma non ancora fatti: la campanella mostra il numero in grigio, senza «!». Niente da fare: nessun segno. */
const SETT_MS = 7 * 86400000;
function settimanaN() { return Math.round((inizioSettimana() - inizioSett(msGiornoZero())) / SETT_MS); }
function lunediN(j) { const d = new Date(inizioSett(msGiornoZero())); d.setDate(d.getDate() + 7 * j); return d.getTime(); }
function statoMisure() {
  const dow = new Date().getDay(), s0 = inizioSettimana(), k = settimanaN();
  const pesoFatto = dati.pesate.some(p => p.t >= s0);
  const circDue = k >= 0 && k % 2 === 0, circFatte = dati.misure.some(m => m.t >= s0 && CIRC.some(c => m[c] != null));
  const conCirc = circDue && !circFatte;
  return { dow, k, pesoFatto, circDue, circFatte, conCirc, attivo: dow >= 1 && dow <= 3 && (!pesoFatto || conCirc) };
}
function cartaMisure() {
  const m = statoMisure(); if (!m.attivo) return '';
  const cosa = !m.pesoFatto && m.conCirc ? 'peso e circonferenze' : m.conCirc ? 'circonferenze' : 'pesati';
  return `<button class="carta promemoria tocca" data-a="misure"><div class="riga"><span class="icona-tondo">${m.conCirc ? '📏' : '⚖️'}</span><span class="cresci">
    <span class="etichetta">${m.dow === 1 ? 'Lunedì mattina' : 'Da fare questa settimana'}</span><br><b class="grande">${m.dow === 1 ? 'Oggi: ' + cosa : cosa[0].toUpperCase() + cosa.slice(1)}</b></span><span class="freccia">›</span></div>
    <div class="tenue piccolo" style="margin-top:6px">Appena alzato, dopo il bagno, prima di mangiare e bere.${m.conCirc ? ' Metro aderente alla pelle ma senza stringere.' : ''}</div></button>`;
}
function fotoDue() { const k = settimanaN(); return k >= 0 && k % 4 === 0 && !dati.fotoFatte[inizioSettimana()]; }
function exportDue() { return dati.storico.length > 0 && (!dati.ultimoExport || Date.now() - dati.ultimoExport > SETT_MS); }
/* elenco dei promemoria attivi: { chiave, html } */
function promemoriaAttivi() {
  const out = [];
  const m = statoMisure();
  if (m.attivo) out.push({ chiave: 'misure:' + isoGiorno(Date.now()), html: cartaMisure() });
  if (fotoDue()) out.push({ chiave: 'foto:' + isoGiorno(inizioSettimana()), html: `<div class="carta promemoria foto"><div class="riga"><span class="icona-tondo">📸</span><span class="cresci"><span class="etichetta">Ogni 4 settimane</span><br><b class="grande">Foto del fisico</b></span></div>
      <details class="piccolo"><summary class="link">Come farle bene</summary><ul class="elenco-stretto"><li>Stessa luce e stesso posto ogni volta (meglio luce dall'alto o di fronte, non di lato).</li><li>La mattina, prima di mangiare, in costume o intimo.</li><li>3 pose rilassate: davanti, di lato, di schiena. Telefono all'altezza del petto, stessa distanza.</li><li>Le foto restano sul tuo telefono: l'app non le salva.</li></ul></details>
      <button class="btn stretto" style="margin-top:8px" data-a="foto-fatte">✓ Fatte</button></div>` });
  for (const a of dati.analisi.filter(x => !x.letta)) out.push({ chiave: 'analisi:' + a.id, html: `<button class="carta riga tocca bordo-blu" data-a="analisi-letta" data-id="${esc(a.id)}"><span class="icona-tondo">🧑‍🏫</span><span class="cresci"><b>Nuove note dal coach</b><br><span class="tenue piccolo">${esc(a.titolo || '')}</span></span><span class="freccia">›</span></button>` });
  if (exportDue()) out.push({ chiave: 'export:' + (dati.ultimoExport || 0), html: `<div class="banner blu riga"><span class="cresci">📤 <b>Export della settimana</b><br>Salvalo su Drive e chiedi a Claude l'analisi.</span><button class="btn primario stretto" data-a="esporta">Esporta</button></div>` });
  return out;
}
/* in Home: solo «peso e circonferenze», solo il lunedì (la foto del fisico mai) */
function promemoria() { return new Date().getDay() === 1 ? cartaMisure() : ''; }
function bottoneCampanella() {
  const att = promemoriaAttivi(), viste = dati.promViste || [];
  const nuovi = att.filter(p => !viste.includes(p.chiave)).length;
  const segno = nuovi ? `<span class="camp-punto">!</span>` : att.length ? `<span class="camp-num">${att.length}</span>` : '';
  return `<button class="camp-btn${nuovi ? ' nuovo' : ''}" data-a="campanella" aria-label="Promemoria${att.length ? ': ' + att.length + (nuovi ? ', ' + nuovi + ' nuovi' : '') : ''}">${icona('campanella')}${segno}</button>`;
}
/* cosa arriva nei prossimi giorni (solo informazione, nessun «!») */
function prossimiPromemoria() {
  const m = statoMisure(), k = m.k, gg = t => new Date(t).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' });
  const out = [];
  const lunPeso = m.pesoFatto || m.dow === 0 || m.dow > 3 ? lunediN(k + 1) : null;
  if (lunPeso) out.push(['⚖️', 'Pesati', gg(lunPeso)]);
  let jc = (m.circDue && !m.circFatte && m.dow >= 1 && m.dow <= 3) ? null : k + 1; if (jc !== null) { while (jc % 2) jc++; out.push(['📏', 'Circonferenze', gg(lunediN(Math.max(jc, 0)))]); }
  let jf = fotoDue() ? null : k + 1; if (jf !== null) { jf = Math.max(jf, 0); while (jf % 4) jf++; out.push(['📸', 'Foto del fisico', gg(lunediN(jf))]); }
  if (!exportDue() && dati.ultimoExport) out.push(['📤', 'Export per l\'analisi', gg(dati.ultimoExport + SETT_MS)]);
  return out;
}
function foglioCampanella() {
  const att = promemoriaAttivi();
  dati.promViste = [...new Set([...(dati.promViste || []), ...att.map(p => p.chiave)])].slice(-60);
  salva();
  const pross = prossimiPromemoria();
  apriFoglio(`<div class="campanella"><h2 style="margin:4px 0 2px">🔔 Promemoria</h2>
    ${att.length ? `<div class="tenue piccolo" style="margin-bottom:8px">${att.length === 1 ? 'Una cosa da fare' : att.length + ' cose da fare'}</div>${att.map(p => p.html).join('')}`
      : `<div class="camp-vuota"><div style="font-size:40px">✅</div><b class="camp-tit">Niente da fare</b><div class="tenue piccolo">Quando c'è qualcosa (peso, misure, foto, export, note del coach) qui compare un <b>!</b> rosso.</div></div>`}
    ${pross.length ? `<h3 class="etichetta" style="margin-top:16px">In arrivo</h3>${pross.map(([ic, t, q]) => `<div class="voce"><span>${ic} ${esc(t)}</span><span class="tenue piccolo">${esc(q)}</span></div>`).join('')}` : ''}
    <button class="btn" style="margin-top:14px" data-a="chiudi">Chiudi</button></div>`);
  if (vista.nome === 'home') render();
}
/* se la campanella è aperta, la ridisegna (dopo «foto fatte», un export…) */
function aggiornaCampanella() { if ($('#foglio .campanella')) foglioCampanella(); }
function foglioMisure() {
  const oggi = isoGiorno(Date.now());
  const ultima = {};
  for (const m of dati.misure.slice().sort((a, b) => a.t - b.t)) for (const c of CIRC) if (m[c] != null) ultima[c] = m[c];
  const campo = (k, v) => { const [n, u, come] = MISURE_INFO[k]; return `<div class="misura"><label for="m-${k}"><b>${n}</b> <span class="tenue piccolo">${u}${v != null ? ' · ultima ' + fk(v) : ''}</span></label>
    <input type="text" inputmode="decimal" autocomplete="off" id="m-${k}" placeholder="–"><details><summary>Come si misura</summary><div class="piccolo">${esc(come)}</div></details></div>`; };
  const recenti = [...dati.pesate.map(p => ({ t: p.t, txt: fk(p.kg) + ' kg', tipo: 'p' })), ...dati.misure.map(m => ({ t: m.t, txt: CIRC.filter(c => m[c] != null).map(c => MISURE_INFO[c][0].split(' ')[0].toLowerCase() + ' ' + fk(m[c])).join(' · '), tipo: 'm' }))]
    .sort((a, b) => b.t - a.t).slice(0, 8);
  apriFoglio(`<h2 style="margin:4px 0 2px">⚖️ Peso e misure</h2><div class="tenue piccolo">Va bene anche solo una parte: puoi completare dopo, lo stesso giorno o il giorno dopo.</div>
    <div class="misura"><label for="m-data"><b>Data</b></label><input type="date" id="m-data" value="${oggi}" max="${oggi}"></div>
    ${campo('peso', dati.profilo.peso)}
    <div class="banner blu piccolo">📏 Regole per tutte le circonferenze: sulla pelle, metro aderente ma senza stringere (non deve lasciare il segno), orizzontale, la mattina a digiuno. Misura 2 volte: se cambia più di mezzo centimetro, misura una terza.</div>
    ${CIRC.map(c => campo(c, ultima[c])).join('')}
    <button class="btn primario" style="margin-top:12px" data-a="salva-misure">Salva</button><button class="btn" data-a="chiudi">Annulla</button>
    ${recenti.length ? `<h3 class="etichetta" style="margin-top:18px">Ultime voci</h3>${recenti.map(r => `<div class="voce"><span><b>${dataTxt(r.t)}</b> ${esc(r.txt)}</span><button class="link" data-a="elimina-misura" data-tipo="${r.tipo}" data-t="${r.t}">togli</button></div>`).join('')}` : ''}`);
}
function prossimoTraguardoTxt() {
  try {
    const p = TRAGUARDI.vicino(dati);
    return p ? `Il prossimo: ${p.nome} (${p.txt})` : 'Guarda i tuoi traguardi';
  } catch (e) { return 'Guarda i tuoi traguardi'; }
}

/* ---------- ANTEPRIMA ---------- */
function ultimaBreve(id) {
  const st = storiaDi(id)[0], s = spec(id);
  if (!st) return '';
  const se = st.serie;
  if (s.tipo === 'kg' && se.every(x => x.kg === se[0].kg)) return `${fk(se[0].kg)} kg × ${se.map(x => x.rip).join(' · ')}`;
  return serieTxt(se, s);
}
const secSerie = s => (s.tipo === 'superset' ? 90 : 45) + (s.recupero || 60);
/* Quanto ci metti davvero rispetto alla stima (serie + recuperi + 15'): mediana degli ultimi 8 allenamenti dal giorno zero.
   Fuori quelli con poche serie e quelli lasciati aperti (più di 2,2 volte la stima) */
function ritmoVero() {
  const q = [];
  for (const r of dati.storico) {
    if (q.length >= 8 || r.inizio < msGiornoZero()) break;
    if (serieFatte(r) < 10) continue;
    const sec = Object.entries(r.esercizi).reduce((a, [id, e]) => { const s = spec(id); return a + (s ? e.serie.length * secSerie(s) : 0); }, 900);
    const k = (r.fine - r.inizio) / 1000 / sec;
    if (k >= 0.5 && k <= 2.2) q.push(k);
  }
  if (!q.length) return null;
  q.sort((a, b) => a - b);
  return (q[(q.length - 1) >> 1] + q[q.length >> 1]) / 2;
}
function minutiGiorno(g) {
  const sec = SCHEDA.giorni[g].esercizi.reduce((a, id) => { const s = specG(id, g); return a + s.serie * secSerie(s); }, 900);
  return Math.round(sec * (ritmoVero() || 1) / 300) * 5;
}
function vAnteprima(g) {
  const G = SCHEDA.giorni[g];
  const serieTot = G.esercizi.reduce((a, id) => a + specG(id, g).serie, 0);
  const gruppi = [...new Set(G.esercizi.map(id => (SCHEDA.dettagli[id] || {}).gruppo).filter(Boolean))];
  const ul = dati.storico.find(r => r.giorno === g);
  let h = `<div class="testata"><button class="indietro" data-a="nav" data-v="home">‹</button><h1>${esc(nomeGiorno(g))}</h1></div>
    <div class="ant-hero">${badge(g, 'grande')}<div class="cresci">
      <div class="titolo">${esc(sottoGiorno(g))}</div>
      <div class="tenue piccolo">${G.esercizi.length} esercizi · ${serieTot} serie · circa ${minutiGiorno(g)} min${ritmoVero() ? ' al tuo ritmo' : ''}</div>
      <div class="tenue piccolo">${ul ? 'ultima volta ' + giorniFa(ul.inizio) : 'prima volta'}</div></div></div>
    <div class="chip-riga ant-gruppi">${gruppi.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>
    ${rientro(g) ? `<div class="banner">🔰 <b>Rientro:</b> le gambe sono ferme da un po', oggi ${rientro(g)} serie per esercizio. Dalla prossima volta tutte.</div>` : ''}
    <div class="spiega">🪜 <b>Doppia progressione:</b> stesso peso finché non fai il massimo in tutte le serie, poi sali. Se il salto è grande (cavi, manubri) si sale a scalini: 1 serie al peso nuovo, poi 2, poi tutte.</div>
    <div class="ant-es risc"><div class="ant-foto">🔥</div><div class="cresci"><b>Riscaldamento</b><div class="tenue piccolo">8–10' cardio + 5' mobilità</div></div></div>`;
  G.esercizi.forEach((id, i) => {
    const s = specG(id, g), sg = suggerisci(id), det = SCHEDA.dettagli[id] || {};
    const foto = det.anim && det.anim.length ? ANIM.foto(det.anim[0]) : '';
    const coach = dati.modifiche[id] ? ' <small>🧑‍🏫</small>' : '';
    const serieRip = s.tipo === 'circuito' ? `${s.serie}–${s.serieMax} giri` : s.tipo === 'superset' ? `${s.serie} giri × ${ripTxt(Object.assign({}, partiDi(s)[0], { ripNota: '' }))}` : `${s.serie} × ${s.ripMin === s.ripMax ? s.ripMin : s.ripMin + '–' + s.ripMax}`;
    const carico = s.tipo === 'kg' ? `${caricoTxt(sg, s.serie)} kg` : s.tipo === 'elastico' ? bandaTxt(sg, s.serie) : s.tipo === 'superset' ? `${caricoTxt(sg.parti[0], s.serie)} / ${caricoTxt(sg.parti[1], s.serie)} kg` : '';
    const freccia = sg.cl === 'su' ? '<span class="su">⬆</span>' : sg.cl === 'giu' ? '<span class="giu">⬇</span>' : '';
    const ultima = ultimaBreve(id);
    const sotto = s.tipo === 'superset' ? partiDi(s).map(p => p.nome).join(' + ') : '';
    h += `<button class="ant-es" data-a="anteprima-es" data-id="${id}">
      <div class="ant-foto">${foto}</div>
      <div class="cresci"><div class="ant-nome"><span class="ant-n">${i + 1}</span>${esc(s.nome)}${s.nuovo ? '<span class="nuovo">NUOVO</span>' : ''}</div>
        ${sotto ? `<div class="tenue piccolo">${esc(sotto)}</div>` : ''}
        <div class="ant-pill"><span>${serieRip}${s.ripNota ? ' <small>' + esc(s.ripNota) + '</small>' : ''}${coach}</span>${carico ? `<span class="carico">${esc(carico)} ${freccia}</span>` : ''}</div>
        <div class="tenue piccolo">⏱ ${recTxt(s.recupero)}${ultima ? ' · ultima: ' + esc(ultima) : ''}</div></div>
      <span class="freccia">›</span></button>`;
  });
  h += `<div class="tenue piccolo" style="text-align:center;margin:6px 0 96px">Tocca un esercizio per vedere come si fa e cosa NON fare.</div>`;
  if (S()) h += `<div class="banner">C'è già un allenamento in corso (${esc(nomeGiorno(S().giorno))}). Iniziandone uno nuovo, quello viene chiuso e salvato.</div>`;
  h += `<div class="ant-via"><button class="btn primario enorme" data-a="inizia" data-g="${g}">▶ Inizia allenamento</button></div>`;
  return h;
}

/* ---------- ALLENAMENTO ---------- */
function nuovaSessione(g) {
  const es = {}, maxSerie = rientro(g);
  for (const id of SCHEDA.giorni[g].esercizi) es[id] = { serie: [], stato: 'da fare', alt: null, dolore: false, input: null, parte: 0, extra: 0 };
  dati.sessione = { giorno: g, inizio: Date.now(), fase: 'riscaldamento', idx: 0, ordine: [...SCHEDA.giorni[g].esercizi], es, riposo: null, risc: { fine: null, spunte: [] }, timer: null };
  if (maxSerie) dati.sessione.maxSerie = maxSerie;
  salva();
}
function idAttuale() { const s = S(); return s.ordine[s.idx]; }
function idEff(id) { return S().es[id].alt || id; }
function serieTot(id) { const s = specS(idEff(id)); return s.serie + (S().es[id].extra || 0); }
function inputDi(id) {
  const e = S().es[id];
  if (!e.input) {
    const sg = suggerisci(idEff(id)), s = specS(idEff(id));
    if (s.tipo === 'kg') e.input = { kg: sg.kg, rip: sg.rip || s.ripMax };
    else if (s.tipo === 'elastico') e.input = { banda: sg.banda, rip: sg.rip || s.ripMax };
    else if (s.tipo === 'corpo') e.input = { rip: s.ripMax };
    else if (s.tipo === 'superset') e.input = { parti: sg.parti.map(p => ({ kg: p.kg, rip: p.rip })) };
    else e.input = {};
  }
  return e.input;
}

function barraAll() {
  const s = S();
  const pun = s.ordine.map((id, i) => {
    const st = s.es[id].stato;
    return `<i class="${st === 'fatto' ? 'fatto' : (s.fase !== 'riscaldamento' && i === s.idx) ? 'ora' : ''}"></i>`;
  }).join('');
  return `<div class="barra-all"><button class="icona-btn" data-a="menu">☰</button>
    <div class="cresci"><b>${esc(nomeGiorno(s.giorno))}</b> <span class="cronometro num">· <span data-crono></span></span></div>
    <button class="icona-btn" data-a="elenco">📋</button></div><div class="puntini">${pun}</div>`;
}

function vAllenamento() {
  const s = S();
  if (!s) { vista = { nome: 'home' }; return vHome(); }
  if (s.fase === 'riscaldamento') return barraAll() + vRiscaldamento();
  if (s.fase === 'riposo') return barraAll() + vRiposo();
  if (s.fase === 'fine') return vFine();
  return barraAll() + vEsercizio();
}

function vRiscaldamento() {
  const s = S(), G = SCHEDA.giorni[s.giorno];
  const lista = G.mobilita.map((t, i) => `<button class="riga" data-a="spunta" data-i="${i}" style="width:100%;text-align:left;padding:10px 0;border-bottom:1px solid var(--linea)">
    <span class="lettera" style="width:30px;height:30px;font-size:16px;${s.risc.spunte.includes(i) ? '' : 'background:var(--carta2);color:var(--tenue)'}">${s.risc.spunte.includes(i) ? '✓' : i + 1}</span>
    <span class="cresci">${esc(t)}</span></button>`).join('');
  return `<div class="es-nome">🔥 Riscaldamento</div><div class="tenue">10' di cardio + 5' di mobilità</div>
    <div class="carta" style="text-align:center">
      <div class="etichetta">Timer cardio</div>
      <div class="num" style="font-size:56px;font-weight:800" data-risc>${s.risc.fine ? '' : '10:00'}</div>
      <div class="btn-riga">${s.risc.fine
        ? `<button class="btn" data-a="risc-stop">⏹ Ferma</button>`
        : `<button class="btn primario" data-a="risc-via" data-min="10">▶ 10' cardio</button><button class="btn" data-a="risc-via" data-min="5">▶ 5' mobilità</button>`}</div>
    </div>
    <div class="carta"><h2>Mobilità</h2>${lista}</div>
    <button class="btn primario enorme" data-a="risc-fine">Fatto → primo esercizio</button>
    <div class="azioni-sec"><button data-a="risc-fine">⏭ Salta riscaldamento</button></div>`;
}

function stepper(campo, val, unita, extraHtml = '') {
  return `<div class="stepper"><button data-a="passo" data-c="${campo}" data-d="-1">−</button>
    <div class="val"><b class="num">${val}</b><small>${unita}</small>${extraHtml}</div>
    <button data-a="passo" data-c="${campo}" data-d="1">+</button></div>`;
}

function animEsercizio(id, e, s) {
  let ids = (SCHEDA.dettagli[idEff(id)] || {}).anim || [];
  if (s.tipo === 'circuito') ids = [ids[Math.min(e.parte, ids.length - 1)]];
  if (!ids.length) return '';
  return `<button class="anim-box ${ids.length > 1 ? 'doppia' : ''}" data-a="tecnica">${ids.map(a => ANIM.html(a)).join('')}<span class="anim-info">📖 Come si fa</span></button>`;
}
function cartaCalibra(id) {
  const c = calibra(id);
  if (!c) return '';
  if (c.ok) return `<div class="cal ok">✓ ${esc(c.testo)}</div>`;
  const val = c.kg != null ? fk(c.kg) + ' kg' : esc(imp().elastici[c.banda]);
  return `<div class="cal ${c.su ? 'su' : 'giu'}"><span>${c.su ? '⬆' : '⬇'} ${esc(c.testo)}</span><button data-a="applica-cal" data-id="${id}">Usa ${val}</button></div>`;
}

function vEsercizio() {
  const se = S(), id = idAttuale(), e = se.es[id], eid = idEff(id), s = spec(eid);
  const tot = serieTot(id), fatte = e.serie.length, finito = fatte >= tot;
  const sg = suggerisci(eid);
  const inp = inputDi(id);
  const giro = s.tipo === 'circuito' || s.tipo === 'superset';
  let h = `<div class="es-nome">${esc(s.nome)}${s.nuovo ? '<span class="nuovo">NUOVO</span>' : ''}</div>`;
  if (e.alt) h += `<div class="tenue piccolo">al posto di ${esc(spec(id).nome)} (per oggi)</div>`;
  h += `<div class="serie-di">${finito ? '✓ Esercizio completato' : `${giro ? 'Giro' : 'Serie'} ${fatte + 1} di ${tot}`}</div>`;

  // 1. obiettivo: serie × rip · recupero · peso
  const pesoBox = s.tipo === 'kg' ? `<div><b class="num">${fk(serieDelPiano(sg, fatte).kg)}</b><small>${sg.ponte ? 'kg questa serie' : 'kg consigliati'}</small></div>`
    : s.tipo === 'elastico' ? `<div><b style="font-size:20px">${esc(imp().elastici[serieDelPiano(sg, fatte).banda] || '')}</b><small>${sg.ponte ? 'in questa serie' : 'elastico'}</small></div>` : '';
  const ripBox = s.tipo === 'circuito' ? `${s.serie}–${s.serieMax}` : s.tipo === 'superset' ? `${s.serie}×${ripTxt(Object.assign({}, partiDi(s)[0], { ripNota: '' }))}` : `${s.serie}×${s.ripMin === s.ripMax ? s.ripMin : s.ripMin + '–' + s.ripMax}`;
  h += `<div class="target"><div><b class="num">${ripBox}</b><small>${giro ? 'giri' : 'serie × rip'}${s.ripNota ? ' ' + s.ripNota : ''}</small></div>
    <div><b class="num">${recTxt(s.recupero)}</b><small>recupero</small></div>${pesoBox}</div>`;

  // 2. il disegno animato (tocca → come si fa)
  h += animEsercizio(id, e, s);

  // 3. peso e ripetizioni + completa
  if (!finito) {
    if (fatte > 0) h += cartaCalibra(id);
    const fatta = `<button class="btn primario enorme" data-a="serie-fatta">✓ ${giro ? 'Giro' : 'Serie'} ${fatte + 1} ${giro ? 'fatto' : 'fatta'}</button>`;
    if (s.tipo === 'kg') {
      h += stepper('kg', fk(inp.kg), s.unita || 'kg', dischi(inp.kg, s) ? `<div class="dischi">${dischi(inp.kg, s)}</div>` : '');
      h += stepper('rip', inp.rip, 'ripetizioni fatte' + (s.ripNota ? ' ' + s.ripNota : '')) + fatta;
    } else if (s.tipo === 'elastico') {
      h += `<div class="chip-riga">${imp().elastici.map((b, i) => `<button class="chip ${inp.banda === i ? 'scelto' : ''}" data-a="banda" data-i="${i}">${esc(b)}</button>`).join('')}</div>`;
      h += stepper('rip', inp.rip, 'ripetizioni fatte') + fatta;
    } else if (s.tipo === 'corpo') {
      h += stepper('rip', inp.rip, 'ripetizioni fatte') + fatta;
    } else if (s.tipo === 'superset') {
      partiDi(s).forEach((p, i) => {
        const d = dischi(inp.parti[i].kg, p);
        h += `<div class="parte"><h3><span class="ant-n">${i + 1}</span>${esc(p.nome)} <span class="tenue">×${ripTxt(p)}</span></h3>
          ${stepper('pkg' + i, fk(inp.parti[i].kg), p.unita || 'kg', d ? `<div class="dischi">${d}</div>` : '')}${stepper('prip' + i, inp.parti[i].rip, 'ripetizioni fatte')}</div>`;
      });
      h += fatta;
    } else if (s.tipo === 'circuito') {
      h += vCircuito(id, s, e);
    }
  } else {
    h += `<button class="btn primario enorme" data-a="prossimo">Prossimo esercizio →</button>`;
    const max = s.serieMax ? s.serieMax : 99;
    if (fatte < max) h += `<button class="btn" data-a="aggiungi-serie">+ Aggiungi ${giro ? 'un giro' : 'una serie'}</button>`;
    h += cartaDolori(id);
  }

  // 4. sotto: consigli, serie fatte, altre azioni
  if (sg.msg && !finito) h += `<div class="suggerimento ${sg.cl}">${esc(sg.msg)}</div>`;
  if (fatte === 0 && primeSettimane() && s.tipo !== 'circuito') h += `<div class="tenue piccolo" style="margin:4px 2px">🔰 Chiudi ogni serie con 2–3 ripetizioni ancora in canna.</div>`;
  if (s.avvicinamento && fatte === 0 && s.tipo === 'kg') h += `<div class="avvicinamento">🪜 <b>Avvicinamento</b> (non conta): ${avvicinamento(inp.kg, s)}</div>`;

  if (e.serie.length) {
    h += `<div class="serie-fatte"><div class="etichetta">Fatte</div>` + e.serie.map((x, i) => {
      let t;
      if (s.tipo === 'kg') t = `<b class="num">${fk(x.kg)} kg × ${x.rip}</b>`;
      else if (s.tipo === 'elastico') t = `<b class="num">${x.rip} rip</b> <span class="tenue piccolo">${esc(imp().elastici[x.banda] || '')}</span>`;
      else if (s.tipo === 'corpo') t = `<b class="num">${x.rip} rip</b>`;
      else if (s.tipo === 'superset') t = `<b class="num">${x.parti.map(p => fk(p.kg) + '×' + p.rip).join(' + ')}</b>`;
      else t = `<b>Giro completo</b>`;
      const sens = x.sens ? `<span class="sens ${x.sens}">${{ facile: 'facile', giusto: 'giusta', duro: 'al limite' }[x.sens]}</span>` : '';
      return `<button data-a="modifica-serie" data-i="${i}"><span class="spunta">✓</span><span class="tenue">${i + 1}</span><span class="cresci">${t}</span>${sens}<span class="tenue">✎</span></button>`;
    }).join('') + '</div>';
  }

  if (e.nota) h += `<button class="nota-es" data-a="nota-es" data-id="${id}">📝 ${esc(e.nota)}</button>`;
  h += `<div class="azioni-sec"><button data-a="tecnica">📖 Come si fa</button><button data-a="dolore">🤕 Fa male?</button><button data-a="nota-es" data-id="${id}">📝 Nota</button>`;
  if (!finito) h += `<button data-a="salta">⏭ Salta</button>`;
  h += `<button data-a="elenco">🔀 Altro esercizio</button></div>`;
  return h;
}

/* ---------- DOLORI ---------- */
const TIPI_DOLORE = ['Pungente / fitta', 'Sordo, continuo', 'Tira (stiramento)', 'Bruciore', 'Formicolio', 'Scrocchio con dolore'];
const QUANDO_DOLORE = ['Durante il movimento', 'In un punto preciso del movimento', 'Solo a fine serie', 'Anche a riposo'];
let nd = null; // dolore che si sta compilando
function doloriDi(es) { const se = S(); if (es === 'generale') return (se.doloriGenerali = se.doloriGenerali || []); return (se.es[es].dolori = se.es[es].dolori || []); }
function rigaDolore(d) { return `🤕 <b>${esc(CORPO.nome(d.zona))}</b><br><span class="tenue piccolo">${esc(d.tipo)} · ${d.intensita}/10 · ${esc(d.quando || '')}${d.nota ? ' · ' + esc(d.nota) : ''}</span>`; }
function cartaDolori(id) {
  const e = S().es[id], lista = e.dolori || [];
  if (lista.length) return `<div class="carta"><h2>Dolori segnati</h2>${lista.map((d, i) => `<div class="voce"><span>${rigaDolore(d)}</span><button class="link" data-a="elimina-dolore" data-id="${id}" data-i="${i}">togli</button></div>`).join('')}
    <button class="btn" data-a="dolore-mappa" data-id="${id}">+ Segna un altro dolore</button></div>`;
  if (e.dolorCheck === 'no') return `<div class="tenue piccolo" style="text-align:center;margin:10px">👍 Nessun dolore</div>`;
  return `<div class="carta"><div class="domanda" style="margin-top:0">Hai sentito dolore durante l'esercizio?</div>
    <div class="btn-riga"><button class="btn" data-a="nessun-dolore" data-id="${id}">👍 No</button><button class="btn" data-a="dolore-mappa" data-id="${id}">🤕 Sì, segna dove</button></div></div>`;
}
function foglioDolore() {
  if (!nd.zona) {
    const scelte = {};
    for (const d of doloriDi(nd.es)) scelte[d.zona] = '#fb923c';
    if (!nd.macro) { // 1. quale parte del corpo
      apriFoglio(`<h2 style="margin:4px 0 4px">🤕 Dove senti dolore?</h2><div class="tenue piccolo">Tocca la parte del corpo: poi la vedi da vicino e scegli il punto preciso.</div>
        ${CORPO.doppia({ modo: 'macro', scelte })}
        <div class="chip-riga">${CORPO.MACRO_LISTA.map(m => `<button class="chip" data-a="macro" data-macro="${m}">${esc(CORPO.macroCorto(m))}</button>`).join('')}</div>
        <button class="btn" data-a="chiudi">Annulla</button>`);
      return;
    }
    // 2. la parte da vicino: il punto preciso
    apriFoglio(`<h2 style="margin:4px 0 0">${esc(CORPO.macroNome(nd.macro))}</h2><button class="link" data-a="macro" data-macro="">‹ tutto il corpo</button>
      ${CORPO.zoom(nd.macro, { scelte, sel: nd.zonaTmp, anima: nd.anima })}
      <div class="zona-scelta" id="zona-scelta">${nd.zonaTmp ? esc(CORPO.nome(nd.zonaTmp)) : 'Tocca il punto preciso'}</div>
      <div class="chip-riga">${CORPO.zoneDi(nd.macro).map(z => `<button class="chip ${z.id === nd.zonaTmp ? 'scelto' : ''}" data-a="zona-tmp" data-zona="${z.id}">${esc(z.nome)}</button>`).join('')}</div>
      <button class="btn primario" id="zona-ok" data-a="zona-ok"${nd.zonaTmp ? '' : ' disabled'}>Continua ›</button><button class="btn" data-a="chiudi">Annulla</button>`);
    if (nd.anima) { nd.anima = false; CORPO.anima($('#foglio')); }
    return;
  }
  const chip = (campo, val, testo) => `<button class="chip ${String(nd[campo]) === String(val) ? 'scelto' : ''}" data-a="nd" data-c="${campo}" data-v="${esc(val)}">${esc(testo)}</button>`;
  apriFoglio(`<h2 style="margin:4px 0 0">${esc(CORPO.nome(nd.zona))}</h2><button class="link" data-a="nd" data-c="zona" data-v="">‹ cambia zona</button>
    <div class="etichetta" style="margin-top:10px">Che dolore è?</div><div class="chip-riga">${TIPI_DOLORE.map(t => chip('tipo', t, t)).join('')}</div>
    <div class="etichetta">Quanto forte? (1 = appena, 10 = fortissimo)</div><div class="chip-riga">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => chip('intensita', n, n)).join('')}</div>
    <div class="etichetta">Quando lo senti?</div><div class="chip-riga">${QUANDO_DOLORE.map(t => chip('quando', t, t)).join('')}</div>
    <textarea id="nd-nota" placeholder="Altro? (es. solo scendendo, dalla 3ª serie, da ieri…)">${esc(nd.nota || '')}</textarea>
    <button class="btn primario" style="margin-top:10px" data-a="salva-dolore">Salva</button><button class="btn" data-a="chiudi">Annulla</button>`);
}

function vCircuito(id, s, e) {
  const t = S().timer;
  let h = '';
  s.parti.forEach((p, i) => {
    const cl = i < e.parte ? 'fatta' : i === e.parte ? 'attiva' : '';
    h += `<div class="parte ${cl}"><h3>${i < e.parte ? '✓ ' : ''}${esc(p.nome)} ${p.rip ? '×' + p.rip : p.secondi + '"'}</h3>`;
    if (i === e.parte) {
      if (p.rip) h += `<button class="btn primario" data-a="parte-fatta">✓ Fatti ${p.rip}</button>`;
      else if (t && t.id === id) h += `<div class="num" style="text-align:center;font-size:64px;font-weight:800" data-plank></div><button class="btn" data-a="parte-fatta">Fatto</button>`;
      else h += `<button class="btn primario" data-a="plank-via" data-sec="${p.secondi}">▶ Avvia ${p.secondi}"</button>`;
    }
    h += `</div>`;
  });
  return h;
}

/* ---------- RECUPERO ---------- */
function vRiposo() {
  const se = S(), r = se.riposo, id = r.id, e = se.es[id], eid = idEff(id), s = spec(eid);
  const ultima = e.serie[e.serie.length - 1];
  const finito = e.serie.length >= serieTot(id);
  let h = `<div class="recupero" id="recupero"><div class="etichetta">Recupero</div>
    <div class="anello"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--carta2)" stroke-width="7"/>
      <circle id="arco" cx="50" cy="50" r="45" fill="none" stroke="var(--blu)" stroke-width="7" stroke-linecap="round" stroke-dasharray="282.7" stroke-dashoffset="0"/></svg>
      <div class="tempo"><b class="num" data-riposo>–</b><small data-riposo-sub>su ${recTxt(r.durata)}</small></div></div>
    <div class="btn-riga" style="max-width:340px;margin:0 auto"><button class="btn" data-a="riposo-agg" data-d="-15">−15"</button><button class="btn" data-a="riposo-agg" data-d="15">+15"</button></div></div>`;

  if (ultima && s.tipo !== 'circuito') {
    h += `<div class="domanda">Com'era la serie?</div><div class="sens-btn">
      ${[['facile', 'Facile', '3+ in canna'], ['giusto', 'Giusta', '2 in canna'], ['duro', 'Al limite', '0–1 in canna']].map(([k, t, d]) =>
        `<button class="${k} ${ultima.sens === k ? 'scelto' : ''}" data-a="sens" data-s="${k}"><b>${t}</b>${d}</button>`).join('')}</div>`;
  }

  if (!finito) h += cartaCalibra(id);
  else h += cartaDolori(id);
  h += e.nota ? `<button class="nota-es" data-a="nota-es" data-id="${id}">📝 ${esc(e.nota)}</button>`
    : `<div class="azioni-sec" style="margin-top:6px"><button data-a="nota-es" data-id="${id}">📝 Scrivi una nota su questo esercizio</button></div>`;
  // «Come si fa» anche nel recupero (richiesta di Umberto): l'esercizio in corso, o il prossimo se questo è finito
  if (!finito) h += `<div class="azioni-sec"><button data-a="anteprima-es" data-id="${eid}">📖 Come si fa: ${esc(s.nome)}</button></div>`;

  // cosa viene dopo
  h += `<div class="prossima">`;
  if (!finito) {
    const inp = inputDi(id);
    const dett = s.tipo === 'kg' ? ` · ${inp.rip} × ${fk(inp.kg)} kg` : s.tipo === 'elastico' ? ` · ${inp.rip} rip · ${esc(imp().elastici[inp.banda])}` : '';
    h += `<div class="etichetta">Dopo</div><b>${s.tipo === 'circuito' || s.tipo === 'superset' ? 'Giro' : 'Serie'} ${e.serie.length + 1} di ${serieTot(id)}</b>${dett}`;
    h += `</div><button class="btn primario enorme" data-a="riposo-fine">${s.tipo === 'circuito' || s.tipo === 'superset' ? 'Inizia il giro' : 'Inizia la serie'} ${e.serie.length + 1}</button>`;
  } else {
    const nx = prossimoIdx();
    if (nx < 0) {
      h += `<div class="etichetta">Dopo</div><b>🏁 Hai finito tutti gli esercizi!</b></div>
        <button class="btn primario enorme" data-a="termina">Chiudi allenamento</button>`;
    } else {
      const nid = se.ordine[nx], ns = specS(idEff(nid));
      h += `<div class="etichetta">Prossimo esercizio</div><b style="font-size:19px">${esc(ns.nome)}</b>
        <div class="tenue">${obiettivoTxt(idEff(nid), suggerisci(idEff(nid)))}</div>
        <div class="piccolo" style="margin-top:6px">🛠 ${esc(ns.tecnica.prepara[0])}</div>
        <div class="azioni-sec" style="margin-top:8px"><button data-a="anteprima-es" data-id="${idEff(nid)}">📖 Come si fa: ${esc(ns.nome)}</button></div></div>
        <button class="btn primario enorme" data-a="riposo-fine">Vai: ${esc(ns.nome)}</button>`;
    }
    if (s.serieMax && e.serie.length < s.serieMax) h += `<button class="btn" data-a="aggiungi-serie">+ Fai il ${e.serie.length + 1}° giro</button>`;
  }
  return h;
}
function prossimoIdx() {
  const se = S(), n = se.ordine.length;
  for (let k = 1; k <= n; k++) {
    const i = (se.idx + k) % n;
    if (se.es[se.ordine[i]].stato === 'da fare') return i;
  }
  return -1;
}

/* ---------- FINE ---------- */
function recordSessione(note) {
  const se = S();
  const esercizi = {};
  for (const id of se.ordine) {
    const e = se.es[id], eid = idEff(id), s = spec(eid);
    esercizi[eid] = { nome: s.nome, tipo: s.tipo, serie: e.serie.map(x => Object.assign({}, x)), saltato: e.stato === 'saltato' };
    if (e.alt) esercizi[eid].alPostoDi = id;
    if (e.dolore) esercizi[eid].dolore = true;
    if (e.dolori && e.dolori.length) esercizi[eid].dolori = e.dolori.map(d => Object.assign({}, d));
    if (e.dolorCheck === 'no') esercizi[eid].nessunDolore = true;
    if (e.nota) esercizi[eid].nota = e.nota;
  }
  const r = se.risc || {}, inCorso = r.avviato && !r.suonato ? (Math.min(r.fine || Date.now(), Date.now()) - r.avviato) / 60000 : 0;
  const minuti = Math.round((r.minuti || 0) + inCorso), spunte = (r.spunte || []).length;
  const riscaldamento = { minuti, spunte, fatto: !!r.completo || minuti >= 5 || spunte >= 4 };
  return { id: 'w' + se.inizio, giorno: se.giorno, inizio: se.inizio, fine: Date.now(), esercizi, riscaldamento, dolori: (se.doloriGenerali || []).slice(), note: note || '' };
}
/* serie fatte, kg sollevati (manubri ×2, «per lato» ×2: campo molt della scheda) e record di peso */
function analisi(rec) {
  let serie = 0, volume = 0;
  const record = [];
  const recordKg = (id, s, sr) => {
    const valide = sr.filter(x => x.rip >= s.ripMin);            // un record conta solo con le ripetizioni minime
    if (!valide.length) return;
    const maxOra = Math.max(...valide.map(x => x.kg));
    const prima = storiaDi(id);
    if (prima.length) {
      const maxPrima = Math.max(...prima.flatMap(p => p.serie.map(x => x.kg)));
      if (maxOra > maxPrima) record.push(`${s.nome}: ${fk(maxOra)} kg (prima ${fk(maxPrima)})`);
    }
  };
  for (const [id, e] of Object.entries(rec.esercizi)) {
    serie += e.serie.length;
    const s = spec(id) || { tipo: e.tipo };
    if (!e.serie.length) continue;
    if (s.tipo === 'kg') {
      volume += e.serie.reduce((a, x) => a + x.kg * x.rip * (s.molt || 1), 0);
      recordKg(id, s, e.serie);
    } else if (s.tipo === 'superset' && s.parti) {
      partiDi(s).forEach((p, i) => {
        const sr = e.serie.filter(g => g.parti && g.parti[i]).map(g => ({ kg: g.parti[i].kg, rip: g.parti[i].rip }));
        volume += sr.reduce((a, x) => a + x.kg * x.rip * (p.molt || 1), 0);
        if (!p.legacy) recordKg(s.parti[i].id, p, sr);
      });
    } else if (s.tipo === 'elastico') {
      const bOra = Math.max(...e.serie.map(x => x.banda ?? 0));
      const prima = storiaDi(id);
      if (prima.length && bOra > Math.max(...prima.flatMap(p => p.serie.map(x => x.banda ?? 0))))
        record.push(`${s.nome}: elastico «${imp().elastici[bOra]}»`);
    }
  }
  return { serie, volume, record };
}
function vFine() {
  const se = S(), rec = recordSessione();
  const a = analisi(rec);
  const storicoFinto = [rec, ...dati.storico];
  let h = `<div class="testata"><button class="indietro" data-a="torna-all">‹</button><h1>Fine allenamento</h1></div>
    <div class="trofeo">${a.record.length ? '🏆' : '💪'}</div>
    <div class="stat-riga" style="margin-top:10px">
      <div class="stat"><b class="num">${durataTxt(Date.now() - se.inizio)}</b><small>durata</small></div>
      <div class="stat"><b class="num">${a.serie}</b><small>serie fatte</small></div>
      <div class="stat"><b class="num">${Math.round(a.volume).toLocaleString('it-IT')}</b><small>kg sollevati</small></div></div>`;
  if (a.record.length) h += `<div class="carta"><h2>🏆 Record di oggi</h2>${a.record.map(r => `<div class="voce"><span>${esc(r)}</span></div>`).join('')}</div>`;
  h += `<div class="carta festa-carta"><h2>XP, livelli e statistiche</h2><div class="tenue piccolo">Salva l'allenamento per vedere quanto sei salito oggi.</div></div>`;
  // traguardi che si sbloccano salvando questo allenamento
  try {
    const nuovi = TRAGUARDI.nuovi(Object.assign({}, dati, { storico: [rec, ...dati.storico] }), dati.traguardi);
    if (nuovi.length) h += `<div class="carta festa-carta"><h2>${nuovi.length === 1 ? 'Un traguardo nuovo' : nuovi.length + ' traguardi nuovi'}</h2><div class="tenue piccolo">Salva l'allenamento: ${nuovi.length === 1 ? 'la carta ti aspetta' : 'le carte ti aspettano'} in Home, in «Sblocca traguardi».</div></div>`;
  } catch (e) { console.warn(e); }
  h += `<div class="carta"><h2>La prossima volta</h2>`;
  for (const id of se.ordine) {
    const eid = idEff(id), s = spec(eid), e = se.es[id];
    if (!e.serie.length) { h += `<div class="voce"><span>${esc(s.nome)}</span><span class="tenue">saltato</span></div>`; continue; }
    const sg = suggerisci(eid, storicoFinto);
    h += `<div class="voce"><span>${esc(s.nome)}${e.dolore ? ' 🤕' : ''}</span><b style="text-align:right">${obiettivoTxt(eid, sg)}${sg.cl === 'su' ? ' ⬆' : sg.cl === 'giu' ? ' ⬇' : ''}</b></div>`;
  }
  const tuttiDolori = [...se.ordine.flatMap(id => (se.es[id].dolori || []).map(d => [specS(idEff(id)).nome, d])), ...(se.doloriGenerali || []).map(d => ['In generale', d])];
  h += `</div><div class="carta"><h2>🤕 Dolori di oggi</h2>${tuttiDolori.length ? tuttiDolori.map(([n, d]) => `<div class="voce"><span>${rigaDolore(d)}<br><span class="tenue piccolo">${esc(n)}</span></span></div>`).join('') : '<div class="tenue">Nessun dolore segnato. 👍</div>'}
    <button class="btn" style="margin-top:10px" data-a="dolore-mappa" data-id="generale">+ Segna un dolore</button></div>`;
  h += `<div class="carta"><h2>Note</h2><textarea id="note" placeholder="Come ti sei sentito? Macchine occupate, dolori, cose da ricordare…">${esc(se.note || '')}</textarea></div>
    <button class="btn primario enorme" data-a="salva-allenamento">💾 Salva allenamento</button>
    <button class="btn" data-a="torna-all">‹ Torna all'allenamento</button>`;
  return h;
}

/* ---------- STORICO ---------- */
function vStorico() {
  let h = segmentoStats('storico');
  if (!dati.storico.length) return h + `<div class="carta tenue">Ancora nessun allenamento salvato. Il primo è il più importante! 💪</div>`;
  let mese = '';
  for (const r of dati.storico) {
    const m = new Date(r.inizio).toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
    if (m !== mese) { h += `<h3 class="etichetta" style="margin:18px 0 4px">${m}</h3>`; mese = m; }
    const a = analisi(Object.assign({}, r));
    h += `<button class="carta riga tocca" data-a="dettaglio" data-id="${r.id}">
      ${badge(r.giorno)}<span class="cresci"><b>${dataTxt(r.inizio)}</b> · ${esc(SCHEDA.giorni[r.giorno]?.vecchio ? SCHEDA.giorni[r.giorno].nome : nomeGiorno(r.giorno))}<br>
      <span class="tenue piccolo">${durataTxt(r.fine - r.inizio)} · ${a.serie} serie · ${Math.round(a.volume).toLocaleString('it-IT')} kg</span></span><span class="freccia">›</span></button>`;
  }
  return h;
}
function vDettaglio(id) {
  const r = dati.storico.find(x => x.id === id);
  if (!r) return vStorico();
  let h = `<div class="testata"><button class="indietro" data-a="nav" data-v="storico">‹</button><h1>${dataTxt(r.inizio)} · ${esc(nomeGiorno(r.giorno))}</h1></div>
    <div class="tenue">${new Date(r.inizio).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}–${new Date(r.fine).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })} · ${durataTxt(r.fine - r.inizio)}</div><div class="carta">`;
  for (const [eid, e] of Object.entries(r.esercizi)) {
    const s = spec(eid) || { tipo: e.tipo };
    h += `<div class="voce"><span>${esc(e.nome)}${e.dolore ? ' 🤕' : ''}${e.alPostoDi ? '<br><span class="tenue piccolo">al posto di ' + esc(spec(e.alPostoDi)?.nome || '') + '</span>' : ''}</span>
      <span class="num" style="text-align:right">${e.serie.length ? esc(serieTxt(e.serie, s)) + (s.tipo === 'elastico' ? '<br><span class="tenue piccolo">' + esc(imp().elastici[e.serie[0].banda] || '') + '</span>' : '') : '<span class="tenue">saltato</span>'}</span></div>`;
  }
  h += `</div>`;
  const conNota = Object.values(r.esercizi).filter(e => e.nota);
  if (conNota.length) h += `<div class="carta"><h2>📝 Note sugli esercizi</h2>${conNota.map(e => `<div class="voce"><span><b>${esc(e.nome)}</b><br><span class="piccolo">${esc(e.nota)}</span></span></div>`).join('')}</div>`;
  const dol = [...Object.values(r.esercizi).flatMap(e => (e.dolori || []).map(d => [e.nome, d])), ...(r.dolori || []).map(d => ['In generale', d])];
  if (dol.length) h += `<div class="carta"><h2>🤕 Dolori</h2>${dol.map(([n, d]) => `<div class="voce"><span>${rigaDolore(d)}<br><span class="tenue piccolo">${esc(n)}</span></span></div>`).join('')}</div>`;
  if (r.riscaldamento) h += `<div class="tenue piccolo" style="margin:6px 2px">🔥 Riscaldamento: ${r.riscaldamento.fatto ? 'fatto' : 'saltato'}${r.riscaldamento.minuti ? ' · ' + r.riscaldamento.minuti + ' min' : ''}${r.riscaldamento.spunte ? ' · ' + r.riscaldamento.spunte + ' esercizi di mobilità' : ''}</div>`;
  if (r.note) h += `<div class="carta"><h2>Note</h2>${esc(r.note).replace(/\n/g, '<br>')}</div>`;
  if (dati.storico[0] === r) h += `<button class="btn" data-a="rivedi-riepilogo" data-id="${r.id}">Rivedi il riepilogo</button>`;
  h += `<button class="btn pericolo" data-a="elimina-allenamento" data-id="${r.id}">🗑 Elimina questo allenamento</button>`;
  return h;
}

/* ---------- GUIDA ESERCIZI ---------- */
function vGuida() {
  let h = `<div class="testata"><h1>Esercizi</h1></div><div class="tenue piccolo">Come si fanno, i tuoi progressi e i record.</div>`;
  for (const g of rotazione()) {
    h += `<h3 class="etichetta sezione">${esc(nomeGiorno(g))} · ${esc(sottoGiorno(g))}</h3><div class="carta" style="padding:4px 16px"><ul class="es-lista">`;
    for (const id of SCHEDA.giorni[g].esercizi) {
      const s = spec(id, g), st = s.tipo === 'superset' ? storiaDi(s.parti[0].id) : storiaDi(id);
      h += `<li><button data-a="guida-es" data-id="${id}"><span class="cresci">${esc(s.nome)}${s.nuovo ? '<span class="nuovo">NUOVO</span>' : ''}<br>
        <span class="tenue piccolo">${st.length ? 'fatto ' + st.length + (st.length === 1 ? ' volta' : ' volte') : 'mai fatto'}</span></span><span class="tenue">›</span></button></li>`;
    }
    h += `</ul></div>`;
  }
  return h;
}
function htmlTecnica(id, dentro) {
  const s = spec(id), t = s.tecnica, det = SCHEDA.dettagli[id] || {};
  if (s.tipo === 'superset' && !dentro && partiDi(s).every(p => !p.legacy)) {
    // superset: come si organizza, poi la tecnica completa delle due parti
    let h = `<div class="tecnica"><h3>🔁 Come funziona</h3><ol>${t.prepara.map(x => `<li>${esc(x)}</li>`).join('')}</ol><div class="consiglio">💡 ${esc(t.consiglio)}</div></div>`;
    s.parti.forEach((p, i) => { h += `<div class="parte-tecnica"><h2><span class="ant-n">${i + 1}</span>${esc(spec(p.id).nome)}</h2>${htmlTecnica(p.id, true)}</div>`; });
    return h;
  }
  const lista = (arr, tag = 'ol') => `<${tag}>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</${tag}>`;
  let h = `<div class="tecnica">`;
  if (det.anim && det.anim.length) h += `<div class="anim-grande ${det.anim.length > 1 ? 'doppia' : ''}">${det.anim.map(a => ANIM.html(a)).join('')}</div>`;
  h += `<h3>💪 Muscoli che lavorano</h3><div>${esc(t.muscoli)}</div>`;
  if (det.muscoli) h += CORPO.doppia({ verde: det.muscoli });
  if (det.regola) h += `<h3>🔧 Regolazione</h3>${lista(det.regola, 'ul')}`;
  h += `<h3>🧍 Preparazione</h3>${lista(t.prepara)}<h3>▶ Esecuzione, passo per passo</h3>${lista(t.esegui)}
    <div class="non-fare"><h3>🚫 Cosa NON fare</h3><ul class="errori">${t.errori.map(x => { const k = x.indexOf(':'); return `<li>${k > 0 && k < 90 ? `<b>${esc(x.slice(0, k))}</b>${esc(x.slice(k))}` : esc(x)}</li>`; }).join('')}</ul></div>
    <h3>🌬 Respirazione</h3><div>${esc(t.respiro)}</div>`;
  if (det.infortuni && det.infortuni.length) {
    const rosse = [...new Set(det.infortuni.flatMap(x => x.zone))];
    h += `<h3>⚠️ Infortuni: qui NON devi sentire dolore</h3>${CORPO.doppia({ rosso: rosse })}
      <div class="banner">Fatica e bruciore nel muscolo che lavora vanno bene. Dolore pungente, in un'articolazione o che peggiora serie dopo serie: fermati.</div>
      <ul class="infortuni">${det.infortuni.map(x => `<li><b>${x.zone.map(z => CORPO.NOMI[z]).join(', ')}</b> – ${esc(x.testo)}</li>`).join('')}</ul>`;
  }
  if (t.consiglio) h += `<div class="consiglio">💡 ${esc(t.consiglio)}</div>`;
  h += `<a class="link" style="display:inline-block;margin-top:10px" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(s.nome + ' tecnica esecuzione')}">▶ Cerca un video (serve internet)</a></div>`;
  return h;
}
function grafico(id) {
  const s = spec(id), st = storiaDi(id).slice(0, 20).reverse();
  if (st.length < 2) return '';
  let vals, etich;
  if (s.tipo === 'kg') { vals = st.map(p => Math.max(...p.serie.map(x => x.kg))); etich = v => fk(v) + ' kg'; }
  else if (s.tipo === 'elastico') { vals = st.map(p => p.serie.reduce((a, x) => a + x.rip, 0) + 100 * Math.max(...p.serie.map(x => x.banda ?? 0))); etich = v => imp().elastici[Math.floor(v / 100)] || ''; }
  else if (s.tipo === 'superset') { vals = st.map(p => Math.max(...p.serie.map(g => g.parti[0].kg))); etich = v => fk(v) + ' kg'; }
  else { vals = st.map(p => p.serie.reduce((a, x) => a + (x.rip || 0), 0)); etich = v => v + ' rip'; }
  const W = 320, H = 140, pl = 8, pr = 8, pt = 18, pb = 22;
  const mn = Math.min(...vals), mx = Math.max(...vals), sp = mx - mn || 1;
  const X = i => pl + i * (W - pl - pr) / (vals.length - 1);
  const Y = v => pt + (1 - (v - mn) / sp) * (H - pt - pb);
  const pts = vals.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  return `<div class="carta grafico"><h2>Progressi</h2><svg viewBox="0 0 ${W} ${H}">
    <polyline points="${pts}" fill="none" stroke="var(--blu)" stroke-width="2.5" stroke-linejoin="round"/>
    ${vals.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="var(--blu)"/>`).join('')}
    <text x="${X(0)}" y="${H - 6}">${dataTxt(st[0].data)}</text>
    <text x="${X(vals.length - 1)}" y="${H - 6}" text-anchor="end">${dataTxt(st[st.length - 1].data)}</text>
    <text x="${X(vals.length - 1)}" y="${Y(vals[vals.length - 1]) - 8}" text-anchor="end">${esc(etich(vals[vals.length - 1]))}</text>
  </svg></div>`;
}
function vGuidaEs(id) {
  const s = spec(id), st = storiaDi(id);
  let h = `<div class="testata"><button class="indietro" data-a="nav" data-v="guida">‹</button><h1>${esc(s.nome)}</h1></div>`;
  if (s.tipo !== 'circuito') h += `<div class="target" style="margin-top:4px"><div><b class="num">${s.tipo === 'superset' ? s.serie + ' giri' : s.serie + '×' + (s.ripMin === s.ripMax ? s.ripMin : s.ripMin + '–' + s.ripMax)}</b><small>${s.ripNota || 'serie × rip'}</small></div><div><b class="num">${recTxt(s.recupero)}</b><small>recupero</small></div></div>`;
  if (s.nuovo || s.cambio) h += `<div class="banner blu">${s.nuovo ? 'NUOVO – ' + esc(s.nuovo) : esc(s.cambio)}</div>`;
  h += `<div class="suggerimento ${suggerisci(id).cl}">Prossima volta: <b>${obiettivoTxt(id, suggerisci(id))}</b><br>${esc(suggerisci(id).msg)}</div>`;
  h += s.tipo === 'superset' ? s.parti.filter(p => SCHEDA.esercizi[p.id]).map(p => grafico(p.id).replace('<h2>Progressi</h2>', `<h2>Progressi · ${esc(spec(p.id).nome)}</h2>`)).join('') : grafico(id);
  h += `<div class="carta">${htmlTecnica(id)}</div>`;
  if (st.length) {
    h += `<div class="carta"><h2>Ultime volte</h2>${st.slice(0, 6).map(p => `<div class="voce"><span>${dataTxt(p.data)}</span><span class="num">${esc(serieTxt(p.serie, s))}</span></div>`).join('')}</div>`;
  }
  return h;
}

/* ---------- IMPOSTAZIONI ---------- */
function cartaProgramma() {
  const n = programma(), l0 = inizioSettimana(), prima = inizioSett(l0 - 43200000), dopo = inizioSett(l0 + 8 * 86400000);
  const gg = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  const riga = (l, nome) => `<div class="campo"><span>${nome}<br><span class="tenue piccolo">${gg(l)} – ${gg(inizioSett(l + 8 * 86400000) - 43200000)}</span></span><button class="interruttore ${GRADO.settChiusa(dati, l) ? 'on' : ''}" data-a="chiusa" data-l="${isoGiorno(l)}" aria-label="Palestra chiusa: ${nome.toLowerCase()}"></button></div>`;
  return `<div class="carta"><h2>Giorni a settimana</h2>
      <div class="segmento">${Object.entries(SCHEDA.programmi).map(([k, p]) => `<button data-a="programma" data-n="${k}" class="${+k === n ? 'attivo' : ''}">${p.nome}</button>`).join('')}</div>
      <div class="tenue piccolo">${rotazione().map(g => esc(SCHEDA.giorni[g].nome)).join(' → ')}. Pesi, record e livelli restano gli stessi quando cambi.</div>
      <h3>Palestra chiusa</h3><div class="tenue piccolo">La settimana non conta contro Costanza e settimane di fila.</div>
      ${prima >= inizioSett(msGiornoZero()) ? riga(prima, 'Settimana scorsa') : ''}${riga(l0, 'Questa settimana')}${riga(dopo, 'Settimana prossima')}</div>`;
}
function vImpostazioni() {
  const i = imp();
  const sw = (k, t, d) => `<div class="campo"><span>${t}${d ? `<br><span class="tenue piccolo">${d}</span>` : ''}</span><button class="interruttore ${i[k] ? 'on' : ''}" data-a="interruttore" data-k="${k}"></button></div>`;
  const pr = dati.profilo;
  return `<div class="testata"><h1>Altro</h1></div>
    <div class="carta"><h2>👤 Profilo</h2><div class="tenue piccolo">Serve a Claude per l'analisi (resta sul telefono e finisce solo nel tuo export).</div>
      <div class="campo"><span>Età</span><input type="number" inputmode="numeric" data-prof="eta" value="${pr.eta ?? ''}"></div>
      <div class="campo"><span>Altezza (cm)</span><input type="number" inputmode="numeric" data-prof="altezza" value="${pr.altezza ?? ''}"></div>
      <div class="campo"><span>Obiettivo</span><input type="text" data-prof="obiettivo" value="${esc(pr.obiettivo ?? 'Ipertrofia + definizione')}"></div>
      <div class="campo"><span>Giorno zero<br><span class="tenue piccolo">la ripartenza: da qui contano i traguardi del tempo</span></span><input type="date" id="giorno-zero" value="${esc(i.giornoZero || '')}" data-a-change="giorno-zero"></div>
      <div class="campo"><span>Peso (ultima pesata)</span><b>${pr.peso ? fk(pr.peso) + ' kg' : '–'}</b></div>
      <button class="btn primario" style="margin-top:10px" data-a="misure">⚖️ Inserisci peso e misure</button></div>
    ${cartaProgramma()}
    <div class="carta"><h2>Suoni durante il recupero</h2>
      ${sw('suono', 'Bip', 'a 3-2-1 secondi dalla fine e allo scadere')}
      ${sw('vibrazione', 'Vibrazione', 'allo scadere del recupero')}
      ${sw('voce', 'Voce', 'dice «Via!» e la serie che viene dopo')}
      <button class="btn" style="margin-top:10px" data-a="prova-suono">🔊 Prova</button></div>
    <div class="carta"><h2>Elastici della tua palestra</h2><div class="tenue piccolo">Dal più spesso (aiuta di più) al più sottile. L'ultimo è «senza elastico». Puoi scrivere i colori.</div>
      ${i.elastici.map((b, k) => `<div class="campo"><span class="tenue">${k + 1}</span><input type="text" class="largo" data-imp-elastico="${k}" value="${esc(b)}"></div>`).join('')}</div>
    <div class="carta"><h2>Bilancieri</h2><div class="tenue piccolo">Servono per dirti quanti dischi mettere per lato. Metti 0 se il peso che segni è solo quello dei dischi.</div>
      <div class="campo"><span>Bilanciere olimpico (kg)</span><input type="number" inputmode="decimal" data-imp="bilanciere" value="${i.bilanciere}"></div>
      <div class="campo"><span>Trap bar (kg)</span><input type="number" inputmode="decimal" data-imp="trapbar" value="${i.trapbar}"></div>
      <div class="campo"><span>Bilanciere del military press (kg)<br><span class="tenue piccolo">dischi da 1,75 · 2,5 · 5 · 10 · 15</span></span><input type="number" inputmode="decimal" data-imp="bilanciereCorto" value="${i.bilanciereCorto}"></div>
      <div class="campo"><span>Sbarra a zig zag, curl e French (kg)<br><span class="tenue piccolo">dischi da 1,75 · 2,5 · 5 · 10 · 15</span></span><input type="number" inputmode="decimal" data-imp="bilanciereEz" value="${i.bilanciereEz}"></div></div>
    <div class="carta"><h2>Salti di peso</h2><div class="tenue piccolo">Il salto più piccolo che puoi fare nella tua palestra. Bilanciere: 2 × il disco più piccolo (dischi da 2,5 → 5 kg). Macchine e cavi: di quanto sale il pacco pesi. I manubri vanno di 1 kg fino a 10, poi di 2,5 kg (12,5 · 15 · 17,5…).</div>
      <div class="campo"><span>Bilanciere e trap bar (kg)</span><input type="number" inputmode="decimal" data-imp="saltoBilanciere" value="${i.saltoBilanciere}"></div>
      <div class="campo"><span>Macchine e cavi (kg)</span><input type="number" inputmode="decimal" data-imp="saltoMacchina" value="${i.saltoMacchina}"></div>
      <div class="campo"><span>Dischetti per i cavi (kg)<br><span class="tenue piccolo">da agganciare bene al pacco pesi; separati da uno spazio, vuoto se non li usi</span></span><input type="text" inputmode="text" class="largo" data-imp-dischetti value="${esc(i.dischettiCavi ?? '')}"></div></div>
    <div class="carta"><h2>📤 Export e analisi</h2><div class="tenue piccolo">I dati stanno solo su questo telefono. Ogni settimana: <b>Esporta</b> → «Salva su Drive» (cartella Palestra) → chiedi a Claude l'analisi. Claude ti rimanda un file <i>analisi_…json</i>: aprilo con <b>Importa</b> e lo trovi in Statistiche.</div>
      <button class="btn" style="margin-top:10px" data-a="esporta">📤 Esporta i dati</button>
      <button class="btn" data-a="importa">📥 Importa (analisi del coach o backup)</button>
      ${dati.ultimoExport ? `<div class="tenue piccolo" style="margin-top:8px">Ultimo export: ${dataTxt(dati.ultimoExport)}</div>` : ''}
      <input type="file" id="file-importa" accept=".json,application/json,text/plain" class="nascosto"></div>
    ${Object.keys(dati.modifiche).length ? `<div class="carta"><h2>🧑‍🏫 Modifiche del coach alla scheda</h2>${Object.entries(dati.modifiche).map(([id, m]) => { const s = spec(id); return `<div class="voce"><span><b>${esc(s.nome)}</b> – ${s.serie}×${ripTxt(s)}, recupero ${recTxt(s.recupero)}${m.motivo ? `<br><span class="tenue piccolo">${esc(m.motivo)}</span>` : ''}</span></div>`; }).join('')}
      <button class="btn" style="margin-top:10px" data-a="togli-modifiche">Torna alla scheda originale</button></div>` : ''}
    <div class="carta"><h2>Regole della scheda</h2><div class="piccolo">${esc(SCHEDA.regole.progressione)}</div><div class="piccolo" style="margin-top:8px">${esc(SCHEDA.regole.dolore)}</div></div>
    <button class="btn pericolo" data-a="cancella-tutto">Cancella tutti i dati</button>
    <div class="tenue piccolo" style="text-align:center;margin:16px 0">Coach Palestra ${VERSIONE_APP}</div>`;
}

/* ================= TIMER (aggiornati senza ridisegnare) ================= */
let ultimoSecondo = null, riposoFinitoMostrato = false;
function tick(forza) {
  const se = S();
  if (!se) return;
  const ora = Date.now();
  document.querySelectorAll('[data-crono]').forEach(el => { el.textContent = mmss((ora - se.inizio) / 1000).replace('+', ''); });

  // riscaldamento
  const er = document.querySelector('[data-risc]');
  if (er && se.risc.fine) {
    const rest = (se.risc.fine - ora) / 1000;
    er.textContent = rest > 0 ? mmss(Math.ceil(rest)) : '✓';
    if (rest <= 0 && !se.risc.suonato) { se.risc.suonato = true; se.risc.completo = true; se.risc.minuti = (se.risc.minuti || 0) + (se.risc.fine - (se.risc.avviato || se.risc.fine)) / 60000; bip(660, .4); vibra([300, 100, 300]); salva(); }
  }

  // plank
  const t = se.timer;
  if (t) {
    const ep = document.querySelector('[data-plank]');
    if (ora < t.via) {
      const c = Math.ceil((t.via - ora) / 1000);
      if (ep) ep.textContent = 'pronto… ' + c;
      if (!forza && c !== t.ultimo) { t.ultimo = c; bip(660, .08); }
    } else {
      const rest = Math.ceil((t.fine - ora) / 1000);
      if (ep) ep.textContent = Math.max(0, rest) + '"';
      if (!t.partito) { t.partito = true; if (ora - t.via < 1500) { bip(990, .25); parla('Via'); } }
      if (!forza && rest > 0 && rest <= 3 && rest !== t.ultimo) { t.ultimo = rest; bip(880, .08); }
      if (rest <= 0) { bip(990, .5); vibra([300, 100, 300]); parteFatta(); return; }
    }
  }

  // recupero
  if (se.fase === 'riposo' && se.riposo) {
    const r = se.riposo;
    const rest = (r.fine - ora) / 1000;
    const el = document.querySelector('[data-riposo]');
    const sec = Math.ceil(rest);
    if (el) {
      el.textContent = rest > 0 ? mmss(sec) : mmss(rest);
      const sub = document.querySelector('[data-riposo-sub]');
      if (sub) sub.textContent = rest > 0 ? 'su ' + recTxt(r.durata) : 'VAI! 💪 (oltre il recupero)';
      const arco = document.getElementById('arco');
      if (arco) arco.setAttribute('stroke-dashoffset', (282.7 * Math.min(1, Math.max(0, 1 - rest / r.durata))).toFixed(1));
      const box = document.getElementById('recupero');
      if (box) { box.classList.toggle('finito', rest <= 0); box.classList.toggle('ultimi', rest > 0 && rest <= 10); }
    }
    if (!forza && rest > 0 && sec <= 3 && sec !== ultimoSecondo) { ultimoSecondo = sec; bip(880, .1); vibra(80); }
    if (rest <= 0 && !r.suonato) {
      r.suonato = true; salva();
      if (ora - r.fine < 5000) {
        bip(1175, .5, .35); vibra([400, 120, 400]);
        const e = se.es[r.id];
        parla(e.serie.length < serieTot(r.id) ? 'Via! Serie ' + (e.serie.length + 1) : 'Via! Prossimo esercizio');
        document.body.classList.add('lampo'); setTimeout(() => document.body.classList.remove('lampo'), 2000);
      }
    }
  }
}
setInterval(() => tick(false), 250);

/* ================= AZIONI ================= */
function avviaRiposo(id) {
  const se = S(), s = specS(idEff(id));
  se.riposo = { id, durata: s.recupero, fine: Date.now() + s.recupero * 1000, suonato: false };
  se.fase = 'riposo'; ultimoSecondo = null;
  salva(); render(); window.scrollTo(0, 0);
}
function serieCompletata(id) {
  const se = S(), e = se.es[id];
  if (e.serie.length >= serieTot(id)) e.stato = 'fatto';
  avviaRiposo(id);
}
function parteFatta() {
  const se = S(), id = idAttuale(), e = se.es[id], s = specS(idEff(id));
  se.timer = null;
  e.parte++;
  if (e.parte >= s.parti.length) {
    e.parte = 0;
    e.serie.push({ giro: true, t: Date.now() });
    return serieCompletata(id);
  }
  salva(); render();
}
function vaiAProssimo() {
  const se = S();
  const nx = prossimoIdx();
  se.riposo = null;
  if (nx < 0) { se.fase = 'fine'; }
  else { se.idx = nx; se.fase = 'esercizio'; }
  salva(); render(); window.scrollTo(0, 0);
}
function menuAllenamento() {
  apriFoglio(`<h2 style="margin:4px 0 12px">Allenamento</h2>
    <button class="btn" data-a="elenco">📋 Elenco esercizi</button>
    <button class="btn" data-a="riscaldamento">🔥 Riscaldamento</button>
    <button class="btn primario" data-a="termina">🏁 Termina e salva</button>
    <button class="btn" data-a="nav" data-v="home">🏠 Esci (l'allenamento resta in corso)</button>
    <button class="btn pericolo" data-a="annulla-allenamento">✕ Annulla allenamento (non salvare)</button>`);
}

const AZ = {
  nav(d) { chiudiFoglio(); $('#festa')?.classList.add('nascosto'); vai(d.v); },
  anteprima(d) { vai('anteprima', { giorno: d.g }); },
  riprendi() { vai('allenamento'); schermoAcceso(true); },
  inizia(d) {
    if (S()) { const r = recordSessione(); if (Object.values(r.esercizi).some(e => e.serie.length)) dati.storico.unshift(r); }
    nuovaSessione(d.g); schermoAcceso(true); vai('allenamento');
  },
  menu() { menuAllenamento(); },
  riscaldamento() { chiudiFoglio(); S().fase = 'riscaldamento'; S().riposo = null; salva(); render(); },
  elenco() {
    const se = S();
    apriFoglio(`<h2 style="margin:4px 0 4px">Esercizi di oggi</h2><div class="tenue piccolo">Macchina occupata? Tocca un altro esercizio e torni dopo.</div>
      <ul class="es-lista">${se.ordine.map((id, i) => {
        const e = se.es[id], s = specS(idEff(id));
        const st = e.stato === 'fatto' ? 'fatto' : e.stato === 'saltato' ? 'saltato' : '';
        return `<li><button data-a="vai-es" data-i="${i}"><span class="n ${st}">${e.stato === 'fatto' ? '✓' : i + 1}</span>
          <span class="cresci">${esc(s.nome)}<br><span class="tenue piccolo">${e.serie.length}/${serieTot(id)} ${s.tipo === 'circuito' || s.tipo === 'superset' ? 'giri' : 'serie'}${e.stato === 'saltato' ? ' · saltato' : ''}${i === se.idx && se.fase !== 'riscaldamento' ? ' · adesso' : ''}</span></span></button></li>`;
      }).join('')}</ul>`);
  },
  'vai-es'(d) {
    const se = S(); chiudiFoglio();
    se.idx = +d.i; se.fase = 'esercizio'; se.riposo = null; se.timer = null;
    const e = se.es[se.ordine[se.idx]]; if (e.stato === 'saltato') e.stato = 'da fare';
    salva(); render(); window.scrollTo(0, 0);
  },
  spunta(d) { const sp = S().risc.spunte, i = +d.i; const k = sp.indexOf(i); k < 0 ? sp.push(i) : sp.splice(k, 1); salva(); render(); },
  'risc-via'(d) { sblocca(); const r = S().risc; r.fine = Date.now() + d.min * 60000; r.avviato = Date.now(); r.suonato = false; salva(); render(); },
  'risc-stop'() {
    const r = S().risc;
    if (r.avviato && !r.suonato) r.minuti = (r.minuti || 0) + Math.max(0, Math.min(r.fine, Date.now()) - r.avviato) / 60000;
    r.fine = null; r.avviato = null; salva(); render();
  },
  'risc-fine'() { const se = S(); se.fase = 'esercizio'; se.idx = se.ordine.findIndex(id => se.es[id].stato === 'da fare'); if (se.idx < 0) se.idx = 0; salva(); render(); window.scrollTo(0, 0); },
  passo(d) {
    const se = S(), id = idAttuale(), s = specS(idEff(id)), inp = inputDi(id), dir = +d.d;
    if (d.c === 'kg') inp.kg = pesoAccanto(s, inp.kg, dir);
    else if (d.c === 'rip') inp.rip = Math.max(0, inp.rip + dir);
    else if (d.c.startsWith('pkg')) { const i = +d.c.slice(3); inp.parti[i].kg = pesoAccanto(partiDi(s)[i], inp.parti[i].kg, dir); }
    else if (d.c.startsWith('prip')) { const i = +d.c.slice(4); inp.parti[i].rip = Math.max(0, inp.parti[i].rip + dir); }
    else if (d.c === 'mkg' || d.c === 'mrip') { // modifica serie
      const x = se.es[id].serie[modifica.i];
      if (d.c === 'mkg') x.kg = pesoAccanto(s, x.kg, dir); else x.rip = Math.max(0, x.rip + dir);
      salva(); AZ['modifica-serie']({ i: modifica.i }); render(); return;
    }
    salva(); render();
  },
  banda(d) { inputDi(idAttuale()).banda = +d.i; salva(); render(); },
  'serie-fatta'() {
    sblocca();
    const se = S(), id = idAttuale(), s = specS(idEff(id)), inp = inputDi(id), e = se.es[id];
    const x = { t: Date.now() };
    if (s.tipo === 'kg') Object.assign(x, { kg: inp.kg, rip: inp.rip });
    else if (s.tipo === 'elastico') Object.assign(x, { banda: inp.banda, rip: inp.rip });
    else if (s.tipo === 'corpo') x.rip = inp.rip;
    else if (s.tipo === 'superset') x.parti = inp.parti.map(p => ({ kg: p.kg, rip: p.rip }));
    // scalini: segna la serie pesante (nei livelli non toglie XP se è corta) e prepara il peso della prossima
    const sg = suggerisci(idEff(id)), i = e.serie.length;
    const piano = (g, fatta, prossima) => {
      const v = serieDelPiano(g, i);
      if (!g.ponte || (v.banda != null ? fatta.banda !== v.banda : Math.abs(fatta.kg - v.kg) > 0.01)) return;    // hai scelto tu un altro peso: resta quello
      if (i < g.ponte.n) fatta.ponte = true;
      if (i + 1 === g.ponte.n) Object.assign(prossima, serieDelPiano(g, i + 1));
    };
    if (s.tipo === 'kg' || s.tipo === 'elastico') piano(sg, x, inp);
    else if (s.tipo === 'superset') sg.parti.forEach((g, k) => piano(g, x.parti[k], inp.parti[k]));
    e.serie.push(x);
    vibra(40);
    serieCompletata(id);
  },
  'parte-fatta'() { sblocca(); parteFatta(); },
  'plank-via'(d) { sblocca(); ultimoSecondo = null; S().timer = { id: idAttuale(), via: Date.now() + 3000, fine: Date.now() + 3000 + d.sec * 1000 }; salva(); render(); },
  sens(d) {
    const se = S(), e = se.es[se.riposo.id], x = e.serie[e.serie.length - 1];
    x.sens = x.sens === d.s ? undefined : d.s; salva(); render();
  },
  'riposo-agg'(d) { const r = S().riposo; r.fine += d.d * 1000; r.durata = Math.max(5, r.durata + +d.d); if (r.fine > Date.now()) r.suonato = false; salva(); tick(true); },
  'riposo-fine'() {
    const se = S(), id = se.riposo.id;
    if (se.es[id].serie.length < serieTot(id)) { se.fase = 'esercizio'; se.idx = se.ordine.indexOf(id); se.riposo = null; salva(); render(); window.scrollTo(0, 0); }
    else vaiAProssimo();
  },
  prossimo() { vaiAProssimo(); },
  'aggiungi-serie'() {
    const se = S(), id = se.fase === 'riposo' ? se.riposo.id : idAttuale(), e = se.es[id];
    e.extra = (e.extra || 0) + 1; e.stato = 'da fare';
    se.idx = se.ordine.indexOf(id); se.fase = 'esercizio'; se.riposo = null;
    salva(); render();
  },
  salta() {
    const se = S(), e = se.es[idAttuale()];
    e.stato = e.serie.length ? 'fatto' : 'saltato';
    avviso('Esercizio saltato', { a: 'annulla-salta', testo: 'Annulla' });
    ultimoSaltato = se.idx;
    vaiAProssimo();
  },
  'annulla-salta'() {
    const se = S(); if (ultimoSaltato == null || !se) return;
    se.es[se.ordine[ultimoSaltato]].stato = 'da fare'; se.idx = ultimoSaltato; se.fase = 'esercizio'; se.riposo = null;
    $('#avviso').classList.add('nascosto'); salva(); render();
  },
  'modifica-serie'(d) {
    const se = S(), id = se.fase === 'riposo' ? se.riposo.id : idAttuale(), s = specS(idEff(id)), x = se.es[id].serie[+d.i];
    modifica = { i: +d.i };
    let corpo = '';
    if (s.tipo === 'kg') corpo = stepper('mkg', fk(x.kg), 'kg') + stepper('mrip', x.rip, 'ripetizioni');
    else if (s.tipo === 'elastico' || s.tipo === 'corpo') corpo = stepper('mrip', x.rip, 'ripetizioni');
    apriFoglio(`<h2 style="margin:4px 0 8px">Serie ${+d.i + 1}</h2>${corpo}
      <button class="btn primario" data-a="chiudi">Fatto</button>
      <button class="btn pericolo" data-a="elimina-serie" data-i="${d.i}">🗑 Elimina questa serie</button>`);
  },
  chiudi() { chiudiFoglio(); render(); },
  'elimina-serie'(d) {
    const se = S(), id = idAttuale(), e = se.es[id];
    e.serie.splice(+d.i, 1);
    if (e.serie.length < serieTot(id)) e.stato = 'da fare';
    chiudiFoglio(); salva(); render();
  },
  'anteprima-es'(d) { const s = spec(d.id); apriFoglio(`<h2 style="margin:4px 0 8px">${esc(s.nome)}</h2>${htmlTecnica(d.id)}<button class="btn" style="margin-top:14px" data-a="chiudi">Chiudi</button>`); },
  tecnica() {
    const eid = idEff(idAttuale()), s = spec(eid);
    apriFoglio(`<h2 style="margin:4px 0 8px">${esc(s.nome)}</h2>${htmlTecnica(eid)}<button class="btn" style="margin-top:14px" data-a="chiudi">Chiudi</button>`);
  },
  dolore() {
    const id = idAttuale(), e = S().es[id], orig = spec(id);
    let h = `<h2 style="margin:4px 0 8px">🤕 Fa male?</h2><div>${esc(SCHEDA.regole.dolore)}</div>
      <div class="banner">Dolore = all'articolazione (spalla, gomito, ginocchio), pungente o che peggiora. La normale fatica del muscolo va bene.</div>
      <button class="btn primario" data-a="dolore-mappa" data-id="${id}">📍 Segna dove fa male</button>
      <button class="btn" data-a="dolore-meno">Continuo scendendo meno in profondità</button>`;
    if (orig.alternativa && !e.alt) h += `<button class="btn" data-a="dolore-alt">Per oggi faccio: ${esc(orig.alternativa.nome)}</button>`;
    if (e.alt) h += `<button class="btn" data-a="dolore-torna">Torna a ${esc(orig.nome)}</button>`;
    h += `<button class="btn" data-a="chiudi">Chiudi</button>`;
    apriFoglio(h);
  },
  'dolore-meno'() { S().es[idAttuale()].dolore = true; salva(); chiudiFoglio(); avviso('Segnato 🤕 – scendi meno e ascolta il corpo'); render(); },
  'dolore-alt'() {
    const id = idAttuale(), e = S().es[id];
    e.dolore = true; e.alt = spec(id).alternativa.id; e.input = null;
    if (e.serie.length) { e.serieOrig = e.serie; e.serie = []; }
    e.stato = 'da fare'; salva(); chiudiFoglio(); render();
  },
  'dolore-torna'() {
    const e = S().es[idAttuale()];
    e.alt = null; e.input = null; e.serie = e.serieOrig || []; delete e.serieOrig; salva(); chiudiFoglio(); render();
  },
  termina() { chiudiFoglio(); const se = S(); se.faseprima = se.fase === 'fine' ? se.faseprima : se.fase; se.fase = 'fine'; se.riposo = null; salva(); vista = { nome: 'allenamento' }; render(); window.scrollTo(0, 0); },
  'torna-all'() {
    const se = S(); se.note = $('#note')?.value || se.note;
    se.fase = se.faseprima && se.faseprima !== 'riposo' ? se.faseprima : 'esercizio';
    if (se.fase === 'esercizio' && se.es[idAttuale()].stato !== 'da fare') { const nx = prossimoIdx(); if (nx >= 0) se.idx = nx; }
    salva(); render();
  },
  'salva-allenamento'() {
    const note = $('#note').value.trim();
    const rec = recordSessione(note);
    if (!Object.values(rec.esercizi).some(e => e.serie.length)) {
      if (!confirm('Non hai segnato nessuna serie. Chiudere senza salvare?')) return;
    } else dati.storico.unshift(rec);
    dati.sessione = null; salva(); schermoAcceso(false);
    const salvato = dati.storico[0] === rec;
    if (salvato) FESTE.riepilogo(rec, { nuove: () => daSvelare().length });   // si apre sopra la Home; i dati sono già salvati
    vai('home'); if (!FESTE.aperta()) avviso('Allenamento salvato 💪');
    aggiornaTraguardi(true);
  },
  'rivedi-riepilogo'(d) { const r = dati.storico.find(x => x.id === d.id); if (r) FESTE.riepilogo(r); },
  'annulla-allenamento'() {
    if (!confirm('Annullare l\'allenamento? Le serie di oggi non verranno salvate.')) return;
    dati.sessione = null; salva(); chiudiFoglio(); schermoAcceso(false); vai('home');
  },
  dettaglio(d) { vai('dettaglio', { id: d.id }); },
  'elimina-allenamento'(d) {
    if (!confirm('Eliminare questo allenamento dallo storico?')) return;
    dati.storico = dati.storico.filter(r => r.id !== d.id); salva(); vai('storico');
  },
  'guida-es'(d) { vai('guidaEs', { id: d.id }); },
  interruttore(d) { imp()[d.k] = !imp()[d.k]; salva(); render(); },
  'prova-suono'() { sblocca(); bip(880, .1); setTimeout(() => bip(880, .1), 1000); setTimeout(() => bip(880, .1), 2000); setTimeout(() => { bip(1175, .5, .35); vibra([400, 120, 400]); parla('Via! Serie 2'); }, 3000); },
  programma(d) {
    const n = +d.n; if (!SCHEDA.programmi[n] || n === programma()) return;
    cambiaProgramma(n); salva(); render(); aggiornaTraguardi(true);
    const ob = GRADO.obiettivoSett(dati, inizioSettimana());
    avviso(ob !== n ? `Scheda a ${n} giorni. L'obiettivo di ${n} parte da lunedì.` : `Scheda a ${n} giorni ✓`);
  },
  'quarto-no'() { dati.quartoRimandato = Date.now(); salva(); render(); },
  chiusa(d) {
    dati.chiuse = dati.chiuse.includes(d.l) ? dati.chiuse.filter(x => x !== d.l) : [...dati.chiuse, d.l].sort();
    salva(); render(); aggiornaTraguardi(true);
  },
  esporta() { esporta(); },
  importa() { $('#file-importa').click(); },
  'cancella-tutto'() {
    if (!confirm('Cancellare TUTTI i dati (storico e impostazioni)? Non si può annullare.')) return;
    if (!confirm('Sicuro? Consiglio: prima esporta un backup.')) return;
    localStorage.removeItem(CHIAVE); dati = carica(); vai('home');
  },
  aggiorna() { if (nuovoSW) nuovoSW.postMessage('AGGIORNA'); },
  async 'ricarica-app'() {
    // cancella solo i file dell'app in memoria (i tuoi allenamenti restano) e riscarica tutto
    try { for (const g of await navigator.serviceWorker.getRegistrations()) await g.unregister(); for (const k of await caches.keys()) await caches.delete(k); } catch (e) { /* niente */ }
    location.reload();
  },
  'applica-cal'(d) {
    const c = calibra(d.id); if (!c || c.ok) return;
    const inp = inputDi(d.id);
    if (c.kg != null) inp.kg = c.kg; else inp.banda = c.banda;
    salva(); render(); avviso('Prossima serie: ' + (c.kg != null ? fk(c.kg) + ' kg' : imp().elastici[c.banda]));
  },
  'nota-es'(d) {
    const id = d.id || idAttuale(), e = S().es[id];
    apriFoglio(`<h2 style="margin:4px 0 4px">📝 Nota – ${esc(specS(idEff(id)).nome)}</h2><div class="tenue piccolo">Sensazioni, macchina, regolazioni, dove lo senti… Finisce nell'export per l'analisi.</div>
      <textarea id="nota-es" placeholder="es. sento più il ginocchio che il quadricipite, fiatone a fine serie, sedile al buco 4…">${esc(e.nota || '')}</textarea>
      <button class="btn primario" style="margin-top:10px" data-a="salva-nota" data-id="${id}">Salva</button><button class="btn" data-a="chiudi">Annulla</button>`);
    setTimeout(() => $('#nota-es')?.focus(), 50);
  },
  'salva-nota'(d) { S().es[d.id].nota = $('#nota-es').value.trim(); salva(); chiudiFoglio(); render(); avviso('Nota salvata'); },
  'nessun-dolore'(d) { S().es[d.id].dolorCheck = 'no'; salva(); render(); },
  'dolore-mappa'(d) { nd = { es: d.id || idAttuale(), macro: null, zonaTmp: null, zona: null, tipo: null, intensita: null, quando: QUANDO_DOLORE[0] }; foglioDolore(); },
  macro(d) { if (!nd) return; nd.macro = d.macro || null; nd.zonaTmp = null; nd.anima = !!d.macro; foglioDolore(); },
  'zona-tmp'(d) {
    nd.zonaTmp = d.zona;
    const f = $('#foglio');
    CORPO.evidenzia(f, d.zona);
    f.querySelectorAll('.chip[data-zona]').forEach(c => c.classList.toggle('scelto', c.dataset.zona === d.zona));
    $('#zona-scelta').textContent = CORPO.nome(d.zona);
    $('#zona-ok').disabled = false;
  },
  'zona-ok'() { if (!nd.zonaTmp) return; nd.zona = nd.zonaTmp; foglioDolore(); },
  nd(d) {
    nd.nota = $('#nd-nota') ? $('#nd-nota').value : nd.nota;
    nd[d.c] = d.c === 'intensita' ? +d.v : (d.v || null);
    foglioDolore();
  },
  'salva-dolore'() {
    nd.nota = ($('#nd-nota') ? $('#nd-nota').value : '').trim();
    if (!nd.tipo || !nd.intensita) { avviso('Scegli che dolore è e quanto è forte'); return; }
    const voce = { zona: nd.zona, tipo: nd.tipo, intensita: nd.intensita, quando: nd.quando, nota: nd.nota, t: Date.now() };
    doloriDi(nd.es).push(voce);
    if (nd.es !== 'generale') { const e = S().es[nd.es]; e.dolore = true; delete e.dolorCheck; }
    salva(); render();
    const base = CORPO.gruppo(nd.zona);
    const info = nd.es !== 'generale' ? ((SCHEDA.dettagli[idEff(nd.es)] || {}).infortuni || []).find(x => x.zone.includes(base)) : null;
    const forte = voce.intensita >= 6 || voce.tipo.startsWith('Pungente') || voce.tipo === 'Formicolio';
    if (info || forte) {
      const alt = nd.es !== 'generale' && spec(nd.es).alternativa;
      apriFoglio(`<h2 style="margin:4px 0 8px">💡 Cosa può essere</h2>${info ? `<div>${esc(info.testo)}</div>` : ''}
        ${forte ? `<div class="banner" style="margin-top:12px">⚠️ Dolore ${voce.intensita >= 6 ? 'forte' : voce.tipo.toLowerCase()}: per oggi non insistere con questo esercizio${alt ? ' (puoi passare all\'esercizio vecchio con «Fa male?»)' : ''}. Se domani c'è ancora, lo guardiamo nell'analisi della settimana.</div>` : ''}
        <button class="btn primario" style="margin-top:12px" data-a="chiudi">Ho capito</button>`);
    } else { chiudiFoglio(); avviso('Dolore segnato'); }
    nd = null;
  },
  'elimina-dolore'(d) { const l = doloriDi(d.id); l.splice(+d.i, 1); if (d.id !== 'generale' && !l.length) delete S().es[d.id].dolore; salva(); render(); },
  misure() { foglioMisure(); },
  'salva-misure'() {
    const num = id => { const v = parseFloat(String($('#m-' + id).value || '').replace(',', '.')); return isNaN(v) ? null : v; };
    const data = $('#m-data').value, oggi = isoGiorno(Date.now());
    if (!data || data > oggi) { avviso('Scegli una data fino a oggi'); return; }
    // oggi = adesso; un altro giorno = quella mattina
    const t = data === oggi ? Date.now() : new Date(data + 'T07:30:00').getTime();
    const peso = num('peso'), m = {};
    if (peso != null && !(peso > 30 && peso < 250)) { avviso('Il peso va scritto in kg'); return; }
    for (const c of CIRC) { const v = num(c); if (v != null) { if (!(v > 15 && v < 200)) { avviso(MISURE_INFO[c][0] + ': scrivi i centimetri'); return; } m[c] = v; } }
    if (peso == null && !Object.keys(m).length) { avviso('Scrivi almeno un valore'); return; }
    const g0 = giornoMs(t);
    if (peso != null) {
      dati.pesate = dati.pesate.filter(p => giornoMs(p.t) !== g0);
      dati.pesate.push({ t, kg: peso }); dati.pesate.sort((a, b) => b.t - a.t);
      dati.profilo.peso = dati.pesate[0].kg;
    }
    if (Object.keys(m).length) {
      const stesso = dati.misure.find(x => giornoMs(x.t) === g0);      // stesso giorno: completa la voce
      if (stesso) Object.assign(stesso, m); else { const n = { t }; for (const c of CIRC) n[c] = m[c] ?? null; dati.misure.push(n); }
      dati.misure.sort((a, b) => a.t - b.t);
    }
    salva(); chiudiFoglio(); render(); avviso('Salvato ✓');
    aggiornaTraguardi(true);
  },
  'elimina-misura'(d) {
    if (!confirm('Togliere questa voce?')) return;
    if (d.tipo === 'p') { dati.pesate = dati.pesate.filter(p => p.t !== +d.t); dati.profilo.peso = dati.pesate[0] ? dati.pesate[0].kg : dati.profilo.peso; }
    else dati.misure = dati.misure.filter(m => m.t !== +d.t);
    salva(); foglioMisure(); render();
  },
  'foto-fatte'() { dati.fotoFatte[inizioSettimana()] = Date.now(); salva(); render(); aggiornaCampanella(); avviso('Foto fatte 📸 – restano sul tuo telefono'); aggiornaTraguardi(true); },
  campanella() { foglioCampanella(); },
  'giorno-zero'() {
    const v = $('#giorno-zero').value;
    if (!v) return;
    imp().giornoZero = v; salva(); render(); avviso('Giorno zero: ' + v.split('-').reverse().join('/'));
  },
  'festa-chiudi'() { $('#festa').classList.add('nascosto'); },
  svela() { apriCarte(); },
  'carta-gira'() { giraCarta(); },
  'carta-avanti'() { cartaAvanti(); },
  'carte-chiudi'(d) { chiudiCarte(d.v); },
  'togli-modifiche'() { if (!confirm('Tornare a serie e ripetizioni della scheda originale?')) return; dati.modifiche = {}; salva(); render(); },
  'analisi-letta'(d) { const a = dati.analisi.find(x => x.id === d.id); if (a) { a.letta = true; salva(); } chiudiFoglio(); vai('stats'); aggiornaTraguardi(true); },
  'trag-info'(d) { const el = document.querySelector(`[data-trag="${d.id}"]`); if (el) el.classList.toggle('aperto'); }
};
let modifica = { i: 0 }, ultimoSaltato = null;

document.addEventListener('click', e => {
  sblocca();
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const f = AZ[b.dataset.a];
  if (f) { e.preventDefault(); f(b.dataset, b); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.impDischetti != null) { imp().dischettiCavi = t.value.trim(); salva(); }
  if (t.dataset.imp) { const v = parseFloat(String(t.value).replace(',', '.')); if (!isNaN(v) && v >= 0) { imp()[t.dataset.imp] = v; salva(); } }
  if (t.dataset.prof) { const k = t.dataset.prof; dati.profilo[k] = k === 'obiettivo' ? t.value.trim() : (parseFloat(t.value) || null); salva(); }
  if (t.dataset.impElastico) { imp().elastici[+t.dataset.impElastico] = t.value.trim() || IMP_DEFAULT.elastici[+t.dataset.impElastico]; salva(); }
  if (t.id === 'file-importa' && t.files[0]) importa(t.files[0]);
  if (t.id === 'giorno-zero') AZ['giorno-zero']();
});

/* ================= BACKUP ================= */
async function esporta() {
  const oggi = new Date().toISOString().slice(0, 10);
  // versione 3: in più misure, traguardi, date degli export e riscaldamento negli allenamenti (i file vecchi si importano lo stesso)
  const ora = Date.now();
  const contenuto = JSON.stringify({ app: 'coach-palestra', tipo: 'backup', versione: 3, versioneApp: VERSIONE_APP, esportato: new Date().toISOString(), profilo: dati.profilo, pesate: dati.pesate, misure: dati.misure,
    scheda: SCHEDA.nome, storico: dati.storico, impostazioni: dati.impostazioni, modifiche: dati.modifiche, override: dati.override, traguardi: dati.traguardi, esportazioni: dati.esportazioni.concat(ora),
    programmi: dati.programmi, chiuse: dati.chiuse, fotoFatte: dati.fotoFatte, analisiRicevute: dati.analisi.map(a => a.id), sessioneInCorso: dati.sessione }, null, 1);
  const fatto = () => { dati.ultimoExport = ora; if (!dati.esportazioni.includes(ora)) dati.esportazioni.push(ora); salva(); if (vista.nome === 'home' || vista.nome === 'impostazioni') render(); aggiornaCampanella(); aggiornaTraguardi(true); };
  const nome = `palestra_${oggi}`;
  const tenta = async (file) => { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Backup palestra' }); return true; } return false; };
  try {
    if (await tenta(new File([contenuto], nome + '.json', { type: 'application/json' }))) return fatto();
    if (await tenta(new File([contenuto], nome + '.txt', { type: 'text/plain' }))) return fatto();
  } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([contenuto], { type: 'application/json' }));
  a.download = nome + '.json'; a.click();
  fatto(); avviso('File salvato nei Download');
}
async function importa(file) {
  try {
    const d = JSON.parse(await file.text());
    if (d.app === 'coach-palestra' && d.tipo === 'analisi') return importaAnalisi(d);
    if (d.app === 'coach-palestra' && d.tipo === 'misure') return importaMisure(d);
    if (d.app !== 'coach-palestra' || !Array.isArray(d.storico)) throw new Error('formato');
    if (!confirm(`Il backup contiene ${d.storico.length} allenamenti. Sostituire i dati attuali (${dati.storico.length} allenamenti)?`)) return;
    dati.storico = d.storico; dati.impostazioni = Object.assign({}, IMP_DEFAULT, d.impostazioni || {});
    if (d.profilo) dati.profilo = d.profilo;
    if (d.pesate) dati.pesate = d.pesate;
    if (d.modifiche) dati.modifiche = d.modifiche;
    if (d.override) dati.override = d.override;
    if (Array.isArray(d.misure)) dati.misure = d.misure;
    if (Array.isArray(d.esportazioni)) dati.esportazioni = [...new Set([...dati.esportazioni, ...d.esportazioni])].sort((a, b) => a - b);
    if (d.programmi) dati.programmi = programmiValidi(d.programmi);
    if (Array.isArray(d.chiuse)) dati.chiuse = d.chiuse.filter(x => /^\d{4}-\d\d-\d\d$/.test(x));
    if (d.fotoFatte) Object.assign(dati.fotoFatte, d.fotoFatte);
    // traguardi: si tiene la data più vecchia; poi si ricalcolano sullo storico importato
    for (const [id, t] of Object.entries(d.traguardi || {})) if (!dati.traguardi[id] || t < dati.traguardi[id]) dati.traguardi[id] = t;
    delete dati.gradoVisto;   // il grado del backup non è una salita: niente festa
    salva(); aggiornaTraguardi(false); avviso('Backup importato'); vai('home');
  } catch (e) { avviso('Questo file non è un backup di Coach Palestra'); }
}

/* file di sole misure preparato dal coach: { app, tipo: 'misure', data: 'AAAA-MM-GG', peso, misure: { vita, collo, … } }.
   Aggiunge o corregge le misure di quel giorno e non tocca altro. */
function importaMisure(d) {
  const t = new Date(d.data + 'T07:30:00').getTime();
  if (isNaN(t)) throw new Error('formato');
  const g0 = giornoMs(t), m = {}, buono = (v, a, b) => typeof v === 'number' && v > a && v < b;
  for (const c of CIRC) if (buono((d.misure || {})[c], 15, 200)) m[c] = d.misure[c];
  if (buono(d.peso, 30, 250)) {
    dati.pesate = dati.pesate.filter(p => giornoMs(p.t) !== g0);
    dati.pesate.push({ t, kg: d.peso }); dati.pesate.sort((a, b) => b.t - a.t);
    dati.profilo.peso = dati.pesate[0].kg;
  }
  if (Object.keys(m).length) {
    const stesso = dati.misure.find(x => giornoMs(x.t) === g0);
    if (stesso) Object.assign(stesso, m); else { const n = { t }; for (const c of CIRC) n[c] = m[c] ?? null; dati.misure.push(n); }
    dati.misure.sort((a, b) => a.t - b.t);
  }
  salva(); vai('home'); avviso('Misure del ' + new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) + ' aggiunte ✓');
  aggiornaTraguardi(true);
}
function importaAnalisi(d) {
  d.id = d.id || ('analisi_' + (d.data || new Date().toISOString().slice(0, 10)));
  dati.analisi = dati.analisi.filter(a => a.id !== d.id);
  d.letta = false; d.ricevuta = Date.now();
  dati.analisi.unshift(d);
  const t = Date.now();
  // correzioni: pesi segnati male negli allenamenti passati, es. { "military": { "20": 21.5 } }; una volta sola per esercizio
  for (const [id, mappa] of Object.entries(d.correzioni || {})) for (const r of dati.storico) {
    const e = r.esercizi[id];
    if (!e || e.corretto || (d.correggiFinoA && r.inizio > d.correggiFinoA)) continue;
    for (const x of e.serie) if (typeof mappa[x.kg] === 'number') x.kg = mappa[x.kg];
    e.corretto = true;
  }
  // pesi: kg / banda valgono per la prossima volta; serie, ripetizioni e recupero cambiano la scheda finché il coach non li ricambia
  for (const blocco of [d.pesi || {}, d.scheda || {}]) for (const [id, v] of Object.entries(blocco)) {
    if (!spec(id)) continue;
    const mod = {};
    for (const k of CAMPI_SCHEDA) if (typeof v[k] === 'number' && v[k] > 0) mod[k] = v[k];
    if (Object.keys(mod).length) dati.modifiche[id] = Object.assign({}, dati.modifiche[id], mod, { motivo: v.motivo || '', t });
    if (v.kg != null || v.banda != null) dati.override[id] = Object.assign({ t }, { kg: v.kg, banda: v.banda, motivo: v.motivo });
  }
  salva(); avviso('Note del coach importate 🧑‍🏫'); vai('stats');
  aggiornaTraguardi(true);
}

/* ================= TRAGUARDI ================= */
/* Ricalcola i traguardi su tutti i dati; quelli nuovi si salvano con la data vera in cui sono stati raggiunti.
   Un traguardo salvato non si toglie più. (Aggancio per il livello: qui si potranno sommare i punti della rarità.) */
/* i traguardi contano dal giorno zero: quelli sbloccati prima (con allenamenti vecchi) si tolgono */
function pulisciTraguardi(d) {
  const z = Date.parse(((d.impostazioni && d.impostazioni.giornoZero) || '2026-12-21') + 'T00:00:00');
  if (!isFinite(z)) return;
  for (const [id, t] of Object.entries(d.traguardi || {})) if (!(t >= z)) delete d.traguardi[id];
  if (Array.isArray(d.daSvelare)) d.daSvelare = d.daSvelare.filter(id => d.traguardi[id]);
}
function aggiornaTraguardi(mostra) {
  pulisciTraguardi(dati);
  let nuovi = [];
  try { nuovi = TRAGUARDI.nuovi(dati, dati.traguardi); } catch (e) { console.warn('traguardi', e); return []; }
  if (!nuovi.length) return [];
  for (const t of nuovi) { dati.traguardi[t.id] = t.data; if (!dati.daSvelare.includes(t.id)) dati.daSvelare.push(t.id); }
  salva();
  if (vista.nome === 'home' || vista.nome === 'progressi') render();   // il numero dei traguardi in Home si aggiorna subito
  // XP: const punti = nuovi.reduce((a, t) => a + TRAGUARDI.PUNTI[t.rarita], 0);  ← da collegare al livello quando ci sarà
  return nuovi;
}
/* ---------- carte dei traguardi (Umberto, 22/12): i traguardi raggiunti restano coperti finché non li scopri
   dalla Home; una carta alla volta, si gira toccandola, poi «Avanti»; scoperta, finisce nella pagina dei traguardi ---------- */
function daSvelare() {
  const ok = id => dati.traguardi[id] && typeof TRAGUARDI !== 'undefined' && TRAGUARDI.L.some(t => t.id === id);
  return dati.daSvelare.filter(ok);
}
let carte = null;   // { lista: [traguardi], i, girata }
function apriCarte() {
  const ids = daSvelare();
  if (!ids.length) return;
  const per = id => TRAGUARDI.L.find(t => t.id === id);
  const ordine = { comune: 0, noncomune: 1, raro: 2, epico: 3, leggendario: 4 };
  carte = { lista: ids.map(per).sort((a, b) => ordine[a.rarita] - ordine[b.rarita]), i: 0, girata: false };   // le più rare alla fine
  let el = $('#carte');
  if (!el) { el = document.createElement('div'); el.id = 'carte'; document.body.appendChild(el); }
  disegnaCarta();
}
function disegnaCarta() {
  const el = $('#carte'), { lista, i, girata } = carte, t = lista[i], ultima = i === lista.length - 1;
  const quando = new Date(dati.traguardi[t.id]).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  el.className = 'carte-velo';
  el.innerHTML = `<div class="carte-conta">${i + 1} / ${lista.length}</div>
    <div class="carta-trag ${girata ? 'girata' : ''} r-${t.rarita}" data-a="carta-gira">
      <div class="faccia dorso"><div class="dorso-motivo"></div>${medagliaTraguardo(null, false, 96)}<b>Traguardo sbloccato</b><span>Tocca per scoprirlo</span></div>
      <div class="faccia fronte"><div class="raggi"></div><div class="rarita-nome">${esc(TRAGUARDI.RARITA[t.rarita])}</div>${medagliaTraguardo(t.rarita, true, 112)}
        <b class="nome">${esc(t.nome)}</b><div class="desc">${esc(t.desc)}</div><div class="quando">${quando}</div></div></div>
    <div class="carte-azioni">${!girata ? '<button class="btn" data-a="carta-gira">Gira la carta</button>'
      : ultima ? `<button class="btn primario" data-a="carte-chiudi" data-v="progressi">Vai ai traguardi</button><button class="btn" data-a="carte-chiudi">Chiudi</button>`
      : `<button class="btn primario" data-a="carta-avanti">Avanti</button>`}</div>`;
}
function giraCarta() {
  if (!carte || carte.girata) return;
  carte.girata = true;
  const t = carte.lista[carte.i];
  dati.daSvelare = dati.daSvelare.filter(id => id !== t.id);   // scoperta: ora è nella pagina dei traguardi
  salva();
  const forte = t.rarita === 'epico' || t.rarita === 'leggendario';
  vibra(forte ? [60, 40, 60, 40, 140] : [50, 30, 80]); bip(1320, .12); setTimeout(() => bip(forte ? 1980 : 1760, .18), 140);
  disegnaCarta();
}
function cartaAvanti() { if (!carte) return; carte.i++; carte.girata = false; disegnaCarta(); }
function chiudiCarte(dove) {
  $('#carte')?.remove(); carte = null;
  if (dove) vai(dove); else render();
}
let timerFesta;
function festa(nuovi, titolo) {
  const f = $('#festa'); if (!f) return;
  const t = nuovi[0];
  f.innerHTML = `<div class="festa-box r-${t.rarita}" data-a="festa-chiudi"><div class="coriandoli">${'<i></i>'.repeat(14)}</div>
    <div class="etichetta">${titolo || (nuovi.length > 1 ? nuovi.length + ' traguardi sbloccati!' : 'Traguardo sbloccato!')}</div>
    <div class="festa-ico">${t.icona}</div><b class="festa-nome">${esc(t.nome)}</b><div class="tenue piccolo">${esc(t.desc)}</div>
    ${nuovi.length > 1 ? `<div class="piccolo" style="margin-top:8px">${nuovi.slice(1, 5).map(x => x.icona + ' ' + esc(x.nome)).join(' · ')}${nuovi.length > 5 ? ' e altri ' + (nuovi.length - 5) : ''}</div>` : ''}
    <button class="btn primario stretto" style="margin-top:12px" data-a="nav" data-v="progressi">Vedi i traguardi</button></div>`;
  f.classList.remove('nascosto');
  vibra([60, 40, 60, 40, 120]); bip(1320, .12); setTimeout(() => bip(1760, .18), 140);
  clearTimeout(timerFesta); timerFesta = setTimeout(() => f.classList.add('nascosto'), 6500);
}

/* ================= SERVICE WORKER (offline + aggiornamenti) ================= */
let nuovoSW = null;
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    const controlla = w => w.addEventListener('statechange', () => {
      if (w.state === 'installed' && navigator.serviceWorker.controller) { nuovoSW = w; avviso('Nuova versione disponibile', { a: 'aggiorna', testo: 'Aggiorna' }); }
    });
    if (reg.waiting && navigator.serviceWorker.controller) { nuovoSW = reg.waiting; avviso('Nuova versione disponibile', { a: 'aggiorna', testo: 'Aggiorna' }); }
    reg.addEventListener('updatefound', () => controlla(reg.installing));
  }).catch(() => { /* offline al primo avvio */ });
  let ricaricato = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!ricaricato) { ricaricato = true; location.reload(); } });
}

if (S()) schermoAcceso(true);
// il primo disegno aspetta tutti i file (grado.js e traguardi.js si caricano dopo app.js)
addEventListener('DOMContentLoaded', () => {
render();
// prima apertura della 3.0: i traguardi si calcolano dal giorno zero, con le date vere
if (!dati.traguardiPronti) {
  dati.traguardiPronti = true;
  aggiornaTraguardi();
  salva();
} else aggiornaTraguardi();
// 3.2.1, una volta sola: i traguardi salvati dalla 3.0 il giorno zero contando anche gli allenamenti di prima
// (es. «Il ritorno» del 21/12) si tolgono se, contando solo dal giorno zero, non sono raggiunti
if (!dati.traguardiRicontrollati) {
  dati.traguardiRicontrollati = true;
  try {
    const res = TRAGUARDI.calcola(dati);
    for (const id of Object.keys(dati.traguardi)) if (res[id] && !res[id].data) delete dati.traguardi[id];
    dati.daSvelare = dati.daSvelare.filter(id => dati.traguardi[id]);
  } catch (e) { console.warn('traguardi', e); }
  salva(); render();
}
});
