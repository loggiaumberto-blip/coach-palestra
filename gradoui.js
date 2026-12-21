/* Coach Palestra – schermate di livello e grado (i calcoli sono in grado.js).
   Stile «Ossidiana» scelto da Umberto il 21/12: il grado generale ha uno stemma con le ali
   (dal bronzo lucido della F all'ossidiana con i bordi d'oro della S); reparti e statistiche
   hanno un badge semplice con il colore del grado (rosso → verde ad A → oro). Niente emoji. */
const OPZ_GRADO = () => ({ scheda: SCHEDA });
const NOMI_MUSCOLI = { petto: 'Petto', schiena: 'Schiena', spalle: 'Spalle', braccia: 'Braccia', gambe: 'Gambe', addome: 'Addome' };
const fmt1 = v => v == null ? '–' : String(v).replace('.', ',');
const it = n => Math.round(n).toLocaleString('it-IT');
const calcolaGrado = () => { try { return GRADO.calcola(dati, OPZ_GRADO()); } catch (e) { console.warn('grado', e); return null; } };

/* ---------- stemma con le ali (solo per il grado generale) ---------- */
const stemmaGrado = (() => {
  // materiale di ogni lettera: scuro, medio, chiaro, bordo
  const MAT = {
    F: ['#3a1a07', '#a8591f', '#f5c189', '#ffdcae'],
    E: ['#2a1308', '#7c4021', '#d99566', '#f0bf96'],
    D: ['#17181b', '#4f4f55', '#bdb7b2', '#e6e0db'],
    C: ['#10141a', '#46515e', '#c3cedb', '#eef3f8'],
    B: ['#090d14', '#25303f', '#93a9c3', '#d2e2f4'],
    A: ['#040507', '#1a1e24', '#6f7987', '#eef2f7'],
    S: ['#030304', '#15171b', '#5a5446', '#f5d27a']
  };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + hex(a).map((x, i) => Math.round(x + (hex(b)[i] - x) * t).toString(16).padStart(2, '0')).join('');
  const P2 = (x, y) => x.toFixed(1) + ',' + y.toFixed(1);

  /* una piuma: base vicino alla placca, punta affilata, dorso curvo */
  function piuma(bx, by, angDeg, L, w) {
    const a = angDeg * Math.PI / 180, dx = Math.cos(a), dy = -Math.sin(a), nx = -dy, ny = dx;
    const tx = bx + dx * L, ty = by + dy * L;
    return {
      d: `M${P2(bx - nx * w / 2, by - ny * w / 2)} C${P2(bx + dx * L * .38 - nx * w * 1.0, by + dy * L * .38 - ny * w * 1.0)} ${P2(tx - dx * L * .28 - nx * w * .5, ty - dy * L * .28 - ny * w * .5)} ${P2(tx, ty)} C${P2(tx - dx * L * .22 + nx * w * .12, ty - dy * L * .22 + ny * w * .12)} ${P2(bx + dx * L * .32 + nx * w * .42, by + dy * L * .32 + ny * w * .42)} ${P2(bx + nx * w / 2, by + ny * w / 2)}Z`,
      rib: `M${P2(bx + dx * 4, by + dy * 4)} Q${P2(bx + dx * L * .45 - nx * w * .35, by + dy * L * .45 - ny * w * .35)} ${P2(bx + dx * L * .82 - nx * w * .1, by + dy * L * .82 - ny * w * .1)}`
    };
  }

  let uidStemma = 0;
  const SENZA_MOTO = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function stemmaGrado(g) {
    const TINTE = GRADO.TINTE, GRADI = GRADO.GRADI.map(x => x[0]);
    if (!g || GRADI.indexOf(g) < 0) g = 'F';
    const t = GRADI.indexOf(g), p = (g.match(/\+/g) || []).length, fam = g[0], S = fam === 'S', id = 'st' + (uidStemma++);
    let [scuro, medio, chiaro, bordo] = MAT[fam];
    chiaro = mix(chiaro, '#ffffff', p * .12); medio = mix(medio, chiaro, p * .08);
    const n = [3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 6, 6, 6][t];
    // ali a V che salgono già dalla F: la piuma più alta è la più lunga; con i gradi crescono numero, lunghezza e apertura
    const L = 54 + t * 1.7, basso = 2 - t * .5, alto = 40 + t * .7;
    const lunghe = [], corte = [];
    for (let i = 0; i < n; i++) {
      const f = n > 1 ? i / (n - 1) : 0;
      lunghe.push(piuma(15, 13 - f * 13, basso + f * (alto - basso), L * (.72 + .4 * f), 16 - f * 3.5));
    }
    for (let i = 0; i < n - 1; i++) {
      const f = (i + .5) / (n - 1);
      corte.push(piuma(14, 11 - f * 11, basso + 3 + f * (alto - basso) * .92, L * (.46 + .2 * f), 17 - f * 3));
    }
    const coda = t >= 6 ? [piuma(12, 22, -28, 30 + t, 11), piuma(9, 25, -48, 24 + t * .8, 9)] : [];
    const sc = .9 + t * .009;
    const h = 34;
    let s = `<svg class="stemma" aria-label="Grado ${g}" viewBox="-112 -90 224 172" xmlns="http://www.w3.org/2000/svg"><defs>
      <linearGradient id="${id}a" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${scuro}"/><stop offset=".6" stop-color="${medio}"/><stop offset="1" stop-color="${mix(medio, chiaro, .6)}"/></linearGradient>
      <linearGradient id="${id}b" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${mix(scuro, medio, .3)}"/><stop offset=".55" stop-color="${mix(medio, chiaro, .35)}"/><stop offset="1" stop-color="${chiaro}"/></linearGradient>
      <linearGradient id="${id}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bordo}"/><stop offset=".45" stop-color="${mix(medio, bordo, .4)}"/><stop offset="1" stop-color="${scuro}"/></linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a1d27"/><stop offset="1" stop-color="#07080c"/></linearGradient>
      <linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f5c542"/><stop offset="1" stop-color="#8a5f05"/></linearGradient>
      <linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="-170" y1="-40" x2="-70" y2="40"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="${S ? '#ffe9a8' : '#ffffff'}" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        <animateTransform attributeName="gradientTransform" type="translate" values="-60 0;300 0;300 0" keyTimes="0;.55;1" dur="${S ? 2.8 : 3.4}s" repeatCount="indefinite"/></linearGradient>
      <radialGradient id="${id}h"><stop offset="0" stop-color="${S ? '#ffd45e' : TINTE[t]}" stop-opacity=".5"/><stop offset="1" stop-color="${S ? '#ffd45e' : TINTE[t]}" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}r" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="100"><stop offset=".3" stop-color="#fff6d0" stop-opacity=".5"/><stop offset="1" stop-color="#ffe38a" stop-opacity="0"/></radialGradient>
      <filter id="${id}g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    if (g === 'S++') s += `<g><g>${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M0,0 L${P2(Math.cos(a - .045) * 100, Math.sin(a - .045) * 100)} L${P2(Math.cos(a + .045) * 100, Math.sin(a + .045) * 100)}Z" fill="url(#${id}r)"/>`; }).join('')}<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="18s" repeatCount="indefinite"/></g></g>`;
    if (t >= 8) s += `<circle r="${54 + (t - 8) * 3}" fill="url(#${id}h)"/>`;
    s += `<g transform="scale(${sc})">`;
    const strato = (arr, fill, conRib) => arr.map(f => `<path d="${f.d}" fill="${fill}" stroke="${bordo}" stroke-width="${S ? 1.3 : .9}" stroke-opacity="${S ? .95 : .7}" stroke-linejoin="round"/>${conRib ? `<path d="${f.rib}" fill="none" stroke="${chiaro}" stroke-width=".8" stroke-opacity=".45" stroke-linecap="round"/>` : ''}`).join('');
    for (const lato of [1, -1]) {
      s += `<g transform="scale(${lato},1)">`;
      s += strato(coda, `url(#${id}a)`, false);
      s += strato(lunghe.slice().reverse(), `url(#${id}a)`, true);
      s += strato(corte.slice().reverse(), `url(#${id}b)`, true);
      if (p >= 1 || S) s += `<g fill="#fff" opacity="${S ? .08 : .05 + p * .04}">${corte.map(f => `<path d="${f.d}"/>`).join('')}</g>`;
      if (p >= 2 || S) s += `<g fill="url(#${id}s)" style="mix-blend-mode:screen" opacity=".7">${lunghe.concat(corte).map(f => `<path d="${f.d}"/>`).join('')}</g>`;
      s += `</g>`;
    }
    if (S) s += `<path d="M-22,-31 L-18,-50 L-10,-38 L-5,-56 L0,-42 L5,-56 L10,-38 L18,-50 L22,-31Z" fill="url(#${id}o)" stroke="#fff3c4" stroke-width=".8" filter="url(#${id}g)"/>`;
    // placca: bordo in metallo, interno scuro, filo interno
    s += `<path d="M0,${-h} L27,${-h * .48} L23,${h * .55} L0,${h} L-23,${h * .55} L-27,${-h * .48}Z" fill="url(#${id}p)" stroke="${bordo}" stroke-width="1"/>
      <path d="M0,${-h + 5} L21.5,${-h * .48 + 3} L18.5,${h * .55 - 3} L0,${h - 5.5} L-18.5,${h * .55 - 3} L-21.5,${-h * .48 + 3}Z" fill="url(#${id}i)"/>
      <path d="M0,${-h + 7.5} L19,${-h * .48 + 4.5} L16.5,${h * .55 - 4} L0,${h - 8} L-16.5,${h * .55 - 4} L-19,${-h * .48 + 4.5}Z" fill="none" stroke="${bordo}" stroke-opacity=".22" stroke-width=".7"/>`;
    if (t >= 8) s += `<path d="M0,${h + 1} L7,${h + 10} L0,${h + 19} L-7,${h + 10}Z" fill="${S ? '#ffd45e' : '#34d399'}" stroke="#fff" stroke-opacity=".6" filter="url(#${id}g)"/>`;
    s += `</g>`;
    // lettera e «+» (rombi dentro la placca)
    const yL = p ? 7 : 11;
    s += `<text x="0" y="${yL}" text-anchor="middle" font-family="Segoe UI Black, Arial Black, system-ui, sans-serif" font-weight="900" font-size="${p ? 30 : 34}" fill="${TINTE[t]}" stroke="#05060a" stroke-width="1" paint-order="stroke"${p || S ? ` filter="url(#${id}g)"` : ''}>${fam}</text>`;
    for (let k = 0; k < p; k++) { const x = (k - (p - 1) / 2) * 9, y = 17; s += `<path d="M${x},${y - 3.6} L${x + 3.6},${y} L${x},${y + 3.6} L${x - 3.6},${y}Z" fill="${TINTE[t]}" filter="url(#${id}g)"/>`; }
    if (t >= 12) s += [[-62, -42, 0], [66, -32, .7], [-44, 34, 1.3], [52, 40, 2]].map(([x, y, d]) => `<path d="M${x},${y - 6} L${x + 1.6},${y - 1.6} L${x + 6},${y} L${x + 1.6},${y + 1.6} L${x},${y + 6} L${x - 1.6},${y + 1.6} L${x - 6},${y} L${x - 1.6},${y - 1.6}Z" fill="#fff"><animate attributeName="opacity" values="0;1;0" dur="2.2s" begin="${d}s" repeatCount="indefinite"/></path>`).join('');
    s += `</svg>`;
    return SENZA_MOTO ? s.replace(/<animate(Transform)?\b[^>]*\/>/g, '') : s;
  }

  return stemmaGrado;
})();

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
