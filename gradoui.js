/* Coach Palestra – schermate di livello e grado (i calcoli sono in grado.js).
   Il grado generale ha il logo «Art déco» scelto da Umberto il 22/12; reparti e statistiche
   hanno un badge semplice con il colore del grado (rosso → verde ad A → oro). Niente emoji. */
const OPZ_GRADO = () => ({ scheda: SCHEDA });
const NOMI_MUSCOLI = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe', addome: 'Addome' };
const fmt1 = v => v == null ? '–' : String(v).replace('.', ',');
const it = n => Math.round(n).toLocaleString('it-IT');
const calcolaGrado = () => { try { return GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return null; } };

/* ---------- stemma (solo per il grado generale) ---------- */
/* stemma del grado generale: i loghi «Art déco» scelti da Umberto il 22/12 (immagini in gradi/, ritagliate dalla
   sua proposta 2), con un riflesso che passa sul logo e particelle che salgono: più il grado è alto, più sono. */
const FILE_GRADO = { F: 'f', E: 'e', D: 'd', 'D+': 'd', C: 'c', 'C+': 'cp', B: 'b', 'B+': 'bp', A: 'a', 'A+': 'ap', 'A++': 'app', S: 's', 'S+': 'sp', 'S++': 'spp' };
const PARTICELLE = [2, 3, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 17, 22];
function stemmaGrado(g) {
  if (!FILE_GRADO[g]) g = 'F';
  const t = GRADO.GRADI.findIndex(x => x[0] === g), S = g[0] === 'S', src = `gradi/${FILE_GRADO[g]}.webp`;
  const col = S ? '#ffe08a' : GRADO.TINTE[t];
  let part = '';
  for (let i = 0; i < PARTICELLE[t]; i++) {
    const r = k => ((Math.sin((i + 1) * 12.9898 * k + t * 78.233) * 43758.5453) % 1 + 1) % 1;   // posizioni fisse, non casuali a ogni disegno
    part += `<i style="--x:${(8 + r(1) * 84).toFixed(1)}%;--y:${(30 + r(2) * 62).toFixed(1)}%;--d:${(r(3) * 4).toFixed(2)}s;--t:${(2.6 + r(4) * 2.4).toFixed(2)}s;--s:${(2 + r(5) * (t >= 8 ? 3 : 2)).toFixed(1)}px"></i>`;
  }
  return `<div class="stemma g${t}${S ? ' oro' : ''}" role="img" aria-label="Grado ${g}" style="--img:url(${src});--pc:${col};--giro:${(5.5 - t * 0.25).toFixed(2)}s">
    <img src="${src}" alt="" draggable="false"><span class="lucido"></span>${g === 'D+' ? '<b class="piu-d">+</b>' : ''}<span class="particelle">${part}</span></div>`;
}

/* badge semplice: lettera con il colore del grado */
function badgeGrado(s) {
  if (!s || !s.grado || s.punti == null) return '<span class="bdg vuoto">–</span>';
  return `<span class="bdg${s.grado[0] === 'S' ? ' oro' : ''}" style="--c:${s.tinta || '#8b93a7'}">${esc(s.grado)}</span>`;
}
const barraLin = f => `<div class="barra-lin"><i style="width:${Math.max(2, Math.min(100, Math.round((f || 0) * 100)))}%"></i></div>`;
const sottoGrado = g => g.prossimo && g.punti != null ? `prossimo grado ${esc(g.prossimo)}<span class="num">${fmt1(g.mancano)} punti</span>` : g.punti == null ? '<span>da calibrare: servono le misure</span>' : '<span>grado massimo</span>';

/* in Home, per primo: grado e livello (si tocca per aprire Progressi) */
function cartaHomeGrado() {
  const r = calcolaGrado();
  if (!r) return '';
  const g = r.stats.generale, lv = r.livello;
  return `<button class="carta eroe-grado home-grado tocca" data-a="nav" data-v="progressi">
    <div class="eroe-riga">${stemmaGrado(g.grado)}<div class="cresci">
      <div class="eroe-nome">GRADO ${esc(g.grado || 'F')}${g.punti != null ? ' · ' + fmt1(g.punti) + ' / 100' : ''}</div>
      <div class="lv-grande num"><small>LV</small>${lv.lv}</div>${barraLin(lv.frazione)}
      <div class="eroe-sotto">${sottoGrado(g)}</div></div></div>
    <div class="rep-chips">${Object.entries(lv.reparti).map(([k, x]) => `<span class="rep-chip"><small>${esc(x.nome)}</small><b class="num">${x.lv}</b></span>`).join('')}</div></button>`;
}

