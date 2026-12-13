# Informe de proves · Sinapsi

Entorn: Ubuntu (contenidor), Node 22.23, Python 3.13 i Google Chrome amb Playwright per a les proves de navegador. Totes les proves es reprodueixen amb `sh test.sh` (≈10 s, codi de sortida 0). La sortida completa és a `docs/sortida-test.txt`.

## 1. Fitxers llegits

| Fitxer | Estat |
|---|---|
| Kit de ChatGPT (versió inicial, punt de partida) | Llegit i auditat. Ja no s'inclou als lliurables |
| 12 CSV de dades + `LLEGEIX-ME.txt` | Contingut idèntic als oficials pujats a la carpeta del repte (comparat línia a línia; només canvien els salts de línia CRLF → LF) |
| Protocol NEURO-RUTA 02 v2.1 (PDF de 8 pàgines) i enunciat (PDF) | Llegits |
| Dues presentacions `.pptx` i dues imatges `.png` | Rebudes. No s'han fet servir per a la lògica |
| `NEURO_RUTA_02_calendaris_i_dades_2027.xlsm` | No s'ha obert. Els CSV són la font que fan servir el motor i el validador |

Qualitat del calendari (comprovada en Python): 0 intervals que se solapin, 0 franges FREE consecutives, 0 franges FREE fora de l'horari habitual i 0 franges FREE en dies de tancament.

## 2. Reproducció de les xifres de ChatGPT

| Indicador | Comunicat | Observat versió inicial | Observat Sinapsi | Estat |
|---|---|---|---|---|
| Activitats (Base) | 478 | 478 | 478 | OK |
| Desglossament | — | — | 47 × 10 + 2 × 4 PET tau (P001, P003, P005, P008) | OK, sense omissions |
| Avançar dates: dies / min / canvis d'edifici | 161 / 4.815 / 54 | igual | igual | OK |
| Concentrar: dies / min / canvis d'edifici | 148 / 3.105 / 49 | igual | igual | OK |
| Diferència | 13 dies, 1.710 min (28 h 30 min), −35,5 % | igual | igual | OK |
| Mateix conjunt d'activitats en totes dues | No es comprovava | — | Sí (prova automàtica) | OK |
| Agendes de la versió inicial i de Sinapsi (14 combinacions) | — | — | **Idèntiques cita a cita** | OK |

**Matís de presentació:** «Avançar dates» acaba de mitjana 2,2 dies abans (12/8 davant del 14/8). La versió inicial no ho mostrava, i semblava una estratègia pitjor en tot. Ara ho mostra la comparació.

## 3. Escenaris oficials (les dues estratègies)

| Cas | Esperat | Observat (compact / fast) | Validador JS | Validador Python | Estat |
|---|---|---|---|---|---|
| Base | 10 itineraris | 478 / 478 activitats | 0 errors | VÀLIDA | OK |
| E01 avaria RM | 10, AP002 anul·lada, AP001 feta | 478 / 478 · RM de P001 de 08:00 a 08:50 | 0 | VÀLIDA | OK |
| E02 cancel·lació del consentiment | 10, AP001 anul·lada | 478 / 478 · A01 abans de qualsevol prova | 0 | VÀLIDA | OK |
| E03 PET fora de servei | 10 | 478 / 478 | 0 | VÀLIDA | OK |
| E04 retard de l'informe de RM | 10, A08 de P001 ≥ informe + 3 dies | 478 / 478 | 0 | VÀLIDA | OK |
| E05 disponibilitat de P003 | P003 inviable | 429 / 429 · P003 pendent a B | 0 | VÀLIDA (1 incomplet declarat) | OK · **inviable demostrat** |
| E06 saturació del PET | 10 inviables | 2 / 2 (AP001 i AP002 conservades) | 0 | VÀLIDA (10 incomplets declarats) | OK · **inviable demostrat** ×10 |

## 4. Proves negatives i de frontera (validador independent en Python)

| # | Cas | Esperat | Observat | Estat |
|---|---|---|---|---|
| 1 | Eliminar el PET amiloide obligatori de P002 | rebutjar SoA | rebutjada (SoA) | OK |
| 2 | A08 de selecció el mateix dia del PET (informe no disponible) | rebutjar R04 | rebutjada (R04, R07) | OK |
| 3 | A02 abans d'A03 a W4 | rebutjar R03 | rebutjada (R03, R08) | OK |
| 4 | Administració basal fora de D0 | rebutjar R02 | rebutjada (R02, R07, R08) | OK |
| 5 | Dues persones al mateix neuròleg i consulta alhora | rebutjar R07 | rebutjada (R01, R03, R07, R09) | OK |
| 6 | Perdre la reserva confirmada AP001 | rebutjar R10 | rebutjada (R01, R10, SoA) | OK |
| 7 | Consentiment després d'altres proves | rebutjar R01 | rebutjada (R01, R03) | OK |
| 8 | PET tau a una persona que no l'ha acceptat | rebutjar SoA | rebutjada (R07, R08, SoA) | OK |
| 9 | Tancament de W4 fora de finestra | rebutjar R02 | rebutjada (R02) | OK |
| 10 | Activitat consecutiva sense temps de trasllat | rebutjar R08 | rebutjada (R08) | OK |
| 11 | Cita en un dia de tancament (24/6) | rebutjar R07 | rebutjada (R02, R07, R09) | OK |
| 12 | Cita en dissabte | rebutjar R09 | rebutjada (R07, R09) | OK |
| 13 | Límit diari reduït a 120 min (dades alterades) | rebutjar R08 | rebutjada (R08) | OK |
| 14 | **Frontera:** el marge acaba exactament a l'inici de l'avaria (08:50 + 10 = 09:00) | vàlida | vàlida | OK |
| 15 | **Frontera:** el marge se solapa 5 min amb l'avaria (08:55 + 10 > 09:00) | rebutjar R07 | rebutjada (R07, R08) | OK |
| 16 | E01: cita nova abans de l'avís (1/2 a les 12:00) | rebutjar R10 | rebutjada (R10) | OK |

