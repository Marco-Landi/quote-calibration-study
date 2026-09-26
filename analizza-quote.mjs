/*
 * Le quote dei bookmaker dicono la verita'? — analisi di calibrazione
 *
 * Domanda: la probabilita' implicita in una quota corrisponde alla frequenza
 * con cui quell'esito si verifica davvero?
 *
 * Metodo, in tre passaggi:
 *  1. Da ogni quota decimale ricavo la probabilita' implicita LORDA (1/quota).
 *     Le tre probabilita' di una partita sommano a piu' di 100%: l'eccesso e'
 *     il margine del bookmaker.
 *  2. Normalizzo dividendo per la somma, cosi' le tre sommano esattamente a 1.
 *     Questo toglie il margine e lascia la previsione "pura" del bookmaker.
 *     (E' il metodo piu' semplice e trasparente. Esistono normalizzazioni piu'
 *     raffinate — Shin, power — ma richiedono assunzioni: qui si vede tutto.)
 *  3. Raggruppo gli esiti per fascia di probabilita' e confronto la media
 *     prevista con la frequenza osservata, con test di significativita'.
 *
 * Uso le quote di CHIUSURA (B365C*): sono il prezzo finale, quello che ha
 * incorporato formazioni, infortuni e il denaro scommesso.
 *
 * Zero dipendenze. node analizza-quote.mjs
 */
import fs from 'fs';
import path from 'path';

const LEGHE = {
  I1: 'Serie A',
  E0: 'Premier League',
  SP1: 'Liga',
  D1: 'Bundesliga',
  F1: 'Ligue 1',
};
const DIR = path.join(import.meta.dirname, 'data');
const OUT = path.join(import.meta.dirname, 'results');
fs.mkdirSync(OUT, { recursive: true });

// ── lettura ────────────────────────────────────────────────────────────────
const leggiCsv = (file) => {
  const txt = fs.readFileSync(file, 'utf8').replace(/^﻿/, '');
  const lines = txt.split(/\r?\n/).filter((l) => l.trim());
  const head = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((l) => {
    const c = l.split(',');
    const o = {};
    head.forEach((h, i) => { o[h] = (c[i] || '').trim(); });
    return o;
  });
};

const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

const partite = [];
for (const [codice, nome] of Object.entries(LEGHE)) {
  for (const f of fs.readdirSync(DIR).filter((x) => x.startsWith(`${codice}-`))) {
    const stagione = f.slice(codice.length + 1, codice.length + 5);
    for (const r of leggiCsv(path.join(DIR, f))) {
      const esito = r.FTR;
      if (!'HDA'.includes(esito)) continue;
      const ch = [num(r.B365CH), num(r.B365CD), num(r.B365CA)];
      const ap = [num(r.B365H), num(r.B365D), num(r.B365A)];
      const ps = [num(r.PSCH), num(r.PSCD), num(r.PSCA)];
      if (!ch.every((x) => x && x > 1)) continue;
      partite.push({
        lega: nome, stagione, esito,
        chiusura: ch,
        apertura: ap.every((x) => x && x > 1) ? ap : null,
        pinnacle: ps.every((x) => x && x > 1) ? ps : null,
      });
    }
  }
}

// ── strumenti ──────────────────────────────────────────────────────────────
const somma = (a) => a.reduce((x, y) => x + y, 0);
const margine = (q) => somma(q.map((x) => 1 / x)) - 1;
const normalizza = (q) => { const s = somma(q.map((x) => 1 / x)); return q.map((x) => 1 / x / s); };
const IDX = { H: 0, D: 1, A: 2 };

// Espande una partita in 3 osservazioni (una per esito possibile).
const espandi = (p, campo = 'chiusura') => {
  const q = p[campo];
  if (!q) return [];
  const pr = normalizza(q);
  return ['H', 'D', 'A'].map((t, i) => ({
    p: pr[i], vinto: p.esito === t, tipo: t, quota: q[i], lega: p.lega, stagione: p.stagione,
  }));
};

// Test binomiale: quanto e' improbabile lo scarto osservato se il bookmaker ha ragione?
const statistiche = (gruppo) => {
  const n = gruppo.length;
  const attesa = somma(gruppo.map((e) => e.p)) / n;
  const reale = gruppo.filter((e) => e.vinto).length / n;
  const se = Math.sqrt((attesa * (1 - attesa)) / n);
  const z = se > 0 ? (reale - attesa) / se : 0;
  // margine di errore al 95%
  const ic = 1.96 * se;
  return { n, attesa, reale, scarto: reale - attesa, z, ic };
};

// ROI giocando 1 su ogni esito del gruppo, alle quote REALI (margine incluso).
const roi = (gruppo) => {
  const incasso = somma(gruppo.map((e) => (e.vinto ? e.quota : 0)));
  return (incasso - gruppo.length) / gruppo.length;
};

