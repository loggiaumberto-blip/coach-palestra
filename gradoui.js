/* Coach Palestra – schermate di livello e grado (i calcoli sono in grado.js).
   Il grado generale ha il logo «Art déco» scelto da Umberto il 22/12; reparti e statistiche
   hanno un badge semplice con il colore del grado (rosso → verde ad A → oro). Niente emoji. */
const OPZ_GRADO = () => ({ scheda: SCHEDA });
const NOMI_MUSCOLI = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe', addome: 'Addome' };
const fmt1 = v => v == null ? '–' : String(v).replace('.', ',');
const it = n => Math.round(n).toLocaleString('it-IT');
const calcolaGrado = () => { try { return GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return null; } };

/* ---------- stemma (solo per il grado generale) ---------- */
/* stemma del grado generale: i loghi «Art déco» scelti da Umberto il 22/12, ridisegnati in vettoriale (loghi.js).
   Gli effetti si aggiungono salendo di grado (stile in gradi.css):
   F brace che respira · E riflesso · D/D+/C ventagli che si aprono (D+ gemme) · C+ ali che si muovono · B/B+ raggi che pulsano
   A aura e gemme · A+ raggi più vivi · A++ onda d'urto · S sole che gira e stelle · S+ secondo sole · S++ scintille in orbita. */
const PARTICELLE = [0, 0, 2, 3, 4, 5, 6, 8, 9, 11, 13, 14, 17, 22];
const LUCCICHII = { 'D+': [[50, 29.6], [50, 79.6]], A: [[50, 28.3], [50, 81.2]], 'A+': [[50, 17], [50, 92]], 'A++': [[50, 15], [50, 94], [8, 25], [92, 25]],
  S: [[50, 15.5], [9, 22], [91, 22]], 'S+': [[50, 13], [10, 21.5], [90, 21.5], [50, 95]], 'S++': [[50, 24.6], [50, 83.3], [9, 17], [91, 17], [15, 85], [85, 85]] };
function stemmaGrado(g, { mini = false, nasce = false } = {}) {
  if (!LOGHI[g]) g = 'F';
  const t = GRADO.GRADI.findIndex(x => x[0] === g), S = g[0] === 'S', L = LOGHI[g];
  const col = S ? '#ffe08a' : GRADO.TINTE[t];
  const img = (k, cl) => `<img src="${L[k]}" class="${cl}" alt="" draggable="false" decoding="sync">`;
  let part = '';
  for (let i = 0; i < Math.ceil(PARTICELLE[t] * (mini ? .5 : 1)); i++) {
    const r = k => ((Math.sin((i + 1) * 12.9898 * k + t * 78.233) * 43758.5453) % 1 + 1) % 1;   // posizioni fisse, non casuali a ogni disegno
    part += `<i style="--x:${(8 + r(1) * 84).toFixed(1)}%;--y:${(30 + r(2) * 62).toFixed(1)}%;--d:${(r(3) * -4).toFixed(2)}s;--t:${(2.6 + r(4) * 2.4).toFixed(2)}s;--s:${(2 + r(5) * (t >= 8 ? 3 : 2)).toFixed(1)}px"></i>`;
  }
  const luci = (LUCCICHII[g] || []).map(([x, y], i) => `<i class="luccica" style="left:${x}%;top:${y}%;--d:${(i * .9 - 4).toFixed(1)}s"></i>`).join('');
  return `<div class="stemma g${t}${S ? ' oro' : ''}${nasce ? ' nasce' : ''}" role="img" aria-label="Grado ${g}" style="--img:url(${L.tutto});--pc:${col};--giro:${(6.5 - t * 0.28).toFixed(2)}s;--apre:${(1 + t * .27).toFixed(2)}deg">
    ${t >= 8 || t === 0 ? '<span class="aura"></span>' : ''}${S ? '<span class="sole"></span>' : ''}${t >= 12 ? '<span class="sole due"></span>' : ''}${t >= 10 ? '<span class="onda"></span>' : ''}
    ${L.raggi ? img('raggi', 'raggi-l') : ''}${L.ali ? `<span class="lato">${img('ali', 'ala')}</span><span class="lato dx">${img('ali', 'ala')}</span>` : ''}
    ${img(L.base ? 'base' : 'tutto', 'base')}${t >= 1 ? '<span class="lucido"></span>' : ''}${luci}${t === 13 ? '<span class="orbita"><i></i><i></i><i></i></span>' : ''}
    ${part ? `<span class="particelle">${part}</span>` : ''}</div>`;
}
/* i loghi fuori dallo schermo si fermano, per non consumare batteria */
const osservaStemmi = 'IntersectionObserver' in window ? new IntersectionObserver(v => v.forEach(x => x.target.classList.toggle('fermo', !x.isIntersecting))) : null;
function guardaStemmi() { if (osservaStemmi) { osservaStemmi.disconnect(); document.querySelectorAll('.stemma').forEach(e => osservaStemmi.observe(e)); } }

/* badge semplice: lettera con il colore del grado */
function badgeGrado(s) {
  if (!s || !s.grado || s.punti == null) return '<span class="bdg vuoto">–</span>';
  return `<span class="bdg${s.grado[0] === 'S' ? ' oro' : ''}" style="--c:${s.tinta || '#8b93a7'}">${esc(s.grado)}</span>`;
}
const barraLin = f => `<div class="barra-lin"><i style="width:${Math.max(2, Math.min(100, Math.round((f || 0) * 100)))}%"></i></div>`;
const sottoGrado = g => g.prossimo && g.punti != null ? `prossimo grado ${esc(g.prossimo)}<span class="num">${fmt1(g.mancano)} punti</span>` : g.punti == null ? '<span>da calibrare: servono le misure</span>' : '<span>grado massimo</span>';

const tintaGrado = g => g.grado && g.grado[0] === 'S' ? '#f5c542' : g.tinta || '#4f7dff';

/* in Home, per primo: grado e livello (si tocca per aprire Progressi) */
let ultimoGrado = null;   // grado mostrato in Home: feste.js controlla se è salito
function cartaHomeGrado() {
  const r = calcolaGrado();
  ultimoGrado = r && r.stats.generale;
  if (!r) return '';
  const g = r.stats.generale, lv = r.livello;
  return `<button class="carta eroe-grado home-grado tocca" data-a="nav" data-v="progressi" style="--tg:${tintaGrado(g)}">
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
  h += `<div class="carta eroe-grado" style="--tg:${tintaGrado(g)}"><div class="eroe-riga">${stemmaGrado(g.grado)}<div class="cresci">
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
  h += `</div><div class="carta"><div class="etichetta">Tutti i gradi</div><div class="scala-stemmi">${GRADO.GRADI.map(([x]) => `<div class="${x === g.grado ? 'attuale' : ''}">${stemmaGrado(x, { mini: true })}<small>${x}</small></div>`).join('')}</div>
    <div class="tenue piccolo">F è il tuo punto di partenza, A l'obiettivo, S un fisico ottimo. Il livello misura quanto ti alleni e sale sempre; i gradi seguono il corpo e la forza veri, quindi possono anche scendere.</div></div>`;
  return h;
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
