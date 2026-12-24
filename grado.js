/* Coach Palestra – statistiche, gradi e livello (3.0).
   Solo calcoli, niente schermate: GRADO.calcola(dati, { scheda, oggi }) restituisce tutto.
   Le soglie (OB) e i pesi (PESI) sono qui in cima: per ribilanciare si cambiano solo quelli.

   Idea (decisa con Umberto il 21/12/2026):
   - F = il suo punto di partenza (giorno zero), A = l'obiettivo (verde), S = ottimo (oro), S++ = il massimo.
   - Ogni statistica ha punti 0–100 con i decimali; il grado si legge dai punti (tabella GRADI).
   - Tra F e A c'è una distanza minima («span»), così l'errore del metro non fa ballare il grado.
   - Le statistiche possono scendere; il grado mostrato scende solo 2 punti sotto la soglia (isteresi).
   - Il livello (XP) sale soltanto. */
(function (glob) {
  'use strict';
  const GIORNO = 864e5, SETT = 7 * GIORNO;

  /* ---------- tabelle da ribilanciare ---------- */
  const GRADI = [['F', 0], ['E', 7.5], ['D', 15], ['D+', 22.5], ['C', 30], ['C+', 37.5], ['B', 45], ['B+', 52.5],
    ['A', 60], ['A+', 68], ['A++', 76], ['S', 85], ['S+', 92], ['S++', 99.5]];
  const P_A = 60, P_S = 85, P_SS = 100;
  // colore di ogni grado: da F rosso, passando per arancio e giallo, ad A verde; S oro
  const TINTE = ['#ef4444', '#f2603a', '#f97316', '#fb9a2c', '#f5b82e', '#e3cc36', '#bfd645', '#86d45c',
    '#34d399', '#22c58b', '#10b981', '#f5c542', '#ffd45e', '#ffe38a'];
  const ISTERESI = 2.5;                       // punti sotto la soglia prima di scendere di grado

  // h = altezza in cm: braccio, petto e coscia sono proporzionati all'altezza
  const OB = {
    grasso: { A: 13, S: 10, SS: 9, span: 4 },               // % (formula Marina USA)
    ffmi: { A: 21, S: 22, SS: 22.5, span: 1.2 },            // kg magri / m²
    vspalle: { A: 1.44, S: 1.54, SS: 1.618, span: 0.08 },    // spalle ÷ vita
    braccio: { A: 0.205, S: 0.217, SS: 0.228, span: 0.012, h: true },   // 35,5 / 37,5 / 39,5 cm a 173 cm
    petto: { A: 0.548, S: 0.566, SS: 0.584, span: 0.025, h: true },     // 95 / 98 / 101 cm
    coscia: { A: 0.345, S: 0.356, SS: 0.368, span: 0.012, h: true },    // 59,7 / 61,6 / 63,7 cm
    // forza: massimale stimato ÷ peso corporeo (manubri: un manubrio)
    squat: { A: 1.25, S: 1.5, SS: 1.75, span: 0.15 },
    trapbar: { A: 1.5, S: 1.75, SS: 2.0, span: 0.15 },
    pancamanubri: { A: 0.4, S: 0.47, SS: 0.55, span: 0.06 },
    trazioni: { A: 1.333, S: 1.5, SS: 1.667, span: 0.12 },   // 10 / 15 / 20 trazioni a corpo libero
    // progressi per i gradi dei muscoli: massimale stimato ÷ quello di partenza
    progresso: { A: 1.5, S: 1.85, SS: 2.1, span: 0.5 }
  };
  // costanza: valore 0–1 (vedi costanzaAl); ancore fisse, non dipende dalla partenza
  const ANC_COSTANZA = [[0.1, 0], [0.8, P_A], [0.92, P_S], [1, P_SS]];   // 2 a settimana ≈ D, settimane complete per un anno = S++
  const PESI = { massa: 0.25, definizione: 0.25, proporzioni: 0.2, forza: 0.15, costanza: 0.15 };
  const PESI_PROP = { vspalle: 0.5, braccio: 0.2, petto: 0.15, coscia: 0.15 };
  const LIFT_FORZA = ['squat', 'trapbar', 'pancamanubri', 'trazioni'];
  const MUSCOLI = {
    petto: { es: ['pancamanubri', 'panca30', 'dips', 'crocicavo'], circ: 'petto' },
    schiena: { es: ['trazioni', 'chinup', 'rematoremanubrio'], circ: null },
    spalle: { es: ['shoulderpress', 'alzate', 'alzatecavo', 'facepull'], circ: 'spalle' },
    braccia: { es: ['curlez', 'curlcavo', 'pushdown', 'frenchez', 'estensionecavo'], circ: 'braccio' },
    gambe: { es: ['squat', 'trapbar', 'rumeni', 'affondi', 'legext', 'legcurl'], circ: 'coscia' }
  };
  const NOMI = { massa: 'Massa muscolare', definizione: 'Definizione', proporzioni: 'Proporzioni', forza: 'Forza', costanza: 'Costanza' };
  const RIR = { facile: 4, giusto: 2, duro: 0.5 };
  const AIUTO_ELASTICO = [32, 24, 16, 9];   // kg tolti da ogni elastico, dal più spesso; l'ultimo della lista = senza

  /* ---------- quanti giorni a settimana e settimane di chiusura ----------
     dati.programmi = [{ da: ms, n: 3 o 4 }]: ogni settimana si giudica con la scheda che c'era in quel momento
     (se cambia a metà settimana vale l'obiettivo più basso). dati.chiuse = ['AAAA-MM-GG'] = lunedì delle settimane
     con la palestra chiusa: non contano mai contro. */
  const isoG = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function obiettivoSett(dati, l) {
    const p = (Array.isArray(dati.programmi) ? dati.programmi : []).filter(x => x && (x.n === 3 || x.n === 4) && isFinite(x.da)).sort((a, b) => a.da - b.da);
    if (!p.length) return 3;
    const fine = lunedi(l + 8 * GIORNO), prima = p.filter(x => x.da <= l).pop();
    const attivi = p.filter(x => x.da > l && x.da < fine).concat(prima || (p[0].da >= fine ? p[0] : []));
    return Math.min(...attivi.map(x => x.n));
  }
  const settChiusa = (dati, l) => Array.isArray(dati.chiuse) && dati.chiuse.includes(isoG(l));
  // punteggio della settimana secondo l'obiettivo: con 3 giorni, 3 su 3 vale il massimo
  const PUNTI_SETT = { 3: [0, 0.35, 0.7, 1], 4: [0, 0.25, 0.55, 0.85, 1] };

  /* ---------- utilità ---------- */
  // oltre 15 ripetizioni la stima del massimale è meno sicura: contano metà, fino a 25 (la doppia progressione sui cavi leggeri arriva a 20)
  const ripUtili = r => Math.min(r, 15) + 0.5 * Math.max(0, Math.min(r, 25) - 15);
  const gInizio = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const gFine = t => gInizio(t) + GIORNO - 1;
  const _lun = new Map();
  const lunedi = t => {                               // lunedì 00:00 della settimana di t (con memoria: si chiama spesso)
    const k = Math.floor(t / 36e5);
    let v = _lun.get(k);
    if (v === undefined) { const d = new Date(gInizio(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); v = d.getTime(); if (_lun.size > 50000) _lun.clear(); _lun.set(k, v); }
    return v;
  };
  const tra = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : (typeof v === 'string' && v.trim() !== '' && isFinite(+v.replace(',', '.')) ? +v.replace(',', '.') : null);
  const media = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const tondo = (v, d = 1) => v == null ? null : Math.round(v * 10 ** d) / 10 ** d;

  function grassoMarina(vita, collo, h) {
    if (!(vita > collo && collo > 0 && h > 0)) return null;
    const bf = 495 / (1.0324 - 0.19077 * Math.log10(vita - collo) + 0.15456 * Math.log10(h)) - 450;
    return isFinite(bf) ? tra(bf, 2, 60) : null;
  }
  function vitaPerGrasso(bf, collo, h) {            // inversa della formula: la vita che dà quel grasso
    const l = (1.0324 + 0.15456 * Math.log10(h) - 495 / (bf + 450)) / 0.19077;
    return collo + 10 ** l;
  }

  /* ancore di una statistica: F = partenza, ma almeno «span» prima di A */
  function ancore(ob, partenza, h) {
    const k = ob.h ? h : 1, A = ob.A * k, S = ob.S * k, SS = ob.SS * k, span = ob.span * k;
    const su = SS > A;
    let F = partenza == null ? A - (su ? span : -span) : (su ? Math.min(partenza, A - span) : Math.max(partenza, A + span));
    return [[F, 0], [A, P_A], [S, P_S], [SS, P_SS]];
  }
  function puntiDa(v, anc) {
    if (v == null || !isFinite(v)) return null;
    const su = anc[anc.length - 1][0] > anc[0][0], s = su ? 1 : -1, x = s * v;
    if (x <= s * anc[0][0]) return 0;
    for (let i = 1; i < anc.length; i++) {
      const x0 = s * anc[i - 1][0], x1 = s * anc[i][0];
      if (x <= x1) return anc[i - 1][1] + (anc[i][1] - anc[i - 1][1]) * (x - x0) / (x1 - x0);
    }
    return P_SS;
  }
  function valoreDa(p, anc) {                       // inversa di puntiDa
    p = tra(p, 0, P_SS);
    for (let i = 1; i < anc.length; i++) if (p <= anc[i][1]) {
      const [v0, p0] = anc[i - 1], [v1, p1] = anc[i];
      return v0 + (v1 - v0) * (p - p0) / (p1 - p0);
    }
    return anc[anc.length - 1][0];
  }
  function gradoDa(p) {
    if (p == null) return null;
    let i = 0;
    while (i + 1 < GRADI.length && p >= GRADI[i + 1][1]) i++;
    return i;
  }
  function infoGrado(i, p) {
    if (i == null) return { grado: '?', colore: 'nessuno', prossimo: null, mancano: null, frazione: 0 };
    const [g, soglia] = GRADI[i], dopo = GRADI[i + 1];
    return {
      grado: g, colore: i >= 11 ? 'oro' : i >= 8 ? 'verde' : 'base', tinta: TINTE[i],
      prossimo: dopo ? dopo[0] : null, mancano: dopo ? tondo(Math.max(0, dopo[1] - p), 1) : 0,
      frazione: dopo ? tra((p - soglia) / (dopo[1] - soglia), 0, 1) : 1
    };
  }
  /* grado con isteresi lungo una serie di punti (in ordine di tempo) */
  function gradoConIsteresi(serie) {
    let g = null;
    for (const p of serie) {
      if (p == null) continue;
      const n = gradoDa(p);
      if (g == null || n > g) g = n;
      else while (g > n && p < GRADI[g][1] - ISTERESI) g--;
    }
    return g;
  }

  /* ---------- lettura dei dati ---------- */
  function prepara(dati, opt) {
    const sc = opt.scheda || glob.SCHEDA || { esercizi: {} };
    const spec = id => (sc.esercizi && sc.esercizi[id]) || (sc.alternative && sc.alternative[id]) || null;
    const imp = dati.impostazioni || {};
    const h = num(dati.profilo && dati.profilo.altezza);
    const g0txt = imp.giornoZero || '';
    let g0 = Date.parse(g0txt + 'T00:00:00');
    if (!isFinite(g0)) g0 = 0;
    const oggi = opt.oggi != null ? opt.oggi : Date.now();
    const elastici = Array.isArray(imp.elastici) && imp.elastici.length ? imp.elastici : ['', '', '', '', ''];
    const aiuto = b => { const last = elastici.length - 1; b = num(b) ?? 0; if (b >= last) return 0; return AIUTO_ELASTICO[tra(Math.round(b), 0, AIUTO_ELASTICO.length - 1)] ?? 0; };

    const pesate = (dati.pesate || []).map(p => ({ t: num(p.t), kg: num(p.kg) }))
      .filter(p => p.t != null && p.kg > 25 && p.kg < 300 && p.t <= gFine(oggi)).sort((a, b) => a.t - b.t);
    const CAMPI = ['vita', 'collo', 'spalle', 'petto', 'braccio', 'coscia'];
    const LIMITI = { vita: [50, 200], collo: [25, 70], spalle: [70, 180], petto: [60, 170], braccio: [18, 60], coscia: [30, 100] };
    const misure = {};
    for (const c of CAMPI) misure[c] = (dati.misure || []).map(m => ({ t: num(m.t), v: num(m[c]) }))
      .filter(m => m.t != null && m.v != null && m.v >= LIMITI[c][0] && m.v <= LIMITI[c][1] && m.t <= gFine(oggi)).sort((a, b) => a.t - b.t);

    // allenamenti dopo il giorno zero, al massimo uno valido al giorno
    const nSerie = r => Object.entries(r.esercizi || {}).reduce((a, [id, e]) => {
      const s = spec(id), n = e && Array.isArray(e.serie) ? e.serie.filter(Boolean).length : 0;
      return a + (s && (s.tipo === 'superset' || s.tipo === 'circuito') && s.parti ? n * s.parti.length : n);
    }, 0);
    const perGiorno = new Map();
    for (const r of (dati.storico || [])) {
      const t = num(r.inizio);
      if (t == null || t < g0 || t > gFine(oggi) || !r.esercizi) continue;
      const n = nSerie(r);
      const g = gInizio(t), x = perGiorno.get(g);
      if (!x || n > x.n) perGiorno.set(g, { r, t, n });
    }
    const sedute = [...perGiorno.values()].sort((a, b) => a.t - b.t);
    const valide = sedute.filter(s => s.n >= 6);
    const settimane = [];
    if (g0) for (let l = lunedi(g0); l <= gFine(oggi) + SETT; l = lunedi(l + 8 * GIORNO)) settimane.push(l);
    const perSett = new Map();
    for (const s of valide) { const l = lunedi(s.t); if (!perSett.has(l)) perSett.set(l, []); perSett.get(l).push(s.t); }

    const _peso = new Map();
    const peso = d => { const k = Math.floor(d / 36e5); if (!_peso.has(k)) _peso.set(k, pesoCalc(d)); return _peso.get(k); };
    const pesoCalc = d => {
      const fin = pesate.filter(p => p.t <= d);
      const rec = fin.filter(p => p.t >= d - 14 * GIORNO);
      if (rec.length) return media(rec.map(p => p.kg));
      if (fin.length) return fin[fin.length - 1].kg;
      const dopo = pesate.find(p => p.t <= d + 14 * GIORNO);
      return dopo ? dopo.kg : num(dati.profilo && dati.profilo.peso);
    };
    const campo = (c, d) => {                          // media delle ultime 3 misure entro 45 giorni (l'errore del metro si smorza)
      const l = misure[c];
      let i = l.length - 1;
      while (i >= 0 && l[i].t > d) i--;
      if (i < 0) return null;
      const vals = [];
      for (let j = i; j >= 0 && vals.length < 3 && l[i].t - l[j].t <= 45 * GIORNO; j--) vals.push(l[j].v);
      return media(vals);
    };
    const partenza = c => { const m = misure[c].find(x => x.t >= g0 - 7 * GIORNO); return m ? m.v : null; };
    const pesoPartenza = (() => { const p = pesate.find(x => x.t >= g0 - 7 * GIORNO); return p ? p.kg : peso(g0); })();

    // serie di un esercizio in un allenamento, anche dentro i superset
    const _perSeduta = new WeakMap();
    const indice = r => {                              // id esercizio → serie, una volta sola per allenamento
      let m = _perSeduta.get(r);
      if (m) return m;
      m = new Map();
      const push = (id, x) => { if (!m.has(id)) m.set(id, []); m.get(id).push(x); };
      for (const [sid, e] of Object.entries(r.esercizi || {})) {
        if (!e || !Array.isArray(e.serie)) continue;
        const dolore = (e.dolori || []).some(x => num(x.intensita) >= 4);
        const s = spec(sid);
        if (s && s.tipo === 'superset' && s.parti) {
          for (const g of e.serie) if (g && g.parti) s.parti.forEach((p, i) => { if (g.parti[i]) push(p.id, { kg: g.parti[i].kg, rip: g.parti[i].rip, sens: g.sens, t: g.t, dolore, ponte: g.parti[i].ponte }); });
        } else for (const x of e.serie) if (x) push(sid, { kg: x.kg, rip: x.rip, banda: x.banda, sens: x.sens, t: x.t, dolore, ponte: x.ponte });
      }
      _perSeduta.set(r, m);
      return m;
    };
    const serieEs = (r, id) => indice(r).get(id) || [];
    // massimale stimato per seduta (Epley con le ripetizioni in canna), con filtri contro gli errori di battitura
    const storieMax = {};
    const maxDi = id => {
      if (storieMax[id]) return storieMax[id];
      const s = spec(id), elastico = s && s.tipo === 'elastico';
      if (s && (s.tipo === 'corpo' || s.tipo === 'circuito' || s.tipo === 'superset')) return (storieMax[id] = []);
      const out = [];
      let migliore = null, tPrima = null;
      for (const { r, t } of sedute) {                 // anche gli allenamenti corti: i pesi valgono lo stesso
        const vals = [];
        for (const x of serieEs(r, id)) {
          const rip = num(x.rip);
          if (x.dolore || !(rip >= 3)) continue;
          const carico = elastico ? (peso(t) ?? 0) - aiuto(x.banda) : num(x.kg);
          if (!(carico > 0)) continue;
          const tot = ripUtili(rip + (RIR[x.sens] ?? 1));
          vals.push(carico * (1 + tot / 30));
        }
        if (!vals.length) continue;
        vals.sort((a, b) => b - a);
        let v = vals.length > 1 && vals[0] > vals[1] * 1.3 ? vals[1] : vals[0];   // una serie sola fuori scala: errore
        if (migliore != null) {
          const sett = (t - tPrima) / SETT;
          v = Math.min(v, migliore * (1.08 + 0.04 * Math.max(0, sett)));          // crescita massima plausibile
        }
        out.push({ t, v });
        if (migliore == null || v > migliore) migliore = v;
        tPrima = t;
      }
      return (storieMax[id] = out);
    };
    // esercizi che ci sono solo in una delle due schede (trap bar): quando la scheda non li prevede la Forza non cala
    const nelProgramma = (n, id) => (sc.programmi[n].rotazione || []).some(g => sc.giorni[g].esercizi.some(e => e === id || ((spec(e) || {}).parti || []).some(p => p.id === id)));
    const programmi = (Array.isArray(dati.programmi) ? dati.programmi : []).filter(x => x && sc.programmi && sc.programmi[x.n] && isFinite(x.da)).sort((a, b) => a.da - b.da);
    const soloInUna = id => { const v = Object.keys(sc.programmi || {}).map(n => nelProgramma(n, id)); return v.includes(true) && v.includes(false); };
    const settFermo = (id, u, d) => {                     // settimane senza farlo, contando solo quelle in cui la scheda lo prevede
      if (!programmi.length || !soloInUna(id)) return (d - u) / SETT;
      let ms = 0;
      programmi.forEach((p, i) => { const a = i ? p.da : -Infinity, b = programmi[i + 1] ? programmi[i + 1].da : Infinity; if (nelProgramma(p.n, id)) ms += Math.max(0, Math.min(d, b) - Math.max(u, a)); });
      return ms / SETT;
    };
    const maxAl = (id, d) => {                            // il migliore delle ultime 6 settimane, poi cala piano
      const l = maxDi(id);
      let i = l.length - 1;
      while (i >= 0 && l[i].t > d) i--;
      if (i < 0) return null;
      let best = null;
      for (let j = i; j >= 0 && l[j].t >= d - 42 * GIORNO; j--) if (best == null || l[j].v > best) best = l[j].v;
      if (best != null) return best;
      const u = l[i], sett = settFermo(id, u.t, d);
      return u.v * Math.max(0.8, 1 - 0.015 * Math.max(0, sett - 6));
    };
    return { dati, sc, spec, h, g0, oggi, pesate, misure, sedute, valide, perSett, settimane, indice, aiuto, peso, campo, partenza, pesoPartenza, maxDi, maxAl, settFermo, serieEs, nSerie };
  }

  /* ---------- le statistiche a una certa data ---------- */
  /* Costanza = metà «come vai adesso» (media delle ultime 8 settimane, punteggi in PUNTI_SETT secondo i giorni della scheda)
     + metà «da quanto tempo» (settimane con 3+ allenamenti nell'ultimo anno, ne bastano 45: le vacanze non azzerano niente).
     Le settimane con la palestra chiusa si saltano, a meno che non alzino la media. */
  const BUONE_ANNO = 45;
  function costanzaAl(D, d, extra = 0) {
    if (!D.g0) return null;
    const lunD = lunedi(d), g0g = gInizio(D.g0);
    const sc = s => {
      const P = PUNTI_SETT[s.ob], n = Math.min(s.n, s.ob), k = Math.floor(n);
      return P[k] + (k < s.ob ? (n - k) * (P[k + 1] - P[k]) : 0);
    };
    const sett = [];
    const W = D.settimane;
    for (let i = 0; i < W.length && W[i] <= lunD; i++) {
      const l = W[i];
      const tt = D.perSett.get(l) || [];
      let n = 0;
      for (const t of tt) if (t <= d) n++;
      if (l === lunD) n += extra;
      const fine = W[i + 1] ?? lunedi(l + 8 * GIORNO);
      const giorni = Math.round((fine - Math.max(l, g0g)) / GIORNO);
      if (giorni < 7 && giorni > 0) n = Math.min(4, Math.round(n * 7 / giorni * 10) / 10);   // prima settimana a metà
      sett.push({ l, n, ob: obiettivoSett(D.dati, l), finita: fine - 1 <= d, chiusa: settChiusa(D.dati, l) });
    }
    const aperte = sett.filter(s => !s.chiusa || s.n >= s.ob);
    const finite = aperte.filter(s => s.finita), ultime = finite.slice(-8), corr = aperte.find(s => !s.finita);
    let lista = ultime.map(sc);
    if (!lista.length) lista = sett.filter(s => s.chiusa && s.n > 0).slice(-1).map(sc);   // solo settimane chiuse: si tiene quello che hai fatto
    if (corr) { const c = sc(corr); if (!lista.length || c > media(lista)) lista = lista.concat(c).slice(-8); }
    const avg = media(lista) ?? 0;
    const buone = aperte.slice(-52).filter(s => s.n >= 3).length;
    return { valore: 0.5 * avg + 0.5 * Math.min(1, buone / BUONE_ANNO), media: avg, buone };
  }

  function statAl(D, d) {
    const h = D.h, out = {};
    const vita = D.campo('vita', d), collo = D.campo('collo', d), peso = D.peso(d);
    const vita0 = D.partenza('vita'), collo0 = D.partenza('collo');
    const bf = h ? grassoMarina(vita, collo, h) : null, bf0 = h ? grassoMarina(vita0, collo0, h) : null;

    // definizione
    if (bf != null) {
      const anc = ancore(OB.grasso, bf0, h);
      out.definizione = { valore: bf, unita: '% di grasso', punti: puntiDa(bf, anc), anc, input: { vita, collo } };
    } else out.definizione = { punti: null, manca: 'altezza, vita e collo' };

    // massa muscolare
    if (bf != null && peso) {
      const ffmi = peso * (1 - bf / 100) / (h / 100) ** 2;
      const p0 = D.pesoPartenza ?? peso, ffmi0 = bf0 != null ? p0 * (1 - bf0 / 100) / (h / 100) ** 2 : null;
      const anc = ancore(OB.ffmi, ffmi0, h);
      out.massa = { valore: ffmi, unita: 'kg magri/m²', magri: peso * (1 - bf / 100), punti: puntiDa(ffmi, anc), anc };
    } else out.massa = { punti: null, manca: 'altezza, peso, vita e collo' };

    // proporzioni
    const parti = {};
    const spalle = D.campo('spalle', d);
    if (spalle && vita) parti.vspalle = { valore: spalle / vita, anc: ancore(OB.vspalle, D.partenza('spalle') && vita0 ? D.partenza('spalle') / vita0 : null, h) };
    for (const c of ['braccio', 'petto', 'coscia']) {
      const v = D.campo(c, d);
      if (v && h) parti[c] = { valore: v, anc: ancore(OB[c], D.partenza(c), h) };
    }
    const kp = Object.keys(parti);
    if (kp.length) {
      let s = 0, w = 0;
      for (const k of kp) { parti[k].punti = puntiDa(parti[k].valore, parti[k].anc); s += parti[k].punti * PESI_PROP[k]; w += PESI_PROP[k]; }
      out.proporzioni = { punti: s / w, parti };
    } else out.proporzioni = { punti: null, manca: 'circonferenze (spalle, vita, braccio, petto, coscia)' };

    // forza
    const lifts = {};
    if (peso) for (const id of LIFT_FORZA) {
      const m = D.maxAl(id, d);
      if (m == null) continue;
      const prima = D.maxDi(id)[0], r0 = prima.v / (D.peso(prima.t) || peso);
      const anc = ancore(OB[id], r0, h);
      lifts[id] = { massimale: m, rapporto: m / peso, punti: puntiDa(m / peso, anc), anc };
    }
    const kl = Object.keys(lifts);
    out.forza = kl.length ? { punti: media(kl.map(k => lifts[k].punti)), lifts } : { punti: null, manca: peso ? 'un allenamento con squat, trap bar, panca piana manubri o trazioni' : 'il peso corporeo' };

    // costanza
    const c = costanzaAl(D, d);
    out.costanza = c ? { valore: c.valore, punti: puntiDa(c.valore, ANC_COSTANZA), media: c.media, buone: c.buone, anc: ANC_COSTANZA } : { punti: null, manca: 'il giorno zero' };

    // generale
    let s = 0, w = 0;
    for (const k of Object.keys(PESI)) if (out[k].punti != null) { s += out[k].punti * PESI[k]; w += PESI[k]; }
    out.generale = { punti: w ? s / w : null, completo: Math.abs(w - 1) < 1e-9 };
    return out;
  }

  function muscoliAl(D, d) {
    const out = {};
    for (const [m, def] of Object.entries(MUSCOLI)) {
      const ps = [];
      for (const id of def.es) {
        const l = D.maxDi(id); const v = D.maxAl(id, d);
        if (!l.length || v == null) continue;
        ps.push(puntiDa(v / l[0].v, ancore(OB.progresso, 1, D.h)));
      }
      let p = ps.length ? media(ps) : null;
      if (def.circ && D.h) {
        const v = D.campo(def.circ, d);
        if (v) {
          const pc = def.circ === 'spalle'
            ? (D.campo('vita', d) ? puntiDa(v / D.campo('vita', d), ancore(OB.vspalle, D.partenza('spalle') && D.partenza('vita') ? D.partenza('spalle') / D.partenza('vita') : null, D.h)) : null)
            : puntiDa(v, ancore(OB[def.circ], D.partenza(def.circ), D.h));
          if (pc != null) p = p == null ? pc : 0.7 * p + 0.3 * pc;
        }
      }
      out[m] = { punti: p };
    }
    return out;
  }

  /* ---------- LIVELLI DEI REPARTI (sistema voluto da Umberto il 21/12) ----------
     Ogni reparto ha un livello 1–100; il livello generale è la media. Si parte da 5–30 secondo i pesi che usi.
     Ogni serie dà XP ai muscoli che lavora: di più se è pesante per te e se fai ripetizioni in più,
     di meno se usi meno peso; una serie non completata TOGLIE XP. Il livello non scende mai
     (una seduta non va mai sotto zero). Più sali, più XP servono per il livello dopo. */
  const REPARTI = ['petto', 'schiena', 'spalle', 'braccia', 'gambe', 'addome'];
  const NOMI_REP = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe', addome: 'Addome' };
  const MAPPA = {                                  // esercizio → muscoli (1 = principale)
    pancamanubri: { petto: 1, braccia: 0.3, spalle: 0.3 }, panca30: { petto: 1, spalle: 0.4, braccia: 0.3 },
    pancapiana: { petto: 1, braccia: 0.3, spalle: 0.3 }, dips: { petto: 1, braccia: 0.5, spalle: 0.3 },
    crocicavo: { petto: 1 }, croci: { petto: 1 },
    rematoremanubrio: { schiena: 1, braccia: 0.3 }, rematore: { schiena: 1, braccia: 0.3 }, trx: { schiena: 1, braccia: 0.3 },
    trazioni: { schiena: 1, braccia: 0.4 }, latmachine: { schiena: 1, braccia: 0.4 }, chinup: { schiena: 1, braccia: 0.6 },
    facepull: { spalle: 0.7, schiena: 0.5 },
    shoulderpress: { spalle: 1, braccia: 0.4 }, military: { spalle: 1, braccia: 0.4 }, alzate: { spalle: 1 }, alzatecavo: { spalle: 1 },
    pushdown: { braccia: 1 }, estensionecavo: { braccia: 1 }, frenchez: { braccia: 1 }, french: { braccia: 1 },
    curlcavo: { braccia: 1 }, curlez: { braccia: 1 }, curl: { braccia: 1 },
    squat: { gambe: 1, addome: 0.2 }, trapbar: { gambe: 1, schiena: 0.4 }, rumeni: { gambe: 1, schiena: 0.3 },
    affondi: { gambe: 1 }, legext: { gambe: 1 }, legcurl: { gambe: 1 }, polpacci: { gambe: 0.6 },
    crunch: { addome: 1 }, plank: { addome: 1 }, crunchcavo: { addome: 1 }, addomecavo: { addome: 1 }, addomeplank: { addome: 1 }
  };
  const mappaDi = (id, sp) => MAPPA[id] || (sp && sp.tipo === 'circuito' ? { addome: (sp.parti || [1, 1]).length } : (/addom|crunch|plank/i.test(id) ? { addome: 1 } : null));
  // per la partenza: massimale ÷ peso corporeo che vale «livello 30» (circa il livello di chi è a metà strada verso A)
  const RIF_PARTENZA = {
    petto: { pancamanubri: 0.4, panca30: 0.34, pancapiana: 1.0, dips: 1.35 },
    schiena: { trazioni: 1.333, chinup: 1.4, rematoremanubrio: 0.55, rematore: 0.9, latmachine: 0.9 },
    spalle: { shoulderpress: 0.3, military: 0.6, alzate: 0.15, alzatecavo: 0.15 },
    braccia: { curlez: 0.55, frenchez: 0.45, pushdown: 0.6, curlcavo: 0.5 },
    gambe: { squat: 1.25, trapbar: 1.5, rumeni: 1.1 },
    addome: {}
  };
  const LIV = {
    base: 10,            // XP di una serie normale per il muscolo principale
    k: 24, b: 0.042,     // XP per passare dal livello L al L+1 = k·e^(b·L)
    partenzaMax: 30, partenzaMin: 5, partenzaSenzaDati: 10,
    cap1: 10, cap2: 16,  // per muscolo e per seduta: oltre 10 serie valgono metà, oltre 16 niente
    record: 20, maxRecord: 3, bonusSett: 0.15, maxBonusRip: 0.3, penale: 3.5,
    // con la scheda Upper/Lower le gambe e le braccia fanno molte più serie: questi fattori fanno salire tutti i reparti allo stesso passo
    fattore: { petto: 1.3, schiena: 1.0, spalle: 1.25, braccia: 0.75, gambe: 0.72, addome: 1.35 },
    // Lower unico (scheda a 3 giorni): una seduta sola deve valere come le due di prima. Vale solo per quel giorno,
    // così passando da 3 a 4 giorni (o al contrario) gli XP già presi non cambiano
    fattoreGiorno: { L: { gambe: 1.3, addome: 2.4 } }
  };
  const costoLivello = L => LIV.k * Math.exp(LIV.b * L);
  function livelloDaXP(partenza, xp) {
    let L = partenza, resto = Math.max(0, xp);
    while (L < 100 && resto >= costoLivello(L)) { resto -= costoLivello(L); L++; }
    return L >= 100 ? { lv: 100, frazione: 1, xpLivello: 0, xpServe: 0 } : { lv: L, frazione: resto / costoLivello(L), xpLivello: Math.floor(resto), xpServe: Math.round(costoLivello(L)) };
  }
  function e1rm(x, sp, bw, aiuto) {
    const rip = num(x.rip);
    if (!(rip >= 1)) return null;
    const carico = sp && sp.tipo === 'elastico' ? (bw ?? 0) - aiuto(x.banda) : num(x.kg);
    if (!(carico > 0)) return null;
    return carico * (1 + ripUtili(rip + (RIR[x.sens] ?? 1)) / 30);
  }
  function partenze(D) {
    const out = {};
    // i pesi dei 60 giorni prima del giorno zero; se non ci sono, il primo allenamento dopo
    const prima = (D.dati.storico || []).filter(r => num(r.inizio) >= D.g0 - 60 * GIORNO && num(r.inizio) < D.g0);
    const migliore = {};
    const guarda = (r, soloSeVuoto) => {
      for (const [id, serie] of D.indice(r)) {
        if (soloSeVuoto && migliore[id] != null) continue;
        const sp = D.spec(id), bw = D.peso(num(r.inizio));
        for (const x of serie) { const v = e1rm(x, sp, bw, D.aiuto); if (v && bw) migliore[id] = Math.max(migliore[id] ?? 0, v / bw); }
      }
    };
    const migliorDi = rep => { let best = null; for (const [id, A] of Object.entries(RIF_PARTENZA[rep])) if (migliore[id] != null) best = Math.max(best ?? 0, migliore[id] / A); return best; };
    prima.forEach(r => guarda(r, false));
    const daPrima = {}; for (const rep of REPARTI) daPrima[rep] = migliorDi(rep);
    // un reparto senza dati prima del giorno zero prende la partenza dal suo primo allenamento (e da lì non cambia più)
    for (const rep of REPARTI) {
      let best = daPrima[rep];
      if (best == null) for (const s of D.sedute) {
        for (const k of Object.keys(migliore)) delete migliore[k];
        guarda(s.r, false);
        best = migliorDi(rep);
        if (best != null) break;
      }
      out[rep] = best == null ? LIV.partenzaSenzaDati : tra(Math.round(LIV.partenzaMax * best), LIV.partenzaMin, LIV.partenzaMax);
    }
    return out;
  }
  /* XP di ogni seduta per reparto, con il dettaglio (serie buone, in più, fallite, record) */
  function xpSedute(D) {
    const out = [], migliori = {}, settN = new Map();
    for (const s of D.sedute) {
      const acc = {}; for (const rep of REPARTI) acc[rep] = { pos: 0, neg: 0, unita: 0 };
      const det = { buone: 0, fallite: 0, extra: 0, record: [] };
      const add = (m, u) => {
        for (const [rep, w] of Object.entries(m)) {
          const a = acc[rep]; if (!a) continue;
          if (u < 0) { a.neg += u * w; continue; }
          let v = u * w;                                    // rendimenti decrescenti oltre cap1 / cap2 serie
          const da = a.unita, fino = a.unita + w;
          const pieno = Math.max(0, Math.min(fino, LIV.cap1) - da), meta = Math.max(0, Math.min(fino, LIV.cap2) - Math.max(da, LIV.cap1));
          v = w > 0 ? u * (pieno + 0.5 * meta) : 0;
          a.unita = fino; a.pos += v;
        }
      };
      for (const [id, serie] of D.indice(s.r)) {
        const sp = D.spec(id), m = mappaDi(id, sp);
        if (!m) continue;
        const rif = D.maxAl(id, s.t - 1), bw = D.peso(s.t);
        const conDolore = serie.some(x => x.dolore);
        for (const x of serie) {
          if (x.giro || (sp && sp.tipo === 'circuito')) { add(m, 1); det.buone++; continue; }
          const rip = num(x.rip), min = num(sp && sp.ripMin), max = num(sp && sp.ripMax);
          let q = 1;
          if (rip != null && min) {
            if (rip >= min) { const piu = Math.max(0, rip - (max || min)); q = 1 + Math.min(LIV.maxBonusRip, 0.1 * piu); if (piu) det.extra++; else det.buone++; }
            else if (x.ponte) det.buone++;               // scalino della doppia progressione: serie pesante corta apposta
            else { q = 1 - LIV.penale * (min - rip) / min; det.fallite++; }
          } else det.buone++;
          let w = 1;
          const v = e1rm(x, sp, bw, D.aiuto);
          if (q > 0 && rif && v) w = tra((v / rif) ** 2, 0.3, 1.3);
          // con dolore (4/10 o più) la serie vale metà e non toglie XP: niente premi per spingere col dolore, ma segnarlo non costa
          if (x.dolore) { if (q < 0) det.fallite--; add(m, Math.max(0, q) * w * 0.5); continue; }
          add(m, q > 0 ? q * w : q);
        }
        // record: massimale stimato migliore di prima (non la prima volta)
        const e = D.maxDi(id).find(z => z.t === s.t);
        if (e) {
          if (!conDolore && migliori[id] != null && e.v > migliori[id] * 1.005 && det.record.length < LIV.maxRecord) {
            det.record.push(id);
            for (const [rep, w] of Object.entries(m)) if (w >= 1 && acc[rep]) acc[rep].pos += LIV.record / LIV.base;
          }
          migliori[id] = Math.max(migliori[id] ?? 0, e.v);
        }
      }
      const l = lunedi(s.t), n = (settN.get(l) || 0) + 1; settN.set(l, n);
      const bonus = n >= 3 ? 1 + LIV.bonusSett : 1;
      const xp = {}, fg = LIV.fattoreGiorno[s.r.giorno] || {};
      for (const rep of REPARTI) xp[rep] = Math.max(0, Math.round(LIV.base * (fg[rep] || LIV.fattore[rep] || 1) * (acc[rep].pos + acc[rep].neg) * bonus));
      out.push({ t: s.t, xp, det, bonus: bonus > 1 });
    }
    return out;
  }
  function livelliAl(D, sedXP, part, d) {
    const rep = {};
    let somma = 0;
    for (const r of REPARTI) {
      const xp = sedXP.filter(x => x.t <= d).reduce((a, x) => a + x.xp[r], 0);
      const l = livelloDaXP(part[r], xp);
      rep[r] = { nome: NOMI_REP[r], partenza: part[r], xp, ...l };
      somma += l.lv + (l.lv < 100 ? l.frazione : 0);
    }
    const media = somma / REPARTI.length;
    return { lv: Math.floor(media), valore: tondo(media, 2), frazione: media - Math.floor(media), reparti: rep };
  }

  /* ---------- cosa manca al prossimo grado, in parole ---------- */
  function obiettivoVicino(k, st, D, d) {
    const p = st.punti; if (p == null) return null;
    const g = gradoDa(p), dopo = GRADI[g + 1];
    if (!dopo) return 'Grado massimo: tienilo!';
    const target = dopo[1] + 0.05;
    const f = (v, dec = 1) => String(tondo(v, dec)).replace('.', ',');
    if (k === 'definizione') {
      const bf = valoreDa(target, st.anc), v = vitaPerGrasso(bf, st.input.collo, D.h);
      return `${dopo[0]} a ${f(bf)}% di grasso: circa ${f(Math.max(0.1, st.input.vita - v))} cm di vita in meno`;
    }
    if (k === 'massa') {
      const ffmi = valoreDa(target, st.anc), kg = ffmi * (D.h / 100) ** 2 - st.magri;
      return `${dopo[0]} con circa ${f(Math.max(0.1, kg))} kg di muscolo in più`;
    }
    if (k === 'forza') {
      const n = Object.keys(st.lifts).length;
      let best = null;
      for (const [id, l] of Object.entries(st.lifts)) {
        const pNuovo = l.punti + n * (target - p);
        if (pNuovo > P_SS) continue;
        const kg = valoreDa(pNuovo, l.anc) * D.peso(d) - l.massimale;
        if (!best || kg < best.kg) best = { id, kg };
      }
      const nome = id => (D.spec(id) && D.spec(id).nome) || id;
      return best ? `${dopo[0]} con circa +${f(Math.max(0.5, best.kg))} kg sul massimale stimato di ${nome(best.id)}` : null;
    }
    if (k === 'proporzioni' && st.parti.vspalle) {
      const w = PESI_PROP.vspalle / Object.keys(st.parti).reduce((a, x) => a + PESI_PROP[x], 0);
      const pNuovo = st.parti.vspalle.punti + (target - p) / w;
      if (pNuovo <= P_SS) {
        const r = valoreDa(pNuovo, st.parti.vspalle.anc), vita = D.campo('vita', d), spalle = D.campo('spalle', d);
        return `${dopo[0]} con circa +${f(Math.max(0.1, r * vita - spalle))} cm di spalle (o ${f(Math.max(0.1, vita - spalle / r))} cm di vita in meno)`;
      }
    }
    if (k === 'costanza') return `${dopo[0]}: continua con ${obiettivoSett(D.dati, lunedi(d))} allenamenti a settimana`;
    return `${dopo[0]} tra ${f(target - p)} punti`;
  }

  /* ---------- tutto insieme ---------- */
  function calcola(dati, opt = {}) {
    const D = prepara(dati || {}, opt);
    const fine = gFine(D.oggi);
    // la storia si legge una volta a settimana (domenica sera) più oggi: basta per i grafici e per l'isteresi
    const tempi = [];
    if (D.g0) for (let l = lunedi(D.g0); ; l = lunedi(l + 8 * GIORNO)) { const t = lunedi(l + 8 * GIORNO) - 1; if (t >= fine) break; if (t >= D.g0) tempi.push(t); }
    tempi.push(fine);

    const storia = tempi.map(t => ({ t, s: statAl(D, t) }));
    const ora = storia.length ? storia[storia.length - 1].s : statAl(D, fine);
    const stats = {};
    for (const k of [...Object.keys(PESI), 'generale']) {
      const st = ora[k];
      const g = gradoConIsteresi(storia.map(x => x.s[k].punti));
      const gi = g == null ? null : g;
      const info = infoGrado(gi, st.punti ?? 0);
      // la barra va dal grado mostrato al successivo
      stats[k] = {
        nome: NOMI[k] || 'Generale', ...st, punti: tondo(st.punti, 1), ...info,
        storia: storia.filter(x => x.s[k].punti != null).map(x => ({ t: x.t, punti: tondo(x.s[k].punti, 1) })),
        obiettivo: k === 'generale' ? null : (st.punti != null ? obiettivoVicino(k, st, D, fine) : null)
      };
      // variazione rispetto a 7 giorni fa
      const prima = storia.filter(x => x.t <= fine - 7 * GIORNO && x.s[k].punti != null).pop();
      stats[k].settimana = prima && st.punti != null ? tondo(st.punti - prima.s[k].punti, 1) : null;
    }
    const mus = muscoliAl(D, fine);
    for (const m of Object.keys(mus)) Object.assign(mus[m], infoGrado(gradoDa(mus[m].punti), mus[m].punti ?? 0), { punti: tondo(mus[m].punti, 1) });

    const sedXP = xpSedute(D), part = opt.partenze || partenze(D);
    const livello = livelliAl(D, sedXP, part, fine);
    const lv7 = livelliAl(D, sedXP, part, fine - 7 * GIORNO);
    for (const r of REPARTI) livello.reparti[r].settimana = livello.reparti[r].lv - lv7.reparti[r].lv;
    livello.settimana = tondo(livello.valore - lv7.valore, 2);
    livello.storia = tempi.map(t => ({ t, valore: livelliAl(D, sedXP, part, t).valore }));
    const ev = sedXP;

    return { oggi: D.oggi, giornoZero: D.g0, stats, muscoli: mus, livello, eventi: ev, avvisi: avvisi(D, stats, fine), grassoStimato: tondo(ora.definizione.valore, 1) };
  }

  function avvisi(D, stats, d) {
    const out = [];
    // costanza: se la settimana finisce così, scendi di grado?
    if (D.g0 && stats.costanza.punti != null) {
      const lun = lunedi(d), dom = lunedi(lun + 8 * GIORNO) - 1, giorniRest = Math.round((dom - d) / GIORNO);
      const fatti = D.valide.filter(s => s.t >= lun && s.t <= d).length;
      const ob = obiettivoSett(D.dati, lun);
      if (fatti < 3 && giorniRest <= 4 && !settChiusa(D.dati, lun)) {
        const p = costanzaAl(D, dom);
        const gOra = GRADI.findIndex(g => g[0] === stats.costanza.grado);
        const pFine = puntiDa(p.valore, ANC_COSTANZA);
        if (gOra >= 0 && pFine < GRADI[gOra][1] - ISTERESI) {
          let serve = 0;
          for (let n = 1; n <= ob - fatti && n <= giorniRest + 1; n++) {
            const q = costanzaAl(D, dom, n);
            if (puntiDa(q.valore, ANC_COSTANZA) >= GRADI[gOra][1] - ISTERESI) { serve = n; break; }
          }
          out.push({ tipo: 'costanza', testo: serve ? `Costanza sta per scendere sotto ${stats.costanza.grado}: ti ${serve === 1 ? 'basta 1 allenamento' : 'servono ' + serve + ' allenamenti'} entro domenica.` : `Costanza scenderà sotto ${stats.costanza.grado} questa settimana: riparti la prossima!` });
        }
      }
    }
    const ultP = D.pesate.length ? D.pesate[D.pesate.length - 1].t : null;
    if (ultP != null && d - ultP > 10 * GIORNO) out.push({ tipo: 'peso', testo: `L'ultimo peso è di ${Math.floor((d - ultP) / GIORNO)} giorni fa: pesati lunedì mattina.` });
    for (const id of LIFT_FORZA) {
      const l = D.maxDi(id).filter(x => x.t <= d);
      if (l.length && D.settFermo(id, l[l.length - 1].t, d) > 6) out.push({ tipo: 'forza', testo: `${(D.spec(id) && D.spec(id).nome) || id}: non lo fai da più di 6 settimane, la Forza inizia a calare.` });
    }
    return out;
  }

  /* riepilogo dopo un allenamento: cosa è cambiato rispetto a prima */
  function riepilogo(dati, sessione, opt = {}) {
    const senza = { ...dati, storico: (dati.storico || []).filter(r => r !== sessione && r.id !== sessione.id) };
    const con = { ...dati, storico: senza.storico.concat(sessione) };
    const b = calcola(con, opt);
    const pb = {}; for (const r of REPARTI) pb[r] = b.livello.reparti[r].partenza;
    const a = calcola(senza, { ...opt, partenze: pb });            // stessa partenza: si vede solo quello che ha dato l'allenamento
    const diff = {};
    for (const k of Object.keys(b.stats)) diff[k] = {
      prima: a.stats[k].punti, dopo: b.stats[k].punti,
      delta: a.stats[k].punti != null && b.stats[k].punti != null ? tondo(b.stats[k].punti - a.stats[k].punti, 1) : null,
      gradoPrima: a.stats[k].grado, gradoDopo: b.stats[k].grado,
      frazionePrima: a.stats[k].frazione, frazioneDopo: b.stats[k].frazione, tintaPrima: a.stats[k].tinta, tintaDopo: b.stats[k].tinta
    };
    const ultima = b.eventi.filter(e => gInizio(e.t) === gInizio(num(sessione.inizio))).pop();
    const reparti = {};
    for (const r of REPARTI) reparti[r] = { nome: NOMI_REP[r], prima: a.livello.reparti[r].lv, dopo: b.livello.reparti[r].lv, xp: ultima ? ultima.xp[r] : 0, frazionePrima: a.livello.reparti[r].frazione, frazione: b.livello.reparti[r].frazione };
    return { reparti, dettaglio: ultima ? ultima.det : null, bonusSett: ultima ? ultima.bonus : false, livelloPrima: a.livello.valore, livelloDopo: b.livello.valore, diff, dopo: b };
  }

  const GRADO = { obiettivoSett, settChiusa, calcola, riepilogo, GRADI, TINTE, OB, PESI, LIV, REPARTI, NOMI_REP, MAPPA, costoLivello, livelloDaXP, grassoMarina, puntiDa, ancore, gradoDa };
  if (typeof module !== 'undefined' && module.exports) module.exports = GRADO;
  glob.GRADO = GRADO;
})(typeof window !== 'undefined' ? window : globalThis);
