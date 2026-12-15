# Le quote dei bookmaker dicono la verità?

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25245599.svg)](https://doi.org/10.5281/zenodo.25245599)

Analisi di calibrazione su **12.708 partite** dei cinque maggiori campionati europei, stagioni 2019-20 → 2026-27.

Studio pubblicato da [BonusHunters.it](https://www.bonushunters.it). Codice, dati e metodo sono qui perché il risultato sia verificabile da chiunque, non perché ci si debba fidare di noi.

## La domanda

Quando un bookmaker offre una quota di 4.00 su un esito, sta dicendo che quell'esito ha una probabilità del 25%. È vero? Gli esiti quotati 4.00 si verificano davvero un quarto delle volte?

È una domanda a cui si può rispondere con i dati, e la risposta decide se ha senso l'idea che un modello — statistico o "AI" — possa trovare valore dove il mercato sbaglia.

## Il risultato in tre righe

1. **Le quote sono accurate.** Su 13 fasce di probabilità, 12 mostrano scarti dentro il margine di errore statistico. Il mercato ci prende entro circa un punto percentuale.
2. **Il margine del bookmaker è l'unica cosa grande e stabile**: 5,59% per Bet365, 2,73% per Pinnacle. Il prezzo cambia molto più della previsione.
3. **Nessuna strategia meccanica va in attivo**, e per dimostrare un vantaggio del 2% servirebbero **45.080 partite**, cioè 119 stagioni di Serie A.

## Metodo

Tre passaggi, tutti in `analizza-quote.mjs`:

1. **Da quota a probabilità.** Una quota decimale `q` implica una probabilità di `1/q`. Le tre probabilità di una partita (1, X, 2) sommano a più del 100%: l'eccesso è il margine del bookmaker.
2. **Rimozione del margine.** Divido ciascuna probabilità per la somma delle tre, così sommano esattamente a 1. È la normalizzazione più semplice e trasparente. Esistono metodi più raffinati (Shin, power) ma richiedono assunzioni aggiuntive: qui ogni passaggio è ispezionabile.
3. **Confronto con la realtà.** Raggruppo gli esiti per fascia di probabilità prevista e confronto la media prevista con la frequenza osservata, calcolando l'intervallo di confidenza al 95% con l'errore standard binomiale. Se lo scarto è dentro l'intervallo, è rumore.

Uso le **quote di chiusura** (`B365CH/D/A`), non quelle di apertura: sono il prezzo finale, quello che ha già assorbito formazioni, infortuni e il denaro scommesso.

## I dati

Fonte: [football-data.co.uk](https://www.football-data.co.uk), CSV pubblici e gratuiti.

| Campionato | Partite |
|---|---|
| Serie A | 2.710 |
| Premier League | 2.710 |
| Liga | 2.729 |
| Bundesliga | 2.178 |
| Ligue 1 | 2.381 |
| **Totale** | **12.708** |

8 stagioni, dalla 2019-20 (prima stagione con le quote di chiusura pubblicate) alla 2026-27 in corso. Ogni partita produce 3 osservazioni, una per esito: **38.124 osservazioni**.

## Risultati

### Il margine

| | Margine medio sulle quote di chiusura |
|---|---|
| Bet365 | 5,59% |
| Pinnacle | 2,73% |

Il margine è **proporzionalmente costante**: sta fra il 5,5% e il 5,7% su tutte le fasce di probabilità. Non viene caricato più sugli sfavoriti, come si sente dire spesso. In punti assoluti è più grande sui favoriti semplicemente perché la probabilità è più grande.

### La calibrazione

| Fascia | Osservazioni | Prevista | Reale | Scarto | IC 95% |
|---|---|---|---|---|---|
| 5-10% | 1.026 | 8,1% | 7,1% | −1,0 | ±1,7 |
| 10-15% | 2.261 | 12,8% | 11,4% | −1,4 | ±1,4 |
| 15-20% | 3.694 | 17,8% | 16,8% | −1,0 | ±1,2 |
| 20-25% | 5.436 | 22,8% | 22,1% | −0,7 | ±1,1 |
| 25-30% | 8.850 | 27,4% | 27,8% | +0,4 | ±0,9 |
| 30-35% | 3.747 | 32,1% | 30,9% | −1,3 | ±1,5 |
| 35-40% | 2.437 | 37,5% | 37,5% | −0,1 | ±1,9 |
| 40-50% | 4.171 | 44,9% | 45,4% | +0,4 | ±1,5 |
| 50-60% | 2.910 | 54,9% | 56,0% | +1,1 | ±1,8 |
| **60-70%** | 2.031 | 64,7% | 67,7% | **+3,0** | ±2,1 |
| 70-80% | 1.073 | 74,5% | 75,9% | +1,4 | ±2,6 |
| 80%+ | 359 | 83,6% | 84,1% | +0,5 | ±3,8 |

Una sola fascia su dodici esce dall'intervallo di confidenza. Con dodici test, trovarne uno fuori al 95% è quello che ci si aspetta per puro caso.

### Il bias favorito-sfavorito, campionato per campionato

Raggruppando in sfavoriti (sotto il 25%) e favoriti (sopra il 45%):

| Campionato | Sfavoriti | Favoriti |
|---|---|---|
| Serie A | **−1,9** (±1,5) | +2,2 (±2,3) |
| Liga | **−2,1** (±1,5) | **+2,6** (±2,3) |
| Premier League | −0,1 (±1,4) | +0,3 (±2,2) |
| Bundesliga | −0,1 (±1,6) | −0,7 (±2,5) |
| Ligue 1 | −0,2 (±1,6) | +0,1 (±2,4) |
| **Tutte insieme** | **−0,9** (±0,7) | +1,0 (±1,0) |

In grassetto gli scarti fuori dall'intervallo di confidenza. Il bias esiste, ma è **piccolo e non uniforme**: netto in Serie A e Liga, assente in Premier League, Bundesliga e Ligue 1. Su 15 test ne risultano 3 significativi, più di quanto atteso per caso (0,75) ma non abbastanza per parlare di una regola del calcio europeo.

### Casa, pareggio, trasferta

Nessuno dei tre esiti è sistematicamente mal prezzato: vittoria casa −0,6 (±0,9), pareggio +0,5 (±0,8), vittoria fuori +0,1 (±0,8). Tutto rumore.

### Il mercato impara

Confrontando apertura e chiusura con il Brier score (più basso = più accurato): apertura 0,19289, chiusura 0,19234. La quota di chiusura è più accurata dello 0,29%. Poco, ma nella direzione attesa.

### Strategie meccaniche

1 euro su ogni partita, quote di chiusura, margine incluso:

| Strategia | Giocate | ROI |
|---|---|---|
| sempre il favorito | 8.451 | −4,03% |
| sempre il pareggio | 12.708 | −4,12% |
| sempre la trasferta | 12.708 | −7,32% |
| sempre la casa | 12.708 | −8,37% |
| sempre lo sfavorito (<25%) | 12.546 | −10,75% |
| sempre il colpaccio (<10%) | 1.155 | −11,30% |

Il margine è proporzionalmente costante, ma sugli sfavoriti si somma al piccolo bias di calibrazione — e su una probabilità piccola un punto percentuale pesa molto in proporzione. Da qui la differenza fra −4% e −11%.

### Quante partite servono per dimostrare un vantaggio

Test a due code, 95% di confidenza, 80% di potenza, quota mediana del campione 3.30:

| Vantaggio dichiarato | Partite necessarie | In stagioni di Serie A |
|---|---|---|
| 1% | 180.320 | 475 |
| 2% | 45.080 | 119 |
| 3% | 20.036 | 53 |
| 5% | 7.213 | 19 |
| 10% | 1.804 | 5 |

Uso la mediana e non la media (3.70) perché la media è gonfiata dai colpacci a quota altissima: più varianza significa più partite necessarie, quindi la mediana dà numeri **più piccoli**, ed è la scelta prudente.

## Limiti dichiarati

- **Un solo bookmaker per la calibrazione.** L'analisi principale usa Bet365. Pinnacle è usato solo per il confronto sul margine, perché non è disponibile su tutte le stagioni del campione.
- **Solo il mercato 1X2.** Non abbiamo testato over/under, handicap o marcatori. Il risultato non si estende automaticamente a mercati meno liquidi, dove il margine è tipicamente più alto e la calibrazione potenzialmente peggiore.
- **Solo cinque campionati di vertice.** Sono i più liquidi del mondo. In campionati minori, dove si muove meno denaro, le quote possono essere meno accurate. Questo studio non dice niente su di essi.
- **La normalizzazione proporzionale è un'assunzione.** Assume che il margine sia distribuito in proporzione alla probabilità. I dati della sezione sul margine sono coerenti con questa ipotesi, ma non la dimostrano.
- **La stagione 2026-27 è in corso** e contribuisce solo 250 partite.
- **Questo non è un metodo per vincere.** Misura quanto sono accurate le quote. La conclusione è che dall'esterno non si vede un vantaggio sfruttabile.

## Riprodurre i risultati

Servono solo Node.js 18+ e una connessione. Nessuna dipendenza.

```
node scarica-dati.mjs     # scarica i CSV in data/
node analizza-quote.mjs   # produce results/output.txt e results/risultati.json
```

L'output completo dell'ultima esecuzione è già in `results/`.

I CSV grezzi **non sono inclusi nel repository**: appartengono a football-data.co.uk e non ha senso ridistribuirli. `scarica-dati.mjs` li recupera dalla fonte in pochi secondi, così quello che analizzi è il dato originale e non una nostra copia.

## Licenza

MIT per il codice di questo repository. I dati grezzi appartengono a football-data.co.uk e sono soggetti ai loro termini.

---

## English summary

**Do bookmakers' odds tell the truth?** A calibration study of 12,708 matches from the five biggest European leagues, seasons 2019-20 to 2026-27, using Bet365 closing odds.

Method: convert decimal odds to implied probabilities, normalise to remove the bookmaker margin, then compare predicted probability against observed frequency, with 95% binomial confidence intervals.

Findings:

- **The market is well calibrated.** In 12 of 13 probability bands the deviation falls within the confidence interval. Accuracy is within roughly one percentage point.
- **The margin is the only large, stable quantity**: 5.59% for Bet365 against 2.73% for Pinnacle. It is proportionally flat across probability bands, not loaded onto longshots.
- **A favourite-longshot bias exists but is small and inconsistent**: clear in Serie A (−1.9pt) and La Liga (−2.1pt), absent in the Premier League, Bundesliga and Ligue 1.
- **No mechanical strategy is profitable**, ranging from −4.03% (always the favourite) to −11.30% (always the longshot).
- **Proving a 2% edge would require 45,080 matches**, i.e. 119 Serie A seasons.

Full code and data in this repository. Run `node scarica-dati.mjs` then `node analizza-quote.mjs`.
