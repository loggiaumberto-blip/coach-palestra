/* Coach Palestra – animazioni a tutto schermo (chieste da Umberto il 22/12):
   1) riepilogo dopo «Salva allenamento»: i numeri salgono, reparti e statistiche compaiono uno alla volta;
   2) salita del livello generale; 3) nuovo grado, con il logo che si monta pezzo per pezzo.
   Un tocco porta subito l'animazione alla fine; «Salta» chiude tutto. I dati sono già salvati prima di iniziare. */
const FESTE = (() => {
  let sc = null;                     // scena aperta: { el, veloce, sveglie, chiusa }
  const ridotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const idx = g => GRADO.GRADI.findIndex(x => x[0] === g);
  const FRASI = { E: 'Hai lasciato il punto di partenza.', D: 'Le basi ci sono.', 'D+': 'La costanza comincia a vedersi.', C: 'Il lavoro sta cambiando il tuo fisico.', 'C+': 'Sei già a metà strada verso l\'obiettivo.',
    B: 'Un fisico allenato, si vede.', 'B+': 'L\'obiettivo è a un passo.', A: 'Obiettivo raggiunto!', 'A+': 'Oltre l\'obiettivo.', 'A++': 'Alle porte dell\'oro.', S: 'Benvenuto nell\'oro.', 'S+': 'Tra i migliori della scala.', 'S++': 'La cima. Più in alto non c\'è niente.' };

  /* ---------- motore ---------- */
  function apri() {
    chiudi();
    const el = document.createElement('div');
    el.className = 'scena'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.innerHTML = '<button class="scena-salta">Salta</button><div class="scena-corpo"></div><div class="scena-azioni"></div>';
    document.body.appendChild(el); document.body.classList.add('con-scena');
    const s = sc = { el, veloce: ridotto(), sveglie: new Set(), chiusa: false };
    el.addEventListener('click', e => {
      if (e.target.closest('.scena-salta')) return chiudi();
      if (e.target.closest('.scena-azioni')) return;
      s.veloce = true; for (const f of [...s.sveglie]) f();
    });
    return s;
  }
  function chiudi() {
    if (!sc) return;
    const s = sc; sc = null; s.chiusa = s.veloce = true;
    for (const f of [...s.sveglie]) f();
    s.el.remove(); document.body.classList.remove('con-scena');
  }
  const aspetta = (s, ms) => new Promise(ok => {
    if (s.veloce) return ok();
    const fine = () => { clearTimeout(t); s.sveglie.delete(fine); ok(); };
    const t = setTimeout(fine, ms); s.sveglie.add(fine);
  });
  /* da 0 a 1 con frenata; il timer fa da rete se lo schermo è spento (requestAnimationFrame si ferma) */
  const anima = (s, ms, f) => new Promise(ok => {
    if (s.veloce) { f(1); return ok(); }
    const t0 = performance.now(); let finito = false;
    const fine = () => { if (finito) return; finito = true; clearTimeout(t); s.sveglie.delete(fine); f(1); ok(); };
    const passo = ora => { if (finito) return; const k = Math.min(1, Math.max(0, (ora - t0) / ms)); if (k >= 1) return fine(); f(1 - Math.pow(1 - k, 3)); requestAnimationFrame(passo); };
    const t = setTimeout(fine, ms + 250); s.sveglie.add(fine); requestAnimationFrame(passo);
  });
  const conta = (s, el, da, a, ms, fmt) => anima(s, ms, k => { el.textContent = fmt(k >= 1 ? a : da + (a - da) * k); });
  const suona = (s, note, vol = .14) => { if (!s.veloce) note.forEach((n, i) => setTimeout(() => bip(n, .16, vol), i * 110)); };
  const trema = (s, p) => { if (!s.veloce) vibra(p); };
  function pagina(s, html, cl = '') {
    s.veloce = s.chiusa || ridotto();
    s.el.className = 'scena ' + cl;
    const c = s.el.querySelector('.scena-corpo'); c.innerHTML = html; c.scrollTop = 0;
    s.el.querySelector('.scena-azioni').innerHTML = '';
    return c;
  }
  /* aspetta il pulsante a fine pagina; risponde con il valore scelto */
  const scegli = (s, bottoni) => new Promise(ok => {
    if (s.chiusa) return ok(null);
    const a = s.el.querySelector('.scena-azioni');
    a.innerHTML = bottoni.map(([v, t], i) => `<button class="btn ${i ? '' : 'primario'}" data-scelta="${v}">${esc(t)}</button>`).join('');
    const via = () => { s.sveglie.delete(via); if (s.chiusa) ok(null); else s.sveglie.add(via); };
    s.sveglie.add(via);
    a.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { s.sveglie.delete(via); ok(b.dataset.scelta); }, { once: true }));
  });
  const entra = el => el.classList.add('dentro-scena');
  const scoppio = (n, stelle) => `<div class="scoppio">${Array.from({ length: n }, (_, i) => {
    const a = Math.PI * 2 * (i / n) + Math.random() * .5, d = 90 + Math.random() * 150;
    return `<i class="${stelle && i % 3 === 0 ? 'stella' : ''}" style="--dx:${(Math.cos(a) * d).toFixed(0)}px;--dy:${(Math.sin(a) * d).toFixed(0)}px;--r:${(Math.random() * 540).toFixed(0)}deg;--s:${(4 + Math.random() * 6).toFixed(1)}px;--t:${(.9 + Math.random() * .8).toFixed(2)}s"></i>`;
  }).join('')}</div>`;

  /* ---------- 1. riepilogo ---------- */
  async function pagAllenamento(s, r, a) {
    const rep = Object.entries(r.reparti).filter(([, x]) => x.xp > 0 || x.dopo > x.prima).sort((x, y) => y[1].xp - x[1].xp);
    const tot = rep.reduce((t, [, x]) => t + x.xp, 0), d = r.dettaglio, note = [];
    if (d) {
      if (d.extra) note.push(`${d.extra} serie oltre il massimo`);
      if (d.fallite) note.push(`${d.fallite} ${d.fallite === 1 ? 'serie non completata' : 'serie non completate'} (−XP)`);
      if (r.bonusSett) note.push('3ª seduta della settimana: +15%');
    }
    const c = pagina(s, `<div class="sc-titolo appare"><small>${esc(a.titolo || 'Allenamento completato')}</small></div>
      <div class="sc-tre">${[['minuti', a.minuti], ['serie', a.serie], ['kg sollevati', Math.round(a.volume)]].map(([n, v]) => `<div class="sc-num appare" data-v="${v}"><b class="num">0</b><small>${n}</small></div>`).join('')}</div>
      ${a.record.map(x => `<div class="sc-record appare"><b>NUOVO RECORD</b>${esc(x)}</div>`).join('')}
      <div class="sc-xp appare"><b class="num">+0</b><span>XP</span></div>
      <div class="sc-lista">${rep.map(([k, x]) => `<div class="sc-rep appare" data-k="${k}"><div class="r1"><span class="n">${esc(x.nome)}</span><span class="su-lv">LIVELLO SU</span><span class="xp num">+0</span><span class="lv num">LV <b>${x.prima}</b></span></div><div class="barra-lin"><i style="width:${(x.frazionePrima * 100).toFixed(1)}%"></i></div></div>`).join('')}</div>
      ${note.length ? `<div class="sc-nota appare">${note.join(' · ')}</div>` : ''}`);
    entra(c.querySelector('.sc-titolo')); await aspetta(s, 350);
    for (const e of c.querySelectorAll('.sc-num')) { entra(e); const v = +e.dataset.v; await conta(s, e.querySelector('b'), 0, v, v > 100 ? 750 : 450, n => it(n)); trema(s, 15); }
    for (const e of c.querySelectorAll('.sc-record')) { entra(e); suona(s, [1175, 1568]); trema(s, [40, 40, 90]); await aspetta(s, 600); }
    const xp = c.querySelector('.sc-xp'), xb = xp.querySelector('b'); entra(xp); let fatti = 0;
    for (const [k, x] of rep) {
      const e = c.querySelector(`[data-k="${k}"]`), bar = e.querySelector('i'), lv = e.querySelector('.lv b'), gu = e.querySelector('.xp');
      entra(e); if (!s.veloce) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      await aspetta(s, 160);
      const salti = x.dopo - x.prima, totale = salti + x.frazione - x.frazionePrima, da = fatti; let ultimo = x.prima;
      await anima(s, 650 + Math.min(3, salti) * 450, q => {
        const pos = x.frazionePrima + totale * q, l = q >= 1 ? x.dopo : Math.min(x.dopo, x.prima + Math.floor(pos));
        bar.style.width = ((q >= 1 ? x.frazione : pos - Math.floor(pos)) * 100).toFixed(1) + '%';
        gu.textContent = '+' + it(x.xp * q); xb.textContent = '+' + it(da + x.xp * q);
        if (l !== ultimo) { ultimo = l; lv.textContent = l; e.classList.remove('salito'); void e.offsetWidth; e.classList.add('salito'); suona(s, [988, 1319]); trema(s, [30, 30, 60]); }
      });
      fatti += x.xp;
    }
    xb.textContent = '+' + it(tot); xp.classList.add('colpo');
    c.querySelectorAll('.sc-nota').forEach(entra);
    return scegli(s, [['ok', 'Avanti']]);
  }

  async function pagStatistiche(s, r) {
    const g = r.diff.generale, info = r.dopo.stats.generale, ord = ['forza', 'costanza', 'massa', 'definizione', 'proporzioni'];
    const su = idx(g.gradoDopo) > idx(g.gradoPrima);
    const bad = (gr, t) => `<span class="bdg${gr && gr[0] === 'S' ? ' oro' : ''}" style="--c:${t || '#8b93a7'}">${esc(gr)}</span>`;
    const c = pagina(s, `<div class="sc-titolo appare"><small>Le tue statistiche</small></div><div class="sc-lista">${ord.map(k => {
      const x = r.diff[k], ha = x.dopo != null, da = x.prima ?? 0;
      return `<div class="sc-stat appare ${ha ? '' : 'vuota'}" data-k="${k}"><span class="b">${ha ? bad(x.prima != null ? x.gradoPrima : 'F', x.prima != null ? x.tintaPrima : GRADO.TINTE[0]) : '<span class="bdg vuoto">–</span>'}</span>
        <div class="cresci"><div class="r1"><span class="n">${esc(r.dopo.stats[k].nome)}</span><span class="delta"></span><b class="num v">${ha ? fmt1(da) : ''}</b></div>
        ${ha ? `<div class="barra-lin"><i style="width:${((x.frazionePrima || 0) * 100).toFixed(1)}%"></i></div>` : `<div class="tenue piccolo">da calibrare: servono ${esc(r.dopo.stats[k].manca || 'dati')}</div>`}</div></div>`;
    }).join('')}</div>
      ${g.dopo != null ? `<div class="sc-gen appare">${stemmaGrado(g.gradoPrima && idx(g.gradoPrima) >= 0 ? g.gradoPrima : 'F')}<div class="cresci"><small>GRADO GENERALE</small><div class="tot"><b class="num v">${fmt1(g.prima ?? 0)}</b><span class="delta"></span></div><div class="barra-lin"><i style="width:${((g.frazionePrima || 0) * 100).toFixed(1)}%"></i></div><div class="tenue piccolo sotto"></div></div></div>` : ''}`);
    entra(c.querySelector('.sc-titolo')); await aspetta(s, 300);
    /* barra e numero di una statistica: se cambia grado la barra arriva in fondo e riparte (o torna indietro) */
    const muovi = async (e, x) => {
      const bar = e.querySelector('.barra-lin i'), v = e.querySelector('.v'), dl = e.querySelector('.delta'), da = x.prima ?? 0, D = Math.round((x.dopo - da) * 10) / 10;
      const gi = idx(x.gradoDopo) - idx(x.gradoPrima || 'F'), f0 = x.frazionePrima || 0, f1 = x.frazioneDopo || 0;
      if (D) { dl.textContent = (D > 0 ? '+' : '−') + fmt1(Math.abs(D)); dl.classList.add(D > 0 ? 'su' : 'giu'); }
      await anima(s, D || f0 !== f1 ? 900 : 200, q => {
        const p = f0 + (gi + f1 - f0) * q;
        bar.style.width = ((q >= 1 ? f1 : p - Math.floor(p)) * 100).toFixed(1) + '%';
        v.textContent = fmt1(q >= 1 ? x.dopo : Math.round((da + (x.dopo - da) * q) * 10) / 10);
      });
      if (D > 0) e.classList.add('cresciuta');
      return gi;
    };
    for (const k of ord) {
      const e = c.querySelector(`[data-k="${k}"]`), x = r.diff[k]; entra(e); await aspetta(s, 180);
      if (x.dopo == null) continue;
      const gi = await muovi(e, x);
      if (gi) { const b = e.querySelector('.b'); b.innerHTML = bad(x.gradoDopo, x.tintaDopo); if (gi > 0) { b.classList.add('gira'); suona(s, [880, 1175, 1480]); trema(s, [40, 40, 100]); await aspetta(s, 450); } }
    }
    const e = c.querySelector('.sc-gen');
    if (e) {
      entra(e); if (!s.veloce) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); await aspetta(s, 250); await muovi(e, g);
      e.querySelector('.sotto').textContent = su ? 'Qualcosa sta cambiando…' : info.prossimo ? `${fmt1(info.mancano)} punti al grado ${info.prossimo}` : 'Grado massimo';
      if (su) e.classList.add('carico');
    }
    return scegli(s, [['ok', su ? 'Scopri il nuovo grado' : 'Avanti']]);
  }

  /* ---------- 2. livello generale ---------- */
  async function pagLivello(s, da, a) {
    const c = pagina(s, `<div class="sc-centro"><div class="lv-scena"><div class="raggiera"></div><svg viewBox="0 0 200 200" class="lv-anello"><circle cx="100" cy="100" r="88"/><circle cx="100" cy="100" r="88" class="arco" pathLength="100" stroke-dasharray="100.5 100" stroke-dashoffset="100"/></svg>
      <div class="lv-num"><small>LIVELLO</small><b class="num">${da}</b></div></div><div class="sc-grande appare">Livello su!</div><div class="sc-frase appare">Livello generale ${da} → ${a}: la media dei tuoi 6 reparti.</div></div>`, 's-livello');
    const arco = c.querySelector('.arco'), box = c.querySelector('.lv-scena'), b = c.querySelector('.lv-num b');
    suona(s, [523, 659, 784, 880], .1);
    await anima(s, 1100, q => arco.setAttribute('stroke-dashoffset', (100 - q * 100).toFixed(1)));
    b.textContent = a; box.classList.add('esplode'); if (!s.veloce) box.insertAdjacentHTML('beforeend', '<div class="urto"></div>' + scoppio(26));
    suona(s, [1047, 1319, 1568], .2); trema(s, [60, 40, 160]);
    c.querySelectorAll('.appare').forEach(entra); await aspetta(s, 900);
    return scegli(s, [['ok', 'Avanti']]);
  }

  /* ---------- 3. nuovo grado ---------- */
  async function pagGrado(s, da, a, info) {
    const t = idx(a), S = a[0] === 'S', col = S ? '#ffd666' : GRADO.TINTE[t];
    const c = pagina(s, `<div class="sc-centro"><div class="gr-sopra appare">Nuovo grado</div><div class="gr-palco"><div class="raggiera"></div><div class="gr-vecchio">${stemmaGrado(da)}</div><div class="gr-nuovo"></div></div>
      <div class="gr-lettera appare">Grado ${esc(a)}</div><div class="sc-frase appare">${esc(FRASI[a] || '')}</div>${info && info.prossimo ? `<div class="gr-pross appare">Prossimo: ${esc(info.prossimo)}, a ${fmt1(info.mancano)} punti</div>` : ''}</div><div class="lampo-scena"></div>`, 's-grado');
    s.el.style.setProperty('--g', col); s.el.style.setProperty('--forza', (.6 + t * .05).toFixed(2));
    const palco = c.querySelector('.gr-palco'), v = c.querySelector('.gr-vecchio'), n = c.querySelector('.gr-nuovo');
    await aspetta(s, 700);
    v.classList.add('trema'); suona(s, [330, 392, 466, 554, 659, 784], .1); trema(s, [30, 90, 40, 70, 50, 50, 60, 30, 80]);
    await aspetta(s, 1150);
    v.remove(); n.innerHTML = stemmaGrado(a, { nasce: !s.veloce }); palco.classList.add('esplode'); s.el.classList.add('acceso');
    if (!s.veloce) palco.insertAdjacentHTML('beforeend', '<div class="urto"></div>' + (t >= 6 ? '<div class="urto due"></div>' : '') + scoppio(18 + t * 4, S));
    suona(s, S ? [1047, 1319, 1568, 2093, 2637] : t >= 8 ? [1047, 1319, 1568, 2093] : [1047, 1319, 1568], .22); trema(s, [180, 60, 60, 40, 60]);
    const ap = [...c.querySelectorAll('.appare')]; await aspetta(s, 650);
    for (const e of ap) { entra(e); await aspetta(s, 260); }
    await aspetta(s, 700); n.querySelector('.stemma')?.classList.remove('nasce');
    return scegli(s, [['ok', 'Continua']]);
  }

  async function pagCarte(s, n) {
    const c = pagina(s, `<div class="sc-centro"><div class="sc-mazzo">${Array.from({ length: Math.min(5, n) }, (_, i, m = Math.min(5, n)) => `<i style="--n:${i - (m - 1) / 2};--i:${i}"></i>`).join('')}</div><div class="sc-grande appare">${n === 1 ? '1 traguardo da scoprire' : n + ' traguardi da scoprire'}</div><div class="sc-frase appare">${n === 1 ? 'La carta resta' : 'Le carte restano'} in Home finché non ${n === 1 ? 'la giri' : 'le giri'}.</div></div>`);
    suona(s, [1319, 1760]); trema(s, [40, 40, 80]); await aspetta(s, 700); c.querySelectorAll('.appare').forEach(entra);
    return scegli(s, [['carte', n === 1 ? 'Gira la carta' : 'Gira le carte'], ['ok', 'Più tardi']]);
  }

  /* ---------- quando partono ---------- */
  const segna = g => { if (idx(g) >= 0 && dati.gradoVisto !== g) { dati.gradoVisto = g; salva(); } };
  async function riepilogo(rec, { nuove = () => 0 } = {}) {
    let r; try { r = GRADO.riepilogo(dati, rec, OPZ_GRADO()); } catch (e) { console.warn('riepilogo', e); return; }
    const altri = dati.storico.filter(x => x.id !== rec.id), tieni = dati.storico;
    let a; dati.storico = altri; try { a = analisi(rec); } finally { dati.storico = tieni; }   // i record si confrontano con gli allenamenti prima di questo
    a.minuti = Math.round((rec.fine - rec.inizio) / 60000);
    a.titolo = nomeGiorno(rec.giorno) + ' completato';
    await sequenza(r, a, nuove);
  }
  async function sequenza(r, a, nuove = () => 0) {
    const s = apri(), g = r.diff.generale;
    const fine = () => { segna(g.gradoDopo); if (sc === s) chiudi(); };
    await pagAllenamento(s, r, a); if (s.chiusa) return fine();
    await pagStatistiche(s, r); if (s.chiusa) return fine();
    if (Math.floor(r.livelloDopo) > Math.floor(r.livelloPrima)) { await pagLivello(s, Math.floor(r.livelloPrima), Math.floor(r.livelloDopo)); if (s.chiusa) return fine(); }
    if (idx(g.gradoDopo) > Math.max(0, idx(g.gradoPrima))) { await pagGrado(s, idx(g.gradoPrima) < 0 ? 'F' : g.gradoPrima, g.gradoDopo, r.dopo.stats.generale); if (s.chiusa) return fine(); }
    const n = nuove(), dopo = n ? await pagCarte(s, n) : null;
    fine(); if (dopo === 'carte') apriCarte();
  }
  async function nuovoGrado(da, a, info) { const s = apri(); await pagGrado(s, da, a, info); if (sc === s) chiudi(); }
  /* in Home: il grado può salire anche con peso, circonferenze o un'analisi; se scende si aggiorna in silenzio */
  function controlla(info) {
    if (sc || !info || idx(info.grado) < 0 || info.punti == null || $('#carte')) return;
    const prima = dati.gradoVisto, su = prima != null && idx(info.grado) > idx(prima);
    segna(info.grado);
    if (su) nuovoGrado(prima, info.grado, info);
  }
  return { riepilogo, sequenza, nuovoGrado, controlla, chiudi, aperta: () => !!sc, _livello: async (da, a) => { const s = apri(); await pagLivello(s, da, a); if (sc === s) chiudi(); } };
})();
