# Sinapsi

**Planificador i reprogramador d'agendes d'assajos clínics per a la Unitat de Memòria.**
Projecte per al repte *Plan Better, Research Better* de la hackató BitsxLaMarató 2026.

> ⚠️ Totes les dades són **sintètiques** (protocol fictici NEURO-RUTA 02 v2.1). No hi poseu mai dades reals de pacients.

| ▶️ Obrir la demo | 🎤 Presentació | 📄 Documentació | ✅ Proves |
|---|---|---|---|
| [`Sinapsi-kit/Sinapsi.html`](Sinapsi-kit/Sinapsi.html) | [`Sinapsi-kit/Guio-Sinapsi.html`](Sinapsi-kit/Guio-Sinapsi.html) | [`docs/`](Sinapsi-kit/Sinapsi/docs/) | `sh Sinapsi-kit/Sinapsi/test.sh` |

---

## Índex

1. [Què és i per a què serveix](#1-què-és-i-per-a-què-serveix)
2. [Com funciona](#2-com-funciona)
3. [Estructura del repositori](#3-estructura-del-repositori)
4. [Obrir la demo (sense instal·lar res)](#4-obrir-la-demo-sense-installar-res)
5. [Executar des del codi font](#5-executar-des-del-codi-font)
6. [Proves](#6-proves)
7. [Com s'utilitza](#7-com-sutilitza)
8. [Afegir un altre estudi](#8-afegir-un-altre-estudi)
9. [Com contribuir-hi](#9-com-contribuir-hi)
10. [Limitacions](#10-limitacions)
11. [Si la demo falla a l'escenari](#11-si-la-demo-falla-a-lescenari)

---

## 1. Què és i per a què serveix

Cada participant d'un assaig passa per neurologia, neuropsicologia, infermeria, RM i PET. Les cites han de respectar finestres de visita, informes previs, recursos simultanis (equip, sala i professional) i la disponibilitat de la persona. Quan una RM s'avaria o un professional falta, coordinació ho ha de refer a mà.

Sinapsi:

* **Proposa** una agenda completa i vàlida per a tots els participants a partir del protocol i dels calendaris.
* **La valida** amb dos validadors independents (JavaScript i Python) abans que una persona l'aprovi.
* **Reprograma localment** davant d'un imprevist: mou només les cites afectades. Per exemple, l'avaria de RM d'E01 mou **2 cites**, mentre que replanificar-ho tot des de zero en mouria 63.
* **Diu quan no hi ha solució** i per què, distingint entre «demostrat impossible» i «no trobat». Ofereix una franja extraordinària o la replanificació global, sempre amb decisió humana.
* **Informa el participant** amb un portal adaptat al mòbil: pròxima cita, instruccions, confirmació i sol·licitud de canvi.

Cobreix els escenaris oficials E01–E06 i els casos E07–E12 (rols, calendaris, capacitat, portal, segon estudi i visita).

## 2. Com funciona

```mermaid
flowchart LR
    A[CSV oficials<br/>+ protocol.js] --> B[Motor constructiu<br/>motor.js]
    B --> C[Validador JS<br/>validate.js]
    C --> D{Coordinació<br/>valida?}
    D -- sí --> E[Agenda validada vN]
    E -- incidència --> F[Reprogramació local<br/>repair.js]
    F --> C
    E --> G[Portal del participant]
    E -. exporta CSV .-> H[Validador Python<br/>independent]
```

| Peça | Què fa |
|---|---|
| **Motor constructiu** | Planifica visita per visita, prova diversos ordres d'activitats i reintenta amb els participants que no han cabut. Dues estratègies: *Concentrar* (menys dies presencials) i *Acabar abans*. Determinista: amb les mateixes dades, mateix resultat. |
| **Validació** | `audit()` comprova les regles R01–R12 sobre l'agenda sencera. Un validador escrit des de zero en Python torna a comprovar les agendes exportades i rebutja 16 errors introduïts a propòsit. |
| **Reprogramació en 3 nivells** | (1) moure només les cites afectades, (2) reorganitzar la visita, (3) reorganitzar la cadena del participant. La replanificació global queda com a últim recurs i indica quantes cites i persones mou. |
| **Diagnòstic d'inviabilitat** | Relaxa una condició cada vegada per trobar la causa (disponibilitat a D0, capacitat del recurs, cap forat possible). Mai amplia finestres ni treu proves obligatòries. |
| **Validació humana** | Una persona valida amb nom i motiu. Cada validació crea una versió (v1, v2…) a l'historial, i es bloquegen les propostes obsoletes i les dobles aplicacions. |

Xifres del cas base (reproduïbles amb `sh test.sh`): 10 participants, **478 activitats**, 18 recursos; **148 dies presencials** amb *Concentrar* (la cota inferior demostrada és 137); 200 de 200 ordres aleatoris de participants donen una agenda completa i vàlida.

Més detall: [`docs/ALGORISME.md`](Sinapsi-kit/Sinapsi/docs/ALGORISME.md) i [`docs/DECISIONS.md`](Sinapsi-kit/Sinapsi/docs/DECISIONS.md).

## 3. Estructura del repositori

```text
sinapsi-la-marato-2026-27/
├── README.md                     ← aquest fitxer
└── Sinapsi-kit/
    ├── Sinapsi.html              ← DEMO: un sol fitxer autònom, sense internet (el genera pack.py)
    ├── Guio-Sinapsi.html         ← presentació amb guió oral (tecla g)
    └── Sinapsi/                  ← codi font
        ├── data/                 ← CSV oficials del repte, sense cap canvi
        ├── estudis/MEMO-PREV-01/ ← segon estudi fictici (E11): CSV + protocol.json
        ├── build.py              ← CSV → data.js, estudis.js, engine-src.js
        ├── protocol.js           ← regles de NEURO-RUTA 02 que no són als CSV
        ├── motor.js              ← planificació (franges lliures, cerca, reintents)
        ├── validate.js           ← validador R01–R12 i exportació CSV
        ├── repair.js             ← incidències, reprogramació en 3 nivells, diagnòstic
        ├── app.js, style.css, index.html ← interfície
        ├── pack.py               ← fusiona-ho tot a ../Sinapsi.html
        ├── test.sh               ← executa totes les proves
        ├── tests.js, repair-tests.js, ui-flow.js, ui-flow-steps.js ← proves amb Node
        ├── verificacio/          ← validador independent en Python i proves negatives
        ├── tools/                ← exportació d'agendes, captures, experiment d'ordres
        ├── sortida/              ← agendes generades (CSV) i comparació d'estratègies
        └── docs/                 ← documentació i captures de pantalla
```

| Fitxer | Responsabilitat |
|---|---|
| `data/*.csv` | Dades oficials (recursos, activitats, visites, SoA, participants, disponibilitats, calendaris 2027, cites inicials, incidències, regles, tancaments, registre clínic). No es modifiquen. |
| `build.py` | Llegeix els CSV i genera `data.js`. Converteix `estudis/` en `estudis.js` i copia `motor.js` + `validate.js` a `engine-src.js` perquè la interfície pugui instanciar el motor amb un altre estudi. **Els tres fitxers són generats: no els editeu.** |
| `protocol.js` | Informes (A03 D+2, A05/A06 D+1), precedències, D0, PET amiloide i tau en dies diferents, descansos i plantilles d'ordre. |
| `motor.js` | Temps, context d'escenari, franges lliures, `slot()`, cerca per visita i planificació global amb reintents. |
| `validate.js` | `audit()` sobre una agenda sencera, missatges per regla i exportació CSV. |
| `repair.js` | Incidència configurable, cites afectades, reprogramació local, impacte, franja extraordinària i diagnòstic. |
| `app.js` | Pàgines, rols, versions, historial, calendaris, estudis, visita i portal. Estat a `localStorage` (clau `sinapsi`). |
| `verificacio/validador_independent.py` | Valida un CSV d'agenda contra els CSV oficials, sense compartir codi amb el motor. Opcions `--escenari`, `--bloqueig`, `--avis`, `--cancel`, `--previa`, `--franja`. |
| `verificacio/proves_negatives.py` | Introdueix 16 errors (solapaments, finestres, informes…) i comprova que el validador els rebutja tots. |
| `verificacio/conflictes_entre_estudis.py` | Comprova que dues agendes d'estudis diferents no comparteixen cap recurs al mateix temps. |

Documentació a [`Sinapsi-kit/Sinapsi/docs/`](Sinapsi-kit/Sinapsi/docs/):

| Document | Contingut |
|---|---|
| [`ALGORISME.md`](Sinapsi-kit/Sinapsi/docs/ALGORISME.md) | Motor, reprogramació, diagnòstic i alternativa CP-SAT. |
| [`INFORME-PROVES.md`](Sinapsi-kit/Sinapsi/docs/INFORME-PROVES.md) | Què es prova, resultats i errors trobats i corregits. |
| [`PITCH-I-DEFENSA.md`](Sinapsi-kit/Sinapsi/docs/PITCH-I-DEFENSA.md) | Guió de 3 minuts, demo pas a pas i preguntes del jurat. |
| [`ADAPTABILITAT.md`](Sinapsi-kit/Sinapsi/docs/ADAPTABILITAT.md) | Què és dada i què és codi, i el segon estudi. |
| [`DECISIONS.md`](Sinapsi-kit/Sinapsi/docs/DECISIONS.md) | Decisions de disseny; què funciona, què és simulat i què no s'ha verificat. |
| `sortida-test.txt`, `captures/` | Sortida completa de `test.sh` i 25 captures de la demo. |

## 4. Obrir la demo (sense instal·lar res)

1. Descarregueu el repositori (*Code → Download ZIP*) o cloneu-lo.
2. Obriu **`Sinapsi-kit/Sinapsi.html`** amb Chrome, Edge o Firefox. Funciona sense internet.
3. Per començar de zero: *Historial → Restablir demo*, o afegiu `#reset` al final de l'adreça i recarregueu.

L'estat es desa al navegador (`localStorage`), per adreça i navegador. Feu tota la demo a la mateixa pestanya. Una finestra privada sempre comença de zero.

## 5. Executar des del codi font

**Requisits:** Python 3.9+ i Node.js 18+. No cal cap paquet npm ni pip.

### Linux / macOS

```bash
git clone https://github.com/joanga16/sinapsi-la-marato-2026-27.git
cd sinapsi-la-marato-2026-27/Sinapsi-kit/Sinapsi
python3 build.py        # data/*.csv → data.js, estudis.js, engine-src.js
sh test.sh              # totes les proves (uns 10 s)
python3 pack.py         # regenera ../Sinapsi.html
python3 -m http.server 8000 --bind 127.0.0.1   # opcional: http://127.0.0.1:8000 (index.html amb el codi separat)
```

### Windows (PowerShell)

Instal·leu Python des de python.org (marqueu *Add to PATH*) i Node LTS des de nodejs.org.

```powershell
cd sinapsi-la-marato-2026-27\Sinapsi-kit\Sinapsi
py build.py
py pack.py
# Proves: amb Git Bash, `sh test.sh`. Sense Git Bash, una a una:
Get-Content data.js,protocol.js,motor.js,validate.js,repair.js,tests.js -Raw | node
Get-Content data.js,protocol.js,motor.js,validate.js,repair.js,repair-tests.js -Raw | node
Get-Content ui-flow.js,data.js,protocol.js,motor.js,validate.js,repair.js,estudis.js,engine-src.js,app.js,ui-flow-steps.js -Raw | node
Get-Content data.js,protocol.js,motor.js,validate.js,tools\exporta.js -Raw | node - sortida
py -I verificacio\validador_independent.py data sortida\agenda_BASE_compact.csv
py -I verificacio\proves_negatives.py data sortida
```

### VS Code

1. *File → Open Folder* → `Sinapsi-kit/Sinapsi`.
2. Obriu `index.html` amb l'extensió *Live Server* per treballar amb el codi separat.
3. Al terminal: `python3 build.py && sh test.sh && python3 pack.py`.

## 6. Proves

`sh Sinapsi-kit/Sinapsi/test.sh` acaba amb codi 0 només si passa tot. La sortida completa és a [`docs/sortida-test.txt`](Sinapsi-kit/Sinapsi/docs/sortida-test.txt).

| Bloc | Què comprova |
|---|---|
| Motor i validador JS | Base i E01–E06 amb les dues estratègies, xifres de referència, ordres aleatoris de participants, E05/E06 inviables amb causa. |
| Reprogramació local | E01 sobre l'agenda validada (2 cites), E03 sense alternativa local (global: 35), franja extraordinària de PET (5 cites). |
| Fluxos de la interfície | Validar, incidència, alternatives, versions, portal, visita, rols i permisos (E07), calendaris (E08), segon estudi (E11). |
| Validador Python | Les 14 agendes oficials, l'agenda reparada de RM i la de la franja de PET. |
| Proves negatives | 16 errors introduïts, tots rebutjats. |
| Dos estudis (E11) | 546 cites sense conflictes; sense calendari compartit, 60 col·lisions detectades. |

## 7. Com s'utilitza

**Pàgines:** Agenda · Participants · Incidències · Protocol · Historial · Visita · Calendaris · Estudis · Portal del participant.

**Rols de demostració** (selector a la capçalera):

| Rol | Pot fer |
|---|---|
| Coordinació | Tot: validar agendes, aplicar incidències, publicar calendaris, enviar recordatoris. |
| Responsable de secció (Neurologia, Neuropsicologia, Infermeria, Imatge) | Comunicar canvis de disponibilitat dels seus recursos. No valida. |
| Professional | Veure la seva agenda i les visites del seu servei. |

**Demo recomanada (1 minut):** validar l'agenda base → *Incidències* → RM01 dimarts 2/2 de 09:00 a 13:00 → opció A (2 cites) → validar → *Portal* de P001.
**Cas difícil:** PET avariat dimecres 3/2 → sense alternativa local → franja extraordinària dijous 4/2 08:00–10:10 → 5 cites.

## 8. Afegir un altre estudi

Un estudi nou és una carpeta de configuració, no codi nou:

1. Creeu `Sinapsi-kit/Sinapsi/estudis/<ID>/` amb `participants.csv`, `disponibilitat_participants.csv`, `visites.csv`, `schedule_of_activities.csv` i `protocol.json` (informes, precedències, D0…). Preneu com a model `estudis/MEMO-PREV-01/`.
2. Executeu `python3 build.py && sh test.sh && python3 pack.py`.
3. L'estudi apareix a la pàgina *Estudis* i es planifica sobre els recursos compartits, sense trepitjar l'agenda vigent.

Vegeu [`docs/ADAPTABILITAT.md`](Sinapsi-kit/Sinapsi/docs/ADAPTABILITAT.md).

## 9. Com contribuir-hi

1. Creeu una branca des de `main`.
2. Editeu **només el codi font** de `Sinapsi-kit/Sinapsi/`. No editeu mai a mà `Sinapsi.html`, `data.js`, `estudis.js` ni `engine-src.js`: són generats.
3. Executeu `python3 build.py && sh test.sh && python3 pack.py` i comproveu que `test.sh` acaba sense errors.
4. Si canvien les xifres, actualitzeu `docs/sortida-test.txt` (`sh test.sh > docs/sortida-test.txt`) i la documentació afectada.
5. Obriu una *pull request* cap a `main`.

Normes del projecte: només dades sintètiques; no presentar com a funcionals integracions que no existeixen (SAP, REDCap, Outlook, correu, SMS); no inventar mètriques d'impacte; tota agenda la valida una persona.

## 10. Limitacions

* **Persistència local.** L'estat és al navegador. No hi ha servidor, ni concurrència entre usuaris, ni còpia de seguretat.
* **Sense autenticació.** Els permisos per rol s'apliquen, però el rol es tria amb un selector.
* **Avisos simulats.** No s'envia cap correu ni cap SMS, i no hi ha cap integració amb SAP, REDCap ni Outlook.
* **Heurística.** Les solucions sempre es validen, però l'òptim global no està garantit (148 dies contra una cota inferior de 137).
* **Segon estudi com a proposta.** MEMO-PREV 01 es planifica sense conflictes, però la seva agenda no es valida des de la interfície.

**Passos següents:** calendari de reserves compartit al servidor, vista mensual i arrossegar cites, identitat de l'hospital i auditoria protegida, i un servei CP-SAT per mesurar la distància a l'òptim.

## 11. Si la demo falla a l'escenari

1. Recarregueu amb `#reset` al final de l'adreça.
2. Obriu `Sinapsi.html` en una finestra privada.
3. Obriu-lo des d'un pendrive en un altre ordinador (no necessita internet).
4. Pla C: les captures de `docs/captures/` (en l'ordre de `PITCH-I-DEFENSA.md`) i els CSV de `sortida/`.