const righe = [];
const log = (s = '') => { righe.push(s); console.log(s); };
const risultati = {};

// ── 0. il campione ─────────────────────────────────────────────────────────
log('='.repeat(78));
log('LE QUOTE DEI BOOKMAKER DICONO LA VERITA?');
log('Analisi di calibrazione su quote di chiusura Bet365');
log('='.repeat(78));
log();
log(`Partite analizzate: ${partite.length}`);
log(`Esiti analizzati:   ${partite.length * 3}`);
log(`Stagioni:           ${[...new Set(partite.map((p) => p.stagione))].sort().join(', ')}`);
log();
log('per campionato:');
for (const nome of Object.values(LEGHE)) {
  const n = partite.filter((p) => p.lega === nome).length;
  log(`  ${nome.padEnd(16)} ${String(n).padStart(5)} partite`);
}
risultati.campione = {
  partite: partite.length,
  esiti: partite.length * 3,
  stagioni: [...new Set(partite.map((p) => p.stagione))].sort(),
  per_lega: Object.fromEntries(Object.values(LEGHE).map((n) => [n, partite.filter((p) => p.lega === n).length])),
};

// ── 1. il margine ──────────────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('1. IL MARGINE: quanto si tiene il bookmaker');
log('-'.repeat(78));
log();
const mChiusura = partite.map((p) => margine(p.chiusura));
const mMedio = somma(mChiusura) / mChiusura.length;
log(`Margine medio Bet365 (chiusura): ${(mMedio * 100).toFixed(2)}%`);
const conPin = partite.filter((p) => p.pinnacle);
const mPin = somma(conPin.map((p) => margine(p.pinnacle))) / conPin.length;
log(`Margine medio Pinnacle (chiusura): ${(mPin * 100).toFixed(2)}%   (su ${conPin.length} partite)`);
log(`Differenza: ${((mMedio - mPin) * 100).toFixed(2)} punti a favore di Pinnacle`);
log();
log('andamento per stagione (Bet365):');
const perStagione = {};
for (const s of [...new Set(partite.map((p) => p.stagione))].sort()) {
  const g = partite.filter((p) => p.stagione === s);
  const m = somma(g.map((p) => margine(p.chiusura))) / g.length;
  perStagione[s] = m;
  log(`  20${s.slice(0, 2)}-${s.slice(2)}  ${(m * 100).toFixed(2)}%   (${g.length} partite)`);
}
risultati.margine = { bet365: mMedio, pinnacle: mPin, per_stagione: perStagione };

// ── 2. dove sta il margine ─────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('2. DOVE STA IL MARGINE: e distribuito equamente sui tre esiti?');
log('-'.repeat(78));
log();
log('Per ogni esito confronto la probabilita LORDA (1/quota, margine incluso)');
log('con quella NORMALIZZATA. La differenza e il margine caricato su quell esito.');
log();
log('fascia prob.      n     margine caricato');
const tuttiEsiti = partite.flatMap((p) => {
  const q = p.chiusura;
  const lordo = q.map((x) => 1 / x);
  const netto = normalizza(q);
  return ['H', 'D', 'A'].map((t, i) => ({
    p: netto[i], vinto: p.esito === t, tipo: t, quota: q[i],
    caricoMargine: lordo[i] - netto[i], lega: p.lega, stagione: p.stagione,
  }));
});
const fasceMargine = [[0, 0.1], [0.1, 0.2], [0.2, 0.3], [0.3, 0.45], [0.45, 0.6], [0.6, 1.01]];
const caricoPerFascia = [];
for (const [a, b] of fasceMargine) {
  const g = tuttiEsiti.filter((e) => e.p >= a && e.p < b);
  if (g.length < 50) continue;
  const car = somma(g.map((e) => e.caricoMargine)) / g.length;
  const rel = car / (somma(g.map((e) => e.p)) / g.length);
  caricoPerFascia.push({ da: a, a: b, n: g.length, carico: car, relativo: rel });
  log(`${(a * 100).toFixed(0).padStart(3)}-${(b * 100).toFixed(0).padStart(3)}%  ${String(g.length).padStart(6)}     ` +
      `+${(car * 100).toFixed(2)} punti  (= +${(rel * 100).toFixed(1)}% sulla probabilita)`);
}
risultati.carico_margine = caricoPerFascia;

