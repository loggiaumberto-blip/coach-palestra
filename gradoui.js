/* Coach Palestra – schermate di livello e grado (i calcoli sono in grado.js). */
const OPZ_GRADO = () => ({ scheda: SCHEDA });
const ICONE_STAT = { massa: '💪', definizione: '🔥', proporzioni: '🏛️', forza: '🏋️', costanza: '🎯' };
const NOMI_MUSCOLI = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe' };
const ICONE_REP = { petto: '🛡️', schiena: '🦅', spalle: '⛰️', braccia: '💪', gambe: '🦵', addome: '🧱' };
const fmt1 = v => v == null ? '–' : String(v).replace('.', ',');
const it = n => Math.round(n).toLocaleString('it-IT');
// materiale del badge: f, e, d, dp, c, cp, b, bp, a, ap, app, s, sp, spp (le texture sono in gradi.css)
const metallo = g => g ? 'm-' + g.toLowerCase().replace(/\+/g, 'p') : '';
const badgeGrado = (s, grande) => `<span class="badge-grado g-${s.colore || 'nessuno'} ${metallo(s.grado)}${grande ? ' grande' : ''}"${s.tinta ? ` style="--tinta:${s.tinta}"` : ''}><b>${esc(s.grado || '?')}</b></span>`;
const calcolaGrado = () => { try { return GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return null; } };

/* in Home, per primo: grado e livello (si tocca per aprire Progressi) */
function cartaHomeGrado() {
  const r = calcolaGrado();
  if (!r) return '';
  const g = r.stats.generale, lv = r.livello;
  const reparti = Object.entries(lv.reparti).map(([k, x]) => `<span class="rep-chip">${ICONE_REP[k]} <b class="num">${x.lv}</b></span>`).join('');
  return `<button class="carta personaggio home-grado tocca g-${g.colore}" data-a="nav" data-v="progressi"${g.tinta ? ` style="--tinta:${g.tinta}"` : ''}>
    <div class="riga">${badgeGrado(g, true)}<div class="cresci">
      <div class="etichetta">Grado ${g.punti != null ? '· ' + fmt1(g.punti) + ' / 100' : ''}</div>
      <div class="lv-grande">Livello ${lv.lv}</div>
      <div class="barra-prog xp"><i style="width:${(100 * lv.frazione).toFixed(1)}%"></i></div>
      <div class="tenue piccolo num">${g.prossimo && g.punti != null ? `${fmt1(g.mancano)} punti a ${esc(g.prossimo)}` : 'media dei tuoi reparti'}</div>
    </div><span class="freccia">›</span></div>
    <div class="rep-chips">${reparti}</div></button>`;
}

/* riga di un reparto muscolare: icona, nome, livello, barra XP */
function rigaReparto(k, x) {
  return `<div class="stat-gioco rep-riga"><span class="stat-ico">${ICONE_REP[k]}</span><div class="cresci">
    <div class="riga"><b class="cresci">${esc(x.nome)}</b>${x.settimana > 0 ? `<span class="su">▲${x.settimana}</span>` : ''}<span class="lv">Lv ${x.lv}</span></div>
    <div class="barra-prog piccola xp"><i style="width:${(100 * (x.lv >= 100 ? 1 : x.frazione)).toFixed(1)}%"></i></div>
    <div class="tenue piccolo num">${x.lv >= 100 ? 'Livello massimo!' : `${it(x.xpLivello)} / ${it(x.xpServe)} XP al livello ${x.lv + 1}`}</div></div></div>`;
}

