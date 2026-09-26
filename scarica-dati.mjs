// Scarica i dati grezzi da football-data.co.uk.
// Zero dipendenze. I file finiscono in data/ e sono quelli usati da analizza-quote.mjs.
//
// NOTA: football-data.co.uk risponde 302 verso il dominio SENZA www, quindi
// serve seguire il redirect (o chiamare direttamente football-data.co.uk).
import fs from 'fs';
import path from 'path';

const LEGHE = {
  I1: 'Serie A',
  E0: 'Premier League',
  SP1: 'Liga',
  D1: 'Bundesliga',
  F1: 'Ligue 1',
};

// Dalla stagione 2019-20 football-data pubblica le quote di CHIUSURA (colonne
// B365C*), che sono quelle che servono: sono il prezzo finale, dopo che il
// mercato ha assorbito formazioni, infortuni e denaro scommesso.
const STAGIONI = ['1920', '2021', '2122', '2223', '2324', '2425', '2526', '2627'];

const DIR = path.join(import.meta.dirname, 'data');
fs.mkdirSync(DIR, { recursive: true });

let ok = 0, ko = 0;
for (const [codice, nome] of Object.entries(LEGHE)) {
  for (const s of STAGIONI) {
    const url = `https://football-data.co.uk/mmz4281/${s}/${codice}.csv`;
    const dest = path.join(DIR, `${codice}-${s}.csv`);
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const txt = await res.text();
      if (txt.length < 500) throw new Error('file troppo corto');
      fs.writeFileSync(dest, txt);
      ok++;
      console.log(`ok   ${nome.padEnd(16)} ${s}  ${(txt.length / 1024).toFixed(0)}KB`);
    } catch (e) {
      ko++;
      console.log(`ERR  ${nome.padEnd(16)} ${s}  ${e.message}`);
    }
  }
}
console.log(`\n${ok} file scaricati, ${ko} errori -> ${DIR}`);