/* grafico radar dei reparti: la scala si allarga man mano che i livelli salgono */
function radarReparti(reparti) {
  const voci = Object.values(reparti), max = Math.max(...voci.map(x => x.lv));
  const scala = Math.min(100, Math.max(40, Math.ceil((max + 6) / 20) * 20));
  const cx = 150, cy = 136, R = 96, ang = i => -Math.PI / 2 + i * Math.PI / 3, P = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))].map(v => v.toFixed(1));
  let s = `<svg class="radar" viewBox="0 0 300 292" role="img" aria-label="Livelli dei reparti">`;
  for (const k of [.25, .5, .75, 1]) s += `<polygon points="${voci.map((_, i) => P(i, R * k).join(',')).join(' ')}" fill="none" stroke="#2a2f4d"/>`;
  voci.forEach((_, i) => { const [x, y] = P(i, R); s += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#2a2f4d"/>`; });
  s += `<polygon points="${voci.map((x, i) => P(i, R * Math.min(1, (x.lv + x.frazione) / scala)).join(',')).join(' ')}" fill="rgba(110,168,255,.25)" stroke="#6ea8ff" stroke-width="2" stroke-linejoin="round"/>`;
  voci.forEach((x, i) => { const [tx, ty] = P(i, R + 22); s += `<text x="${tx}" y="${ty}" fill="#a9afd3" font-size="11" font-weight="700" text-anchor="middle">${esc(x.nome.toUpperCase())}</text><text x="${tx}" y="${+ty + 15}" fill="#fff" font-size="15" font-weight="900" text-anchor="middle">${x.lv}</text>`; });
  return s + `<text x="${cx}" y="289" fill="#555b80" font-size="10" text-anchor="middle">scala fino al livello ${scala}</text></svg>`;
}

function pannelloGrado() {
  const r = calcolaGrado();
  if (!r) return '';
  const S = r.stats, lv = r.livello, g = S.generale;
  let h = r.avvisi.map(a => `<div class="carta avviso-grado">${esc(a.testo)}</div>`).join('');
  h += `<div class="carta eroe-grado"><div class="eroe-riga">${stemmaGrado(g.grado)}<div class="cresci">
      <div class="eroe-nome">GRADO ${esc(g.grado || 'F')}${g.punti != null ? ' · ' + fmt1(g.punti) + ' / 100' : ''}</div>
      <div class="lv-grande num"><small>LV</small>${lv.lv}</div>${barraLin(lv.frazione)}
      <div class="eroe-sotto">${sottoGrado(g)}</div></div></div>
    ${g.punti != null && !g.completo ? '<div class="tenue piccolo" style="margin-top:8px">Alcune statistiche sono ancora da calibrare.</div>' : ''}</div>`;
  h += `<div class="carta"><div class="etichetta">Reparti</div>${radarReparti(lv.reparti)}`;
  for (const [k, x] of Object.entries(lv.reparti)) {
    h += `<div class="riga-gioco">${badgeGrado(r.muscoli[k])}<span class="n">${esc(x.nome)}${x.settimana > 0 ? ` <span class="su">▲${x.settimana}</span>` : ''}</span><span class="v num">LV ${x.lv}</span>${barraLin(x.lv >= 100 ? 1 : x.frazione)}</div>`;
  }
  h += `<div class="tenue piccolo" style="margin-top:8px">Ogni serie dà XP ai muscoli che lavora: di più con ripetizioni in più e pesi alti per te, di meno con pesi leggeri; una serie non completata ne toglie un po'. I livelli non scendono mai.</div></div>`;
  h += `<div class="carta"><div class="etichetta">Statistiche</div>`;
  for (const k of ['massa', 'definizione', 'proporzioni', 'forza', 'costanza']) {
    const s = S[k];
    h += `<div class="riga-gioco">${badgeGrado(s)}<span class="n">${esc(s.nome)}${s.settimana > 0 ? ` <span class="su">▲${fmt1(s.settimana)}</span>` : s.settimana < 0 ? ` <span class="giu">▼${fmt1(-s.settimana)}</span>` : ''}</span><span class="v num">${fmt1(s.punti)}</span>${barraLin(s.punti != null ? s.frazione : 0)}</div>
      <div class="sotto-riga tenue piccolo">${s.punti != null ? esc(s.obiettivo || '') : 'Da calibrare: servono ' + esc(s.manca || 'dati') + '.'}</div>`;
  }
  h += `</div><div class="carta"><div class="etichetta">Tutti i gradi</div><div class="scala-stemmi">${GRADO.GRADI.map(([x]) => `<div class="${x === g.grado ? 'attuale' : ''}">${stemmaGrado(x)}<small>${x}</small></div>`).join('')}</div>
    <div class="tenue piccolo">F è il tuo punto di partenza, A l'obiettivo, S un fisico ottimo. Il livello misura quanto ti alleni e sale sempre; i gradi seguono il corpo e la forza veri, quindi possono anche scendere.</div></div>`;
  return h;
}

/* fine allenamento: XP per reparto, livelli saliti, statistiche che si muovono */
function riepilogoGrado(rec) {
  let r;
  try { r = GRADO.riepilogo(dati, rec, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return ''; }
  const rep = Object.entries(r.reparti).filter(([, x]) => x.xp > 0 || x.dopo > x.prima).sort((a, b) => b[1].xp - a[1].xp);
  const tot = rep.reduce((a, [, x]) => a + x.xp, 0);
  let h = `<div class="carta festa-carta"><h2>+${it(tot)} XP</h2>`;
  for (const [, x] of rep) if (x.dopo > x.prima) h += `<div class="lv-up">▲ ${esc(x.nome)} +${x.dopo - x.prima} · livello <b>${x.dopo}</b></div>`;
  if (Math.floor(r.livelloDopo) > Math.floor(r.livelloPrima)) h += `<div class="lv-up">▲ Livello generale <b>${Math.floor(r.livelloDopo)}</b></div>`;
  for (const [, x] of rep) h += `<div class="voce"><span>${esc(x.nome)}</span><span class="num">+${it(x.xp)} XP · LV ${x.dopo}</span></div>`;
  const d = r.dettaglio;
  if (d) {
    const parti = [];
    if (d.extra) parti.push(`${d.extra} serie oltre il massimo (bonus)`);
    if (d.record.length) parti.push(`${d.record.length} record (+XP)`);
    if (d.fallite) parti.push(`${d.fallite} ${d.fallite === 1 ? 'serie non completata' : 'serie non completate'} (−XP)`);
    if (r.bonusSett) parti.push('3ª seduta della settimana (+15%)');
    if (parti.length) h += `<div class="tenue piccolo" style="margin-top:6px">${parti.join(' · ')}</div>`;
  }
  const mosse = Object.entries(r.diff).filter(([k, dd]) => k !== 'generale' && dd.delta && Math.abs(dd.delta) >= 0.1);
  if (mosse.length) h += `<div class="etichetta" style="margin-top:10px">Statistiche</div>`;
  for (const [k, dd] of mosse) h += `<div class="voce"><span>${esc(r.dopo.stats[k].nome)}</span><span class="num ${dd.delta > 0 ? 'su' : 'giu'}">${fmt1(dd.prima)} → <b>${fmt1(dd.dopo)}</b>${dd.gradoDopo !== dd.gradoPrima ? ` · ${esc(dd.gradoPrima)} → <b>${esc(dd.gradoDopo)}</b>` : ''}</span></div>`;
  const gen = r.dopo.stats.generale;
  if (gen.prossimo && gen.punti != null) h += `<div class="tenue piccolo" style="margin-top:6px">Grado generale ${esc(gen.grado)} · mancano ${fmt1(gen.mancano)} punti a ${esc(gen.prossimo)}</div>`;
  return h + `</div>`;
}

/* medaglia dei traguardi (al posto delle emoji): colore della rarità, grigia se non ancora sbloccata, «?» se segreta */
const COL_RARITA = { comune: ['#aab2c0', '#4b5160'], noncomune: ['#4ade80', '#14532d'], raro: ['#38bdf8', '#0c4a6e'], epico: ['#a78bfa', '#3b2178'], leggendario: ['#f5c542', '#7a5205'] };
function medagliaTraguardo(rarita, sbloccato, px = 40) {
  const [c, s] = rarita && sbloccato ? COL_RARITA[rarita] || COL_RARITA.comune : ['#4b5175', '#1c1f33'];
  const id = 'md' + (uidMedaglia++);
  return `<svg class="medaglia" width="${px}" height="${px}" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${s}"/></linearGradient></defs>
    <path d="M13 2 L19 15 L15 17 L9 4Z M27 2 L21 15 L25 17 L31 4Z" fill="${s}" opacity=".9"/>
    <circle cx="20" cy="25" r="12.5" fill="url(#${id})" stroke="${c}" stroke-width="1.2"/>
    <circle cx="20" cy="25" r="8.6" fill="none" stroke="#fff" stroke-opacity="${sbloccato ? .35 : .12}"/>
    ${rarita ? `<path d="M20 18.6 l1.9 3.9 4.3.6 -3.1 3 .7 4.3 -3.8-2 -3.8 2 .7-4.3 -3.1-3 4.3-.6Z" fill="#fff" fill-opacity="${sbloccato ? .9 : .25}"/>` : '<text x="20" y="30" text-anchor="middle" font-size="13" font-weight="900" fill="#8a90b5">?</text>'}</svg>`;
}
let uidMedaglia = 0;
