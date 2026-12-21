/* Coach Palestra – schermate di livello e grado (i calcoli sono in grado.js). */
/* ================= STATISTICHE E GRADO (calcoli in grado.js) ================= */
const OPZ_GRADO = () => ({ scheda: SCHEDA, puntiTraguardo: id => { const t = TRAGUARDI.L.find(x => x.id === id); return t ? TRAGUARDI.PUNTI[t.rarita] : 25; } });
const ICONE_STAT = { massa: '💪', definizione: '🔥', proporzioni: '🏛️', forza: '🏋️', costanza: '🎯' };
const NOMI_MUSCOLI = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe' };
const badgeGrado = (s, grande) => `<span class="badge-grado g-${s.colore || 'nessuno'}${grande ? ' grande' : ''}"${s.tinta ? ` style="--tinta:${s.tinta}"` : ''}>${esc(s.grado || '?')}</span>`;
/* in Home, per primo: grado e livello (si tocca per aprire Progressi) */
function cartaHomeGrado() {
  let r;
  try { r = GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return ''; }
  const g = r.stats.generale, lv = r.livello;
  return `<button class="carta personaggio home-grado tocca g-${g.colore}" data-a="nav" data-v="progressi"${g.tinta ? ` style="--tinta:${g.tinta}"` : ''}>
    <div class="riga">${badgeGrado(g, true)}<div class="cresci">
      <div class="etichetta">Grado ${g.punti != null ? '· ' + fmt1(g.punti) + ' / 100' : ''}</div>
      <div class="lv-grande">Livello ${lv.lv}</div>
      <div class="barra-prog xp"><i style="width:${(100 * lv.frazione).toFixed(1)}%"></i></div>
      <div class="tenue piccolo num">${lv.xpLivello.toLocaleString('it-IT')} / ${lv.xpServe.toLocaleString('it-IT')} XP${g.prossimo && g.punti != null ? ` · ${fmt1(g.mancano)} punti a ${esc(g.prossimo)}` : ''}</div>
    </div><span class="freccia">›</span></div></button>`;
}
const fmt1 = v => v == null ? '–' : String(v).replace('.', ',');
function pannelloGrado() {
  let r;
  try { r = GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return ''; }
  const S = r.stats, lv = r.livello, g = S.generale;
  let h = r.avvisi.map(a => `<div class="carta avviso-grado">⚠️ ${esc(a.testo)}</div>`).join('');
  h += `<div class="carta personaggio g-${g.colore}">
    <div class="riga">${badgeGrado(g, true)}
      <div class="cresci"><div class="etichetta">Grado generale</div>
        <b class="num" style="font-size:22px">${fmt1(g.punti)}<small class="tenue"> / 100</small></b>
        ${g.prossimo ? `<div class="tenue piccolo">${fmt1(g.mancano)} punti a <b>${esc(g.prossimo)}</b>${S.generale.completo ? '' : ' · alcune statistiche sono ancora da calibrare'}</div>` : ''}
        <div class="barra-prog"><i style="width:${(100 * g.frazione).toFixed(1)}%"></i></div></div></div>
    <div class="livello-riga"><span class="lv">Lv ${lv.lv}</span><div class="cresci"><div class="barra-prog xp"><i style="width:${(100 * lv.frazione).toFixed(1)}%"></i></div>
      <div class="tenue piccolo num">${lv.xpLivello.toLocaleString('it-IT')} / ${lv.xpServe.toLocaleString('it-IT')} XP al livello ${lv.lv + 1}</div></div></div></div>`;
  h += `<div class="carta">`;
  for (const k of ['massa', 'definizione', 'proporzioni', 'forza', 'costanza']) {
    const s = S[k];
    h += `<div class="stat-gioco"><span class="stat-ico">${ICONE_STAT[k]}</span><div class="cresci">
      <div class="riga"><b class="cresci">${esc(s.nome)}</b>${s.punti != null ? `<span class="num">${fmt1(s.punti)}</span>${s.settimana > 0 ? `<span class="su">▲${fmt1(s.settimana)}</span>` : s.settimana < 0 ? `<span class="giu">▼${fmt1(-s.settimana)}</span>` : ''}` : ''}${badgeGrado(s)}</div>
      ${s.punti != null ? `<div class="barra-prog piccola g-${s.colore}"><i style="width:${(100 * s.frazione).toFixed(1)}%"></i></div><div class="tenue piccolo">${esc(s.obiettivo || '')}</div>`
        : `<div class="tenue piccolo">Da calibrare: servono ${esc(s.manca || 'dati')}.</div>`}</div></div>`;
  }
  h += `</div><div class="carta"><div class="etichetta">Muscoli</div><div class="muscoli-gradi">${Object.entries(r.muscoli).map(([m, s]) => `<div>${s.punti != null ? badgeGrado(s) : '<span class="badge-grado g-nessuno">?</span>'}<small>${NOMI_MUSCOLI[m]}</small></div>`).join('')}</div>
    <div class="scala-gradi">${GRADO.GRADI.map(([x], i) => `<span class="g" style="--tinta:${GRADO.TINTE[i]}">${x}</span>`).join('')}</div>
    <div class="tenue piccolo">F è il tuo punto di partenza, <b class="t-verde">A</b> l'obiettivo, <b class="t-oro">S</b> un fisico ottimo. Il livello sale sempre; i gradi seguono il corpo e la forza veri, quindi possono anche scendere.</div></div>`;
  return h;
}
/* riquadro per la fine dell'allenamento: XP, livello e statistiche che si muovono */
function riepilogoGrado(rec) {
  let r;
  try { r = GRADO.riepilogo(dati, rec, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return ''; }
  const mosse = Object.entries(r.diff).filter(([k, d]) => k !== 'generale' && d.delta && Math.abs(d.delta) >= 0.1);
  let h = `<div class="carta festa-carta"><h2>⚡ +${r.xp.toLocaleString('it-IT')} XP</h2>`;
  if (r.livelloDopo > r.livelloPrima) h += `<div class="lv-up">⬆️ Livello ${r.livelloDopo}!</div>`;
  for (const [k, d] of mosse) h += `<div class="voce"><span>${ICONE_STAT[k]} ${esc(r.dopo.stats[k].nome)}</span><span class="num ${d.delta > 0 ? 'su' : 'giu'}">${fmt1(d.prima)} → <b>${fmt1(d.dopo)}</b>${d.gradoDopo !== d.gradoPrima ? ` · ${esc(d.gradoPrima)} → <b>${esc(d.gradoDopo)}</b>` : ''}</span></div>`;
  const gen = r.dopo.stats.generale;
  if (gen.prossimo && gen.punti != null) h += `<div class="tenue piccolo" style="margin-top:6px">Grado generale ${esc(gen.grado)} · mancano ${fmt1(gen.mancano)} punti a ${esc(gen.prossimo)}</div>`;
  return h + `</div>`;
}