function pannelloGrado() {
  const r = calcolaGrado();
  if (!r) return '';
  const S = r.stats, lv = r.livello, g = S.generale;
  let h = r.avvisi.map(a => `<div class="carta avviso-grado">⚠️ ${esc(a.testo)}</div>`).join('');
  h += `<div class="carta personaggio g-${g.colore}"${g.tinta ? ` style="--tinta:${g.tinta}"` : ''}>
    <div class="riga">${badgeGrado(g, true)}
      <div class="cresci"><div class="etichetta">Grado generale</div>
        <b class="num" style="font-size:22px">${fmt1(g.punti)}<small class="tenue"> / 100</small></b>
        ${g.prossimo ? `<div class="tenue piccolo">${fmt1(g.mancano)} punti a <b>${esc(g.prossimo)}</b>${S.generale.completo ? '' : ' · alcune statistiche sono ancora da calibrare'}</div>` : ''}
        <div class="barra-prog"><i style="width:${(100 * g.frazione).toFixed(1)}%"></i></div></div></div>
    <div class="livello-riga"><span class="lv">Lv ${lv.lv}</span><div class="cresci"><div class="barra-prog xp"><i style="width:${(100 * lv.frazione).toFixed(1)}%"></i></div>
      <div class="tenue piccolo num">Livello ${fmt1(lv.valore.toFixed(1))}: la media dei tuoi reparti${lv.settimana > 0 ? ` · <span class="su">▲${fmt1(lv.settimana.toFixed(1))} in 7 giorni</span>` : ''}</div></div></div></div>`;
  h += `<div class="carta"><div class="etichetta">Livelli dei reparti</div>`;
  for (const [k, x] of Object.entries(lv.reparti)) h += rigaReparto(k, x);
  h += `<div class="tenue piccolo" style="margin-top:6px">Ogni serie dà XP ai muscoli che lavora: di più con ripetizioni in più e pesi alti per te, di meno con pesi leggeri; una serie non completata ne toglie un po'. I livelli non scendono mai e salgono sempre più piano.</div></div>`;
  h += `<div class="carta"><div class="etichetta">Statistiche del fisico</div>`;
  for (const k of ['massa', 'definizione', 'proporzioni', 'forza', 'costanza']) {
    const s = S[k];
    h += `<div class="stat-gioco"><span class="stat-ico">${ICONE_STAT[k]}</span><div class="cresci">
      <div class="riga"><b class="cresci">${esc(s.nome)}</b>${s.punti != null ? `<span class="num">${fmt1(s.punti)}</span>${s.settimana > 0 ? `<span class="su">▲${fmt1(s.settimana)}</span>` : s.settimana < 0 ? `<span class="giu">▼${fmt1(-s.settimana)}</span>` : ''}` : ''}${badgeGrado(s)}</div>
      ${s.punti != null ? `<div class="barra-prog piccola g-${s.colore}"><i style="width:${(100 * s.frazione).toFixed(1)}%"></i></div><div class="tenue piccolo">${esc(s.obiettivo || '')}</div>`
        : `<div class="tenue piccolo">Da calibrare: servono ${esc(s.manca || 'dati')}.</div>`}</div></div>`;
  }
  h += `</div><div class="carta"><div class="etichetta">Grado dei muscoli</div><div class="muscoli-gradi">${Object.entries(r.muscoli).map(([m, s]) => `<div>${s.punti != null ? badgeGrado(s) : '<span class="badge-grado g-nessuno"><b>?</b></span>'}<small>${NOMI_MUSCOLI[m]}</small></div>`).join('')}</div>
    <div class="scala-gradi">${GRADO.GRADI.map(([x], i) => `<span class="badge-grado ${metallo(x)}" style="--tinta:${GRADO.TINTE[i]}"><b>${x}</b></span>`).join('')}</div>
    <div class="tenue piccolo">F è il tuo punto di partenza, <b class="t-verde">A</b> l'obiettivo, <b class="t-oro">S</b> un fisico ottimo. Il livello misura quanto ti alleni e sale sempre; i gradi seguono il corpo e la forza veri, quindi possono anche scendere.</div></div>`;
  return h;
}

/* riquadro per la fine dell'allenamento: XP per reparto, livelli saliti, statistiche che si muovono */
function riepilogoGrado(rec) {
  let r;
  try { r = GRADO.riepilogo(dati, rec, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return ''; }
  const rep = Object.entries(r.reparti).filter(([, x]) => x.xp > 0 || x.dopo > x.prima).sort((a, b) => b[1].xp - a[1].xp);
  const tot = rep.reduce((a, [, x]) => a + x.xp, 0);
  let h = `<div class="carta festa-carta"><h2>⚡ +${it(tot)} XP</h2>`;
  for (const [k, x] of rep) if (x.dopo > x.prima) h += `<div class="lv-up">⬆️ ${ICONE_REP[k]} ${esc(x.nome)} +${x.dopo - x.prima} · livello <b>${x.dopo}</b>!</div>`;
  if (Math.floor(r.livelloDopo) > Math.floor(r.livelloPrima)) h += `<div class="lv-up">🌟 Livello generale <b>${Math.floor(r.livelloDopo)}</b>!</div>`;
  for (const [k, x] of rep) h += `<div class="voce"><span>${ICONE_REP[k]} ${esc(x.nome)}</span><span class="num">+${it(x.xp)} XP · Lv ${x.dopo}</span></div>`;
  const d = r.dettaglio;
  if (d) {
    const parti = [];
    if (d.extra) parti.push(`${d.extra} ${d.extra === 1 ? 'serie' : 'serie'} oltre il massimo (bonus)`);
    if (d.record.length) parti.push(`${d.record.length} ${d.record.length === 1 ? 'record' : 'record'} (+XP)`);
    if (d.fallite) parti.push(`${d.fallite} ${d.fallite === 1 ? 'serie non completata' : 'serie non completate'} (−XP)`);
    if (r.bonusSett) parti.push('3ª seduta della settimana (+15%)');
    if (parti.length) h += `<div class="tenue piccolo" style="margin-top:6px">${parti.join(' · ')}</div>`;
  }
  const mosse = Object.entries(r.diff).filter(([k, dd]) => k !== 'generale' && dd.delta && Math.abs(dd.delta) >= 0.1);
  if (mosse.length) h += `<div class="etichetta" style="margin-top:10px">Statistiche</div>`;
  for (const [k, dd] of mosse) h += `<div class="voce"><span>${ICONE_STAT[k]} ${esc(r.dopo.stats[k].nome)}</span><span class="num ${dd.delta > 0 ? 'su' : 'giu'}">${fmt1(dd.prima)} → <b>${fmt1(dd.dopo)}</b>${dd.gradoDopo !== dd.gradoPrima ? ` · ${esc(dd.gradoPrima)} → <b>${esc(dd.gradoDopo)}</b>` : ''}</span></div>`;
  const gen = r.dopo.stats.generale;
  if (gen.prossimo && gen.punti != null) h += `<div class="tenue piccolo" style="margin-top:6px">Grado generale ${esc(gen.grado)} · mancano ${fmt1(gen.mancano)} punti a ${esc(gen.prossimo)}</div>`;
  return h + `</div>`;
}