A més, `tests.js` aplica 7 alteracions al validador JS (treure, moure, duplicar, canviar recursos, D0, límit diari i tancament) i totes són rebutjades.

## 5. Reprogramació local (`repair-tests.js`)

| Cas | Esperat | Observat | Estat |
|---|---|---|---|
| RM01 bloquejada dt. 2/2 de 09:00 a 13:00 sobre l'agenda validada | Mínim de cites mogudes | 2 cites afectades (P001 i P003). L'opció A en mou **2** (la versió inicial en movia **63**) | OK |
| AP001 abans de l'avís | Es conserva com a realitzada | Conservada | OK |
| Frontera: bloqueig des de les 09:00 sobre RM a 08:00–08:50 | No afectada | No afectada | OK |
| Frontera: bloqueig des de les 08:55 | Afectada | Afectada | OK |
| Bloqueig de la sala (SALA_RM) en lloc de l'equip | Afectada | Afectada | OK |
| P005 absent el seu dia D0 | Cal canviar D0, sense afectar ningú més | Alternativa vàlida amb un D0 nou, que només mou P005 | OK |
| Neuròleg NEU01 absent un dia | Alternatives vàlides | Sí, 0 errors | OK |
| PET bloquejat del 15 al 28/2 | Sense alternativa local i amb diagnòstic | 0 opcions; diagnòstic mixt (demostrat i no trobat) | OK |
| Replanificació global d'aquest cas | Vàlida o pendents declarats | 0 errors, pendents declarats | OK |
| Sol·licitud de canvi de P002 | Alternatives que no reutilitzen l'hora original | Sí | OK |
| Cap alternativa mou una cita començada abans de l'avís (3 incidències) | 0 cites començades mogudes | 0 | OK |
| E03 sobre l'agenda validada (PET01 tot el dimecres 3/2) | Sense alternativa local i amb una global vàlida | 0 locals; la global és vàlida i mou 35 cites | OK |
| Agenda reparada validada en Python (`--bloqueig --avis --cancel --previa`) | VÀLIDA | VÀLIDA | OK |
| PET01 bloquejat dc. 3/2 + franja extraordinària autoritzada PET01+PET_SALA dj. 4/2 08:00–10:10 | Alternativa local | Opció local que mou **5** cites (la global en movia 35) | OK |
| Agenda amb franja extraordinària validada en Python (`--franja PET01,2027-02-04,08:00,10:10`) | VÀLIDA | VÀLIDA | OK |

## 6. Fluxos d'interfície (DOM simulat i Chrome real)

