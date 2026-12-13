# Adaptabilitat a altres assajos (apartat G)

## Què ve de dades i què és específic de NEURO-RUTA 02

| Element | Origen a Sinapsi |
|---|---|
| Durades, grups simultanis de recursos i servei | `activitats.csv` |
| Finestres de visita i ancoratge a D0 | `visites.csv` |
| Activitats obligatòries i condicionals per visita | `schedule_of_activities.csv` |
| Recursos, equivalències i calendari FREE/BUSY/RESERVED | `recursos.csv`, `calendaris_2027.csv` |
| Participants, rang de D0, tau i límit diari | `participants.csv`, `disponibilitat_participants.csv` |
| Incidències | `incidencies.csv`, mitjançant `scenarioOptions()` genèric |
| Informes (A03: D+2, A05 i A06: D+1 a les 08:00) | `protocol.js · reports` |
| Quins informes condicionen quina activitat (A08 a S, W8, W16) | `protocol.js · gates` |
| Precedències (A03→A02→A08→A09), A01 primer, A10 últim | `protocol.js · precedence / consent / close` |
| A09 exactament D0 a B | `protocol.js · anchor` |
| PET amiloide i tau en dies diferents | `protocol.js · differentDays` |
| Condició de l'activitat opcional (tau) | `protocol.js · conditional` |
| Ordres de cerca per visita | `protocol.js · templates` (heurística, no és una regla) |
| Noms curts i colors de la interfície | `app.js · short`, `services` (cosmètic) |

**Queda codificat:** l'edifici es dedueix del segon grup de cada activitat (l'espai), cada activitat necessita exactament dos grups, i les plantilles d'ordre s'han d'escriure a mà.

## Proposta de configuració versionada

```json
{
  "study_id": "NEURO-RUTA-02", "version": "2.1", "valid_from": "2027-01-31",
  "reports": {"A03": {"days": 2, "at": "08:00"}, "A05": {"days": 1, "at": "08:00"}, "A06": {"days": 1, "at": "08:00"}},
  "gates": {"S": {"A08": ["A03", "A05", "A06"]}, "W8": {"A08": ["A05"]}, "W16": {"A08": ["A05"]}},
  "precedence": [["A03", "A02"], ["A02", "A08"], ["A08", "A09"]],
  "anchor": {"visit": "B", "activity": "A09", "before": ["A03", "A02", "A08"]},
  "different_days": [["A06", "A07"]],
  "conditional": {"A07": "accepta_tau == YES && elegible_tau == YES"},
  "rest_after": {"A04": 15}, "transfer": {"same": 5, "cross": 15}, "margin": 10
}
```

Cada cita guardaria `study_id` i `version`. Una esmena del protocol seria una versió nova: les cites ja validades conservarien la versió amb què es van validar. L'historial ja registra la versió (`NEURO-RUTA-02 v2.1`).

## Segon estudi (E11): implementat com a prova de concepte

**Què hi ha.** `estudis/MEMO-PREV-01/` és un estudi fictici creat per l'equip (no ve del repte): 4 participants (M001–M004), 3 visites (`SCR` cribratge, `D0V` inici del tractament, `M3` seguiment del mes 3), un SoA propi, disponibilitats pròpies i un `protocol.json` amb identificador i versió (v1.0). Els requisits són diferents: no hi ha PET, la RM del cribratge condiciona la validació (A08) i al mes 3 la visita neurològica ha d'esperar l'informe de RM del dia anterior.

**Què NO hi ha:** cap línia de codi específica d'aquest estudi. `build.py` llegeix la carpeta i genera `estudis.js`. El motor i el validador són els mateixos fitxers (`motor.js` + `validate.js`), que `build.py` copia literalment a `engine-src.js` perquè l'app els pugui instanciar amb les dades i el protocol de l'altre estudi.

**Com es comparteixen els recursos.** L'estudi nou es planifica sobre el calendari de l'hospital menys les reserves de l'agenda vigent de NEURO-RUTA 02 (amb els 10 min de neteja). Recursos, calendaris i tancaments són comuns.

**Resultat (`sh test.sh`).** 68 activitats, 4 de 4 itineraris complets, 0 errors amb el validador del motor i 0 conflictes amb NEURO-RUTA 02. Un validador independent en Python (`verificacio/conflictes_entre_estudis.py`) llegeix el calendari oficial i les dues agendes (546 cites) i confirma que no hi ha cap reserva fora de franja ni cap solapament de recurs. Prova negativa: si MEMO-PREV 01 es planifica sense veure l'altre estudi (com faria una eina per estudi), surten 60 col·lisions i el validador les detecta.

**Limitació.** L'agenda de MEMO-PREV 01 és una proposta: no es pot validar a la interfície. Per fer-ho, les incidències de NEURO-RUTA 02 també haurien de respectar les reserves de l'altre estudi (un calendari de reserves compartit al servidor). És el pas següent.
