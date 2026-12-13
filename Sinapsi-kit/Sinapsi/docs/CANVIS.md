# Canvis respecte de la versió inicial (ChatGPT) i justificació

La versió inicial va ser el punt de partida: un prototip generat amb ChatGPT amb el nom antic del projecte (Nexe). No s'inclou als lliurables ni al repositori perquè tenia els errors greus que es detallen a continuació. Les xifres de comparació (per exemple, 63 cites mogudes davant de 2) es van mesurar sobre aquella versió.

## Diagnòstic de la versió inicial (de més a menys greu)

1. **Crític.** Una incidència es resolia replanificant des de zero: E01 movia 63 cites de 9 participants i E03, 35. Això incompleix R10/P01 («mantenir altres confirmades»). A més, no hi havia cap incidència configurable.
2. **Alt.** El límit diari es reiniciava en començar cada visita. Si S i B coincidien el mateix dia, es generaven plans invàlids (el validador els aturava).
3. **Alt.** Els 10 itineraris complets depenien de l'ordre del CSV: amb 111 de 200 ordres aleatoris algun participant quedava sense agenda.
4. **Mitjà.** Hi havia casos codificats per escenari al motor i al validador (E02, E04, E05) i textos d'impacte escrits a mà (E05, E06, «AP001 completada» només a E01). A més, el validador compartia funcions amb el motor.
5. **Mitjà.** Les sol·licituds de canvi no es podien rebutjar, no tenien estat i s'esborraven sense avisar. Tampoc no hi havia control de versió en validar.
6. **Baix.** La comparació no mostrava què optimitza «Avançar dates» (la data de final) ni comprovava que totes dues estratègies cobrissin les mateixes activitats.

**Què era correcte i s'ha conservat:** les xifres (reproduïdes exactament), la interpretació de les dades, el motor constructiu (que genera les mateixes 14 agendes cita a cita), el disseny visual, el portal i l'exportació.

## Fitxers

| Fitxer | Canvi | Per què |
|---|---|---|
| `protocol.js` | **Nou** | Separa les regles de NEURO-RUTA 02 (informes, precedències, D0, descansos i plantilles) del motor. Primer pas cap a l'adaptabilitat (G). |
| `motor.js` | Reescrit de manera llegible, amb el mateix algorisme | `scenarioOptions()` genèric (cap `if code==='E0x'`), `availOn()` amb absències puntuals, correcció del límit diari (`prevLoad`), ordre explícit i reintents. Les sortides són idèntiques a les de la versió inicial en els 14 casos. |
| `validate.js` | Reescrit | Fa servir les regles de `protocol.js`, exempta les cites ja validades anteriors a l'avís, inclou missatges per regla i l'exportació CSV comuna. |
| `repair.js` | **Nou** | Incidència configurable, cites afectades amb marge, reprogramació en 3 nivells, impacte i pros i contres, diagnòstic «demostrat» o «no trobat», i replanificació global com a últim recurs. |
| `app.js` | Reescrit | Panell «Què requereix atenció», incidència en directe, alternatives, abans i després a l'agenda, versions, propostes obsoletes, doble aplicació impossible, portal més clar (pròxima cita, acompanyant, avisos, confirmació d'assistència, estats de la sol·licitud), rebuig de sol·licituds, historial amb impacte i restabliment total i `#reset`. |
| `style.css` | Ampliat | Nous components, focus visible, enllaç «salta al contingut» i diferències sense dependre només del color. |
| `index.html`, `build.py`, `pack.py` | Actualitzats | Nous scripts. `pack.py` comprova que s'han inclòs tots els scripts. |
| `tests.js`, `repair-tests.js`, `ui-flow*.js`, `test.sh` | Nous o reescrits | Motor, robustesa d'ordre, diagnòstic, reprogramació, fronteres i fluxos complets d'interfície. |
| `verificacio/*.py` | **Nous** | Validador independent i proves negatives i de frontera. |
| `tools/*.js` | **Nous** | Exportació d'agendes i resum, i experiment sobre l'ordre. |
| `docs/` | **Nous** | Algorisme, informe de proves, pitch, adaptabilitat, captures i aquest resum. |
| `ui-tests.js`, `flow.js`, `proposta.csv`, `resultats.txt` | Substituïts | Per `ui-flow*.js` i `sortida/`. |

## Decisions importants

* **No hem canviat de motor.** El constructiu dona solucions vàlides, és ràpid i se'l pot explicar. El problema real era com es gestionaven les incidències. Un solver (CP-SAT) trencaria l'HTML autònom i no se'n pot demostrar el valor en 3 minuts. Es proposa com a pas següent.
* **No hem fet una app.** Una app nativa o d'escriptori afegeix risc d'empaquetat i de demo, i no millora cap criteri del jurat. L'HTML autònom funciona sense internet i en qualsevol ordinador, i el portal ja s'adapta al mòbil.
* **Hem mantingut els escenaris oficials independents.** Tal com demana el repte, E01–E06 es reprodueixen des de la base. La incidència en directe és la que s'aplica sobre l'agenda validada. Són dos usos diferents del simulador i la interfície els separa.
* **La reprogramació local no mou altres participants.** Si no n'hi ha prou, s'ofereix la replanificació global, que indica quantes cites i persones mou, i la decisió és de coordinació.

## Què funciona, què és simulat, què no s'ha verificat i què cal assajar

* **Funciona:** planificació de la base i E01–E06 amb dues estratègies, validació doble, incidència configurable sobre l'agenda validada, alternatives amb impacte, validació humana amb versions, portal, circuit de sol·licitud complet, historial, CSV i restabliment.
* **Simulat:** rols (sense autenticació), avisos al participant (no s'envia res), persistència (només al navegador) i el «dia d'avui» (és l'hora de l'avís de la incidència).
* **No verificat:** l'òptim global (només acotat), Safari i Firefox, lectors de pantalla reals, el `.xlsm`, i un segon protocol real.
* **Afegit a la revisió final:** franja extraordinària autoritzada quan no hi ha alternativa local (E03 passa de 35 cites mogudes a 5), pàgina Visita amb plantilles per servei i continuïtat d'AE (primer pas d'E12) i preguntes freqüents al portal.
* **Afegit després (segona ronda):** rols amb permisos (coordinació, responsable de secció i professional) amb E07 complet, estat de publicació dels calendaris amb recordatori i escalat (E08), agenda per professional, i un segon estudi fictici (E11) que comparteix recursos amb el mateix motor.
* **No implementat:** vista mensual, arrossegar cites, captura clínica completa (E12 només com a plantilla), validar l'agenda del segon estudi, autenticació real (els rols són de demostració) i permisos per rol (E07 és la mateixa incidència de recurs, però sense control de permisos).
* **Cal assajar abans de l'escenari:** el guió del pitch cronometrat (3:00), els clics exactes del punt 3 de `PITCH-I-DEFENSA.md`, les respostes «si el jurat canvia les condicions», el `#reset` en l'ordinador de la presentació i el pla B amb captures.