| Flux | Resultat |
|---|---|
| Validar la base amb responsable i motiu, i evitar aplicar-la dues vegades | OK |
| El portal mostra només cites confirmades i la pròxima cita primer | OK |
| Incidència configurable → 3 alternatives → triar → revisió amb abans i després → validar | OK. Historial amb 2 canvis i avisos simulats a P001 i P003 |
| Mentre la proposta està en revisió, el portal continua mostrant la cita vigent | OK |
| Sol·licitud del portal → pendent → alternatives → acceptada | OK |
| Sol·licitud rebutjada → la cita es manté i l'estat és visible | OK |
| E06: la validació queda bloquejada. En descartar, l'agenda i les sol·licituds queden intactes | OK |
| Proposta obsoleta (canvia la versió validada) → s'obliga a recalcular | OK |
| Comparació d'estratègies amb comprovació de cobertura | OK |
| Restablir la demo | OK |
| Sense alternativa local → formulari «Habilitar una franja extraordinària autoritzada» → recalcula i apareixen opcions locals | OK (Chrome real, 0 errors) |
| Pàgina **Visita** (via 03/E12): agenda de la visita, continuïtat (AE oberts i tancats, medicació, NPS), plantilla per servei i esborrany que queda a l'historial | OK |
| Portal: preguntes freqüents logístiques; els dubtes clínics es deriven a l'equip | OK |
| `Sinapsi.html` (autònom) i `index.html` (codi font) amb el mateix guió a Chrome | Mateix estat final (agenda versió 2, 2 entrades a l'historial, 2 canvis, 2 avisos). **0 errors de consola** |
| Robustesa: 200 ordres aleatoris de participants | 200/200 complets i vàlids (la versió inicial en tenia 81 de vàlids i 9 d'invàlids) |

## 6 bis. Rols, calendaris i segon estudi (segona ronda)

| Prova | Esperat | Observat | Estat |
|---|---|---|---|
| E07 · El responsable de Neuropsicologia no veu ni pot triar recursos d'altres seccions | Bloquejat | RM01 no apareix; si es força, «Sense permís» i l'intent queda a l'historial | OK |
| E07 · Retira NPS01 dc. 17/2 de 09:00 a 14:00 (avís 10/2) | Cita afectada detectada | 1 cita (P004, neuropsicologia 11:05). Alternativa: mateixa hora amb NPS02 | OK |
| E07 · La proposta del responsable no canvia l'agenda | Pendent de coordinació | `approve()` i `review()` bloquejats per al responsable; coordinació la valida (agenda versió 2) | OK |
| Professional de Neurologia | Només activitats del seu servei, sense incidències | Totes les cites visibles són de Neurologia; Incidències no accessible | OK |
| E08 · NPS publicat només fins al 28/2 | Alerta, recordatori, escalat | Alerta amb 28 cites provisionals; recordatori → escalat; Imatge no pot publicar NPS; el responsable de Neuropsicologia sí | OK |
| E11 · MEMO-PREV 01 amb el mateix motor | Complet i vàlid | 68 activitats, 4/4 itineraris, 0 errors, 0 conflictes amb NEURO-RUTA 02 | OK |
| E11 · Validador Python independent sobre les dues agendes | Sense conflictes | 546 cites, 0 errors | OK |
| E11 · Prova negativa: planificat sense calendari compartit | Conflictes detectats | 60 errors detectats | OK |
| Chrome real (`Sinapsi.html` i `index.html`): rols, E07, E08 i E11 | 0 errors de consola | 0 errors | OK |

## 7. Errors trobats i corregits

| # | Error | Gravetat | Correcció |
|---|---|---|---|
| 1 | Aplicar una incidència replanificava des de zero: E01 movia 63 cites de 9 participants i E03, 35 | Crítica | Reprogramació local en 3 nivells (`repair.js`) |
| 2 | El límit diari es reiniciava en canviar de visita: amb altres ordres sortien plans invàlids | Alta | `solveVisit(..., prevLoad)` |
| 3 | El resultat depenia de l'ordre del CSV: 111/200 ordres fallaven | Alta | Ordre explícit i reintents |
| 4 | Casos codificats per escenari al motor i al validador (E02, E04, E05) | Mitjana | `scenarioOptions()` genèric a partir d'`incidencies.csv` |
| 5 | Textos d'impacte escrits a mà (E05, E06, «AP001 completada» només a E01) | Mitjana | Explicacions generades a partir del pla i del diagnòstic |
| 6 | Sol·licituds esborrades sense avisar i sense estat de rebuig | Mitjana | Estats pendent, acceptada, rebutjada i «resolta per un altre canvi» |
| 7 | Sense control de versió en validar | Mitjana | Versions vN, bloqueig de propostes obsoletes i doble aplicació impossible |
| 8 | (detectat durant les proves) El diagnòstic considerava inexistent el dia 0 perquè `find` retornava 0 | Mitjana | `some` en lloc de `find` |
| 9 | (detectat durant les proves) El validador Python acceptava com a «realitzada» una cita nova anterior a l'avís | Mitjana | Només poden constar com a realitzades les cites que ja eren a l'agenda prèvia |
| 10 | (detectat durant les proves) La reprogramació podia moure una cita que ja estava en curs, i no la reservava | Alta | Les cites començades abans de l'avís queden fixes i ocupen els recursos |
| 11 | (detectat durant les proves) En reorganitzar una visita s'alliberaven AP001 i AP002 encara que no estiguessin afectades | Alta | Les reserves inicials no cancel·lades sempre es mantenen fixes |

| 12 | (detectat a la revisió final) Les opcions d'incidència ignoraven les franges extraordinàries | Mitjana | `incidentOptions()` inclou `extra` i el validador Python accepta `--franja` |

## 8. Pendent o no verificat

* El llibre `.xlsm` no s'ha obert. Hem confiat en els CSV, que tenen el mateix contingut que els del kit.
* No s'ha provat amb lectors de pantalla reals. Només s'ha revisat que hi hagi etiquetes ARIA, focus visible i que l'estat no es comuniqui només amb el color.
* La pàgina Visita és una plantilla de captura (E12) sense persistència clínica ni integració amb cap HCE: l'esborrany només queda a l'historial local.
* Els rols són de demostració: no hi ha autenticació, i el canvi de rol és un selector.
* No s'ha provat a Safari ni a Firefox (només a Chrome).
* La qualitat respecte de l'òptim només està acotada (148 davant de la cota inferior de 137). No s'ha executat cap solver exacte.
