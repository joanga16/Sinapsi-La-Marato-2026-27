# Sinapsi v2 · BitsxLaMarató 2026

Prototip en català per coordinar i reprogramar assajos clínics a la Unitat de Memòria. Treballa amb el protocol fictici NEURO-RUTA 02 v2.1 i amb les dades sintètiques de l'organització. No hi poseu mai dades reals de pacients.

La versió 2 continua la feina de la primera versió (generada amb ChatGPT), que es conserva intacta com a còpia de seguretat a `../v1-ChatGPT-original/`. Trobareu tots els canvis explicats a `docs/CANVIS-v1-v2.md`.

## 1. Obrir la demo (sense instal·lar res)

Obriu **`Sinapsi-v2.html`** amb Chrome, Edge o Firefox. És un sol fitxer autònom que funciona sense internet.

* **Restablir l'estat inicial:** Historial → *Restablir demo*. També podeu afegir `#reset` al final de l'adreça (per exemple, `file:///.../Sinapsi-v2.html#reset`) i recarregar.
* Feu tota la demo amb la mateixa pestanya i la mateixa adreça. L'estat es desa a `localStorage`, que és diferent per a cada adreça i navegador.
* Una finestra privada sempre comença de zero.

## 2. Executar des del codi font

Requisits: Python 3.9 o posterior i Node.js 18 o posterior. No cal instal·lar cap paquet npm ni pip.

### Ubuntu

```bash
sudo apt install python3 nodejs        # si no els teniu
cd Sinapsi-v2
python3 build.py                       # data/*.csv → data.js
sh test.sh                             # totes les proves (≈10 s)
python3 pack.py                        # genera ../Sinapsi-v2.html
python3 -m http.server 8000 --bind 127.0.0.1   # opcional: http://127.0.0.1:8000
```

### Windows (PowerShell)

Instal·leu Python des de python.org (marqueu «Add to PATH») i Node LTS des de nodejs.org. Després:

```powershell
cd Sinapsi-v2
py build.py
py pack.py
# Proves: Git Bash executa test.sh directament (sh test.sh).
# Sense Git Bash, executeu-les una a una:
Get-Content data.js,protocol.js,motor.js,validate.js,repair.js,tests.js -Raw | node
Get-Content data.js,protocol.js,motor.js,validate.js,repair.js,repair-tests.js -Raw | node
Get-Content ui-flow.js,data.js,protocol.js,motor.js,validate.js,repair.js,app.js,ui-flow-steps.js -Raw | node
Get-Content data.js,protocol.js,motor.js,validate.js,tools\exporta.js -Raw | node - sortida
py -I verificacio\validador_independent.py data sortida\agenda_BASE_compact.csv
py -I verificacio\proves_negatives.py data sortida
```

### VS Code

1. *File → Open Folder* i trieu `Sinapsi-v2`.
2. Editeu el codi. Per obrir `index.html` amb el codi font separat, feu-hi clic dret i trieu *Open with Live Server* (extensió Live Server) o obriu-lo directament al navegador.
3. Al terminal integrat: `python3 build.py && sh test.sh && python3 pack.py`. Regenereu sempre `Sinapsi-v2.html` amb `pack.py` després de qualsevol canvi. Mai l'editeu a mà.

## 3. Estructura

| Fitxer | Responsabilitat |
|---|---|
| `data/*.csv` | CSV oficials, sense cap canvi (verificat amb SHA-1). |
| `build.py` | Llegeix els CSV i genera `data.js`. Les dades no es dupliquen a mà enlloc. |
| `protocol.js` | Les regles de NEURO-RUTA 02 v2.1 que no venen als CSV: informes, precedències, D0, descansos i plantilles d'ordre. |
| `motor.js` | Temps, context d'escenari (genèric), franges lliures, `slot()`, cerca per visita i planificació global amb reintents. |
| `validate.js` | `audit()`: comprova R01–R12 sobre una agenda sencera. També l'exportació a CSV. |
| `repair.js` | Incidències configurables, cites afectades, reprogramació local en tres nivells i diagnòstic d'inviabilitat. |
| `app.js`, `style.css`, `index.html` | La interfície: agenda, participants, incidències (amb franja extraordinària), protocol, estudis, historial, calendaris, visita i portal (amb preguntes freqüents). Selector de rol: coordinació, responsable de secció o professional. |
| `estudis/MEMO-PREV-01/` | Segon estudi fictici (E11): CSV propis i `protocol.json`. `build.py` el converteix en `estudis.js`. |
| `engine-src.js` | Generat per `build.py`: còpia literal de `motor.js` + `validate.js` per instanciar el motor amb un altre estudi. |
| `pack.py` | Fusiona el codi font en `../Sinapsi-v2.html`, l'HTML autònom. |
| `tests.js`, `repair-tests.js`, `ui-flow*.js` | Proves amb Node. |
| `verificacio/` | Validador independent en Python, proves negatives i de frontera, i comprovació de conflictes entre estudis. |
| `tools/` | Exportació d'agendes i experiment sobre l'ordre dels participants. |
| `sortida/` | CSV generats per les proves: agendes i comparació d'estratègies. |
| `docs/` | Algorisme, informe de proves, pitch i defensa, canvis respecte de la v1 i adaptabilitat. |

## 4. Si la demo falla a l'escenari

1. Recarregueu amb `#reset` al final de l'adreça.
2. Si continua fallant, obriu `Sinapsi-v2.html` en una finestra privada.
3. Si no es pot obrir, feu servir `../v1-ChatGPT-original/Nexe.html` per a la part de planificació.
4. Pla C: les captures de `docs/captures/` i els CSV de `sortida/`. El guió alternatiu és a `docs/PITCH-I-DEFENSA.md`.

## 5. Limitacions (per explicar-les sense por)

* **Persistència local.** L'estat es desa al navegador. No hi ha servidor, ni concurrència real entre usuaris, ni còpia de seguretat. El control de versions (vN) protegeix només aquesta pestanya.
* **Rols de demostració.** Els permisos s'apliquen (un responsable de secció només toca els seus recursos i no valida), però no hi ha autenticació: el rol es tria amb un selector.
* **Avisos simulats.** No s'envia cap correu ni cap SMS. No hi ha cap integració amb SAP, REDCap ni Outlook.
* **Heurística.** Les solucions sempre es validen, però no hi ha garantia d'òptim global. Vegeu `docs/ALGORISME.md`.
* **Segon estudi només proposat.** MEMO-PREV 01 es planifica amb el mateix motor i sense conflictes, però la seva agenda no es pot validar des de la interfície.