// ── 3. calibrazione ────────────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('3. CALIBRAZIONE: il bookmaker ci prende?');
log('-'.repeat(78));
log();
log('Tolto il margine, confronto probabilita prevista e frequenza reale.');
log('IC95 = margine di errore al 95%. Se |scarto| < IC95 lo scarto e rumore.');
log();
const bordi = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5, 0.6, 0.7, 0.8, 1.01];
const esitiCh = partite.flatMap((p) => espandi(p, 'chiusura'));
log('fascia prob.      n    prevista%  reale%   scarto   IC95    verdetto');
const calib = [];
for (let i = 0; i < bordi.length - 1; i++) {
  const g = esitiCh.filter((e) => e.p >= bordi[i] && e.p < bordi[i + 1]);
  if (g.length < 50) continue;
  const s = statistiche(g);
  const reale = Math.abs(s.scarto) > s.ic;
  calib.push({ da: bordi[i], a: bordi[i + 1], ...s, significativo: reale });
  log(
    `${(bordi[i] * 100).toFixed(0).padStart(3)}-${(bordi[i + 1] * 100).toFixed(0).padStart(3)}%  ${String(s.n).padStart(6)}  ` +
    `${(s.attesa * 100).toFixed(1).padStart(9)}  ${(s.reale * 100).toFixed(1).padStart(6)}  ` +
    `${(s.scarto * 100).toFixed(1).padStart(7)}  ${'±' + (s.ic * 100).toFixed(1)}  ` +
    `  ${reale ? 'SCARTO REALE' : 'rumore'}`
  );
}
risultati.calibrazione_globale = calib;

// ── 4. per campionato ──────────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('4. LO STESSO TEST, CAMPIONATO PER CAMPIONATO');
log('-'.repeat(78));
log();
log('Tre gruppi larghi, per avere numeri robusti:');
log('  sfavoriti = esiti sotto il 25%   favoriti = esiti sopra il 45%');
log();
const gruppi = [
  ['sfavoriti (<25%)', (e) => e.p < 0.25],
  ['medi (25-45%)', (e) => e.p >= 0.25 && e.p < 0.45],
  ['favoriti (>=45%)', (e) => e.p >= 0.45],
];
const perLega = {};
log('campionato        gruppo              n    prevista%  reale%  scarto   IC95   verdetto');
for (const nome of [...Object.values(LEGHE), 'TUTTE INSIEME']) {
  const base = nome === 'TUTTE INSIEME' ? esitiCh : esitiCh.filter((e) => e.lega === nome);
  perLega[nome] = {};
  if (nome === 'TUTTE INSIEME') log();
  for (const [et, filtro] of gruppi) {
    const g = base.filter(filtro);
    if (!g.length) continue;
    const s = statistiche(g);
    const sig = Math.abs(s.scarto) > s.ic;
    perLega[nome][et] = { ...s, significativo: sig };
    log(
      `${nome.padEnd(17)} ${et.padEnd(18)} ${String(s.n).padStart(5)}  ` +
      `${(s.attesa * 100).toFixed(1).padStart(8)}  ${(s.reale * 100).toFixed(1).padStart(6)}  ` +
      `${(s.scarto * 100).toFixed(1).padStart(6)}  ${'±' + (s.ic * 100).toFixed(1)}  ` +
      ` ${sig ? 'SCARTO REALE' : 'rumore'}`
    );
  }
}
risultati.per_lega = perLega;

// ── 4b. per tipo di esito ──────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('4b. CASA, PAREGGIO O TRASFERTA: il bookmaker sbaglia su qualcuno in particolare?');
log('-'.repeat(78));
log();
log('esito         n     prevista%  reale%  scarto   IC95   verdetto');
const perTipo = {};
for (const [t, et] of [['H', 'vittoria casa'], ['D', 'pareggio'], ['A', 'vittoria fuori']]) {
  const g = esitiCh.filter((e) => e.tipo === t);
  const s = statistiche(g);
  const sig = Math.abs(s.scarto) > s.ic;
  perTipo[et] = { ...s, significativo: sig };
  log(
    `${et.padEnd(15)} ${String(s.n).padStart(5)}  ${(s.attesa * 100).toFixed(1).padStart(8)}  ` +
    `${(s.reale * 100).toFixed(1).padStart(6)}  ${(s.scarto * 100).toFixed(1).padStart(6)}  ` +
    `${'±' + (s.ic * 100).toFixed(1)}  ${sig ? 'SCARTO REALE' : 'rumore'}`
  );
}
risultati.per_tipo_esito = perTipo;

// ── 5. apertura contro chiusura ────────────────────────────────────────────
log();
log('-'.repeat(78));
log('5. IL MERCATO IMPARA? apertura contro chiusura');
log('-'.repeat(78));
log();
const conEntrambe = partite.filter((p) => p.apertura && p.chiusura);
const errore = (lista, campo) => {
  // Brier score: media di (probabilita - esito)^2. Piu basso = piu accurato.
  const es = lista.flatMap((p) => espandi(p, campo));
  return somma(es.map((e) => (e.p - (e.vinto ? 1 : 0)) ** 2)) / es.length;
};
const bAp = errore(conEntrambe, 'apertura');
const bCh = errore(conEntrambe, 'chiusura');
log(`Su ${conEntrambe.length} partite con entrambe le quote (Brier score, piu basso = meglio):`);
log(`  quota di APERTURA:  ${bAp.toFixed(5)}`);
log(`  quota di CHIUSURA:  ${bCh.toFixed(5)}`);
log(`  miglioramento:      ${((1 - bCh / bAp) * 100).toFixed(2)}%`);
log();
log('La quota di chiusura e piu accurata: nelle ore prima del calcio d inizio');
log('il mercato assorbe informazione (formazioni, infortuni, denaro scommesso).');
risultati.apertura_vs_chiusura = { n: conEntrambe.length, brier_apertura: bAp, brier_chiusura: bCh };

