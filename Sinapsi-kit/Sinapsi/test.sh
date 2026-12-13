#!/bin/sh
# Executa totes les proves. Requisits: Node 18+ i Python 3.9+.
set -eu
cd "$(dirname "$0")"
python3 build.py >/dev/null
echo "== Motor i validador JS"; cat data.js protocol.js motor.js validate.js repair.js tests.js | node
echo "== Reprogramació local"; cat data.js protocol.js motor.js validate.js repair.js repair-tests.js | node
echo "== Fluxos de la interfície"; cat ui-flow.js data.js protocol.js motor.js validate.js repair.js estudis.js engine-src.js app.js ui-flow-steps.js | node
echo "== Exportació d'agendes"; cat data.js protocol.js motor.js validate.js tools/exporta.js | node - sortida >/dev/null
echo "== Validador independent (Python) sobre les 14 agendes"
for f in sortida/agenda_BASE_*.csv sortida/agenda_E0*.csv; do python3 -I verificacio/validador_independent.py data "$f" | tail -1; done
echo "== Validador independent sobre l'agenda reparada (RM01 bloquejada)"
python3 -I verificacio/validador_independent.py data sortida/agenda_reparada_RM01.csv --escenari BASE --bloqueig RM01,2027-02-02,09:00,13:00 --avis 2027-02-01T12:00 --cancel AP002 --previa sortida/agenda_validada_base.csv | tail -1
echo "== Proves negatives i de frontera (Python)"
python3 -I verificacio/proves_negatives.py data sortida | tail -1
echo "== Validador independent sobre l'agenda reparada amb franja extraordinària de PET"
python3 -I verificacio/validador_independent.py data sortida/agenda_reparada_PET_franja.csv --escenari BASE --bloqueig PET01,2027-02-03,08:00,14:00 --avis 2027-02-01T08:00 --franja PET01,2027-02-04,08:00,10:10 --franja PET_SALA,2027-02-04,08:00,10:10 --previa sortida/agenda_validada_base.csv | tail -1
echo "== Validador independent: NEURO-RUTA 02 + MEMO-PREV 01 sobre els mateixos recursos (E11)"
python3 -I verificacio/conflictes_entre_estudis.py data sortida/agenda_validada_base.csv sortida/agenda_MEMO-PREV-01.csv
echo "== Prova negativa: MEMO-PREV 01 planificat sense veure NEURO-RUTA 02 ha de donar conflictes"
if python3 -I verificacio/conflictes_entre_estudis.py data sortida/agenda_validada_base.csv sortida/agenda_MEMO-PREV-01_sense_calendari_compartit.csv > /tmp/sinapsi-neg.txt; then echo "ERROR: no s'han detectat els conflictes"; exit 1; fi
grep "errors$" /tmp/sinapsi-neg.txt; echo "Conflictes detectats, com s'esperava"
