# Adaptabilitat a altres assajos (apartat G)

## Què ve de dades i què és específic de NEURO-RUTA 02

| Element | Origen a la v2 |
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

## Com es faria el segon estudi (E11), no implementat

1. Crear `data/estudis/MEMO-DEMO/` amb els seus `visites.csv`, `activitats.csv`, `schedule_of_activities.csv` i `participants.csv`, **marcats com a dades creades per l'equip**, i el seu `protocol.json`. Hauria de compartir el grup `RM`.
2. El calendari de recursos (`free[dia][recurs]`) ja és compartit. Si es planifica un estudi i després l'altre sobre el mateix `context`, `book()` impedeix fer dues reserves alhora.
3. `audit()` s'hauria d'executar per estudi (amb les seves regles) i, a més, globalment per als solapaments de recursos, que ja es comproven per recurs i no per estudi.
4. La prova d'acceptació: una RM de MEMO-DEMO i una de NEURO-RUTA no poden coincidir mai, i una avaria de RM ha de mostrar cites afectades dels dos estudis.

Cost estimat: 1–2 dies de feina. No s'ha fet perquè P0 i P1 tenien prioritat.