// ── 6. strategie ───────────────────────────────────────────────────────────
log();
log('-'.repeat(78));
log('6. QUANTO PERDE CHI GIOCA A SISTEMA');
log('-'.repeat(78));
log();
log('1 euro su ogni partita, quote di chiusura Bet365, margine incluso.');
log();
const strategie = [
  ['sempre il favorito', esitiCh.filter((e) => e.p >= 0.45)],
  ['sempre la casa', esitiCh.filter((e) => e.tipo === 'H')],
  ['sempre il pareggio', esitiCh.filter((e) => e.tipo === 'D')],
  ['sempre la trasferta', esitiCh.filter((e) => e.tipo === 'A')],
  ['sempre lo sfavorito (<25%)', esitiCh.filter((e) => e.p < 0.25)],
  ['sempre il colpaccio (<10%)', esitiCh.filter((e) => e.p < 0.10)],
];
log('strategia                     giocate     ROI      su 1.000 euro giocati');
const stratOut = [];
for (const [et, g] of strategie) {
  if (g.length < 50) continue;
  const r = roi(g);
  stratOut.push({ strategia: et, n: g.length, roi: r });
  log(`${et.padEnd(28)}  ${String(g.length).padStart(6)}  ${(r * 100).toFixed(2).padStart(7)}%  ` +
      `${(r * 1000).toFixed(0).padStart(10)} euro`);
}
risultati.strategie = stratOut;

// ── 7. quante partite servono ──────────────────────────────────────────────
log();
log('-'.repeat(78));
log('7. LA DOMANDA VERA: quante partite servono per dimostrare un vantaggio?');
log('-'.repeat(78));
log();
log('Se qualcuno dice di avere un vantaggio del X%, quante giocate servono');
log('per distinguerlo dalla fortuna con ragionevole certezza?');
log('(test a due code, 95% di confidenza, 80% di potenza)');
log();
const quotaMedia = somma(esitiCh.map((e) => e.quota)) / esitiCh.length;
const ordinate = esitiCh.map((e) => e.quota).sort((a, b) => a - b);
const quotaMediana = ordinate[Math.floor(ordinate.length / 2)];
log(`Quota media nel campione:   ${quotaMedia.toFixed(2)}`);
log(`Quota mediana nel campione: ${quotaMediana.toFixed(2)}`);
log('Uso la MEDIANA: la media e gonfiata dai colpacci a quota altissima,');
log('e piu varianza significa piu partite necessarie, quindi la mediana');
log('e la scelta prudente (da numeri piu piccoli, non piu grandi).');
log();
log('vantaggio dichiarato   partite necessarie');
const fabbisogno = [];
for (const edge of [0.01, 0.02, 0.03, 0.05, 0.10]) {
  // Giocata da 1 su quota q: profitto (q-1) con probabilita p, -1 altrimenti.
  // Con p = 1/q il valore atteso e zero e la varianza e p(q-1)^2 + (1-p).
  const p = 1 / quotaMediana;
  const varianza = p * (quotaMediana - 1) ** 2 + (1 - p);
  const sigma = Math.sqrt(varianza);
  const n = Math.ceil(((1.96 + 0.84) * sigma / edge) ** 2);
  fabbisogno.push({ vantaggio: edge, partite: n, stagioni_serie_a: n / 380 });
  log(`   ${(edge * 100).toFixed(0).padStart(3)}%                ${n.toLocaleString('it-IT').padStart(12)}` +
      `   (${(n / 380).toFixed(0)} stagioni di Serie A)`);
}
risultati.fabbisogno_campione = { quota_media: quotaMedia, quota_mediana: quotaMediana, tabella: fabbisogno };
log();
log('Per confronto: una stagione di Serie A sono 380 partite.');

log();
log('='.repeat(78));
log('FINE');
log('='.repeat(78));

fs.writeFileSync(path.join(OUT, 'output.txt'), righe.join('\n'), 'utf8');
fs.writeFileSync(path.join(OUT, 'risultati.json'), JSON.stringify(risultati, null, 2), 'utf8');
console.log(`\n-> results/output.txt e results/risultati.json scritti`);
