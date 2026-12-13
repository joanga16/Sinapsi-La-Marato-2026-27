# Decisions de disseny i abast

## Decisions importants

* **Motor constructiu, no un solver.** La cerca constructiva dona solucions vàlides en uns 60 ms, funciona dins d'un sol HTML sense internet i es pot explicar pas a pas. La validesa no depèn del motor: la comproven dos validadors. Un solver (CP-SAT) tindria sentit per demostrar l'òptim o per a molts assajos alhora, i es proposa com a pas següent en un servei a part.
* **Web d'un sol fitxer, no una app.** Una app nativa o d'escriptori afegeix risc d'empaquetat i de demo, i no millora cap criteri del jurat. L'HTML autònom funciona sense internet i en qualsevol ordinador, i el portal s'adapta al mòbil.
* **Escenaris oficials independents.** Tal com demana el repte, E01–E06 es reprodueixen des de la base. La incidència en directe s'aplica sobre l'agenda validada. Són dos usos diferents del simulador i la interfície els separa.
* **Reprogramació local abans que global.** Una incidència mou només les cites afectades, sense tocar altres participants (3 nivells). Replanificar-ho tot des de zero mouria 63 cites a l'avaria de RM d'E01; la reprogramació local en mou 2. Si no n'hi ha prou, s'ofereix la replanificació global, que indica quantes cites i persones mou, i la decisió és de coordinació.
* **Validació humana sempre.** Sinapsi proposa i explica; una persona de coordinació valida amb nom i motiu. Les propostes obsoletes es bloquegen i una validació no es pot aplicar dues vegades.
* **Sense model de llenguatge dins l'eina.** Les decisions de planificació han de ser deterministes i auditables. Les preguntes freqüents del portal són respostes fixes i els dubtes clínics es deriven a l'equip.

## Fitxers

| Fitxer | Responsabilitat |
|---|---|
| `protocol.js` | Regles de NEURO-RUTA 02 que no venen als CSV (informes, precedències, D0, descansos i plantilles), separades del motor. |
| `motor.js` | Context d'escenari genèric (`scenarioOptions()`), franges lliures, límit diari entre visites (`prevLoad`), ordre explícit i reintents. |
| `validate.js` | Comprovació R01–R12 amb les regles de `protocol.js`, missatges per regla i exportació CSV. |
| `repair.js` | Incidència configurable, cites afectades amb marge, reprogramació en 3 nivells, impacte, diagnòstic «demostrat» o «no trobat» i replanificació global com a últim recurs. |
| `app.js` | Interfície: panell d'atenció, incidències, alternatives, abans i després, versions, rols, calendaris, estudis, historial, visita i portal. |
| `estudis/` | Altres estudis com a configuració (E11). |
| `tests.js`, `repair-tests.js`, `ui-flow*.js`, `test.sh` | Motor, robustesa d'ordre, diagnòstic, reprogramació, fronteres i fluxos complets d'interfície. |
| `verificacio/*.py` | Validador independent, proves negatives i de frontera, i conflictes entre estudis. |
| `tools/*.js` | Exportació d'agendes i resum, captures i experiment sobre l'ordre. |

## Què funciona, què és simulat i què no s'ha verificat

* **Funciona:** planificació de la base i E01–E06 amb dues estratègies, validació doble, incidència configurable sobre l'agenda validada, alternatives amb impacte, franja extraordinària autoritzada, validació humana amb versions, rols amb permisos (E07), calendaris publicats amb recordatori i escalat (E08), alerta de capacitat (E09), circuit de sol·licitud del portal (E10), segon estudi amb recursos compartits (E11), pàgina Visita amb continuïtat d'AE (E12), historial, CSV i restabliment.
* **Simulat:** autenticació (el rol es tria amb un selector), avisos i recordatoris (no s'envia res), persistència (només al navegador) i el «dia d'avui» (és l'hora de l'avís de la incidència).
* **No verificat:** l'òptim global (només acotat), Safari i Firefox, lectors de pantalla reals, el `.xlsm` i un segon protocol real.
* **No implementat:** vista mensual, arrossegar cites, captura clínica completa (E12 és una plantilla), validar l'agenda del segon estudi i integració amb sistemes de l'hospital.
* **Cal assajar abans de l'escenari:** el pitch cronometrat (3:00), els clics de `PITCH-I-DEFENSA.md`, les respostes «si el jurat canvia les condicions», el `#reset` a l'ordinador de la presentació i el pla B amb captures.
