# Com funciona el motor de Sinapsi (i com defensar-lo)

## 1. En 20 segons, per a l'equip mèdic

> «Sinapsi llegeix el protocol i els calendaris i proposa una agenda. Abans d'ensenyar-la, la revisa regla per regla. Si s'espatlla una màquina, no ho torna a fer tot de cap i de nou. Busca la manera de moure el mínim de cites i us ensenya les opcions. Cap canvi s'aplica fins que una persona de coordinació l'aprova. Si no hi ha cap solució possible, us diu per què.»

## 2. En un minut, per a un jurat tècnic

> «És un problema de planificació amb restriccions temporals i de recursos: 478 activitats, 18 recursos amb capacitat 1, finestres de visita, dependències d'informes i disponibilitat de cada persona. Hem triat una **cerca constructiva determinista**: per a cada participant prova els D0 admissibles i, per a cada visita, unes quantes ordenacions topològiques vàlides de les proves. Cada prova va a la primera franja on la persona, el professional i la sala estan lliures alhora, comptant-hi el marge de 10 minuts. Es queda la seqüència amb menys cost. Si algú queda sense agenda, es torna a provar posant primer qui ha fallat. Tarda uns 60 ms.
> La validesa no depèn d'aquesta heurística. Un validador comprova R01–R12 sobre tota l'agenda, i un segon validador escrit des de zero en Python ho torna a comprovar llegint directament els CSV. Davant d'una incidència no replanifiquem: congelem tot el que no queda afectat i busquem alternatives en tres nivells (moure només la cita, reorganitzar la visita o replanificar la persona). Quan no hi ha solució, una relaxació ens permet distingir entre una inviabilitat demostrada i un cas que la cerca simplement no ha resolt.»

## 3. Explicació detallada (nivell EDA)

### 3.1 Representació

| Concepte | Estructura | On és |
|---|---|---|
| Temps | `dia` = enter (0 = dilluns 1/2/2027) i `minut` = enter des de mitjanit. Una franja és `[inici, fi)`. | `motor.js` · `day`, `min`, `hm` |
| Cita | `{p, v, a, d, s, e, r:[recurs1, recurs2], id?}` | `motor.js` |
| Calendari lliure | `free[dia][recurs] = llista ordenada d'intervals [l, h)` (≈4.800 intervals FREE) | `motor.js` · `context()` |
| Parells de recursos | `pairs[a]` = producte cartesià dels dos grups (com a màxim 2×2) | `motor.js` · `pairs` |
| Persona | `availOn(c,p,d)` = horari setmanal menys les absències puntuals | `motor.js` · `availOn()` |
| Regles no tabulars | `PROTOCOL` (informes, precedències, D0, descansos) | `protocol.js` |
| Escenari | `opts = {blocks, cancel, unavailable, delays, hours, start}`, generat a partir d'`incidencies.csv` | `motor.js` · `scenarioOptions()` |

Un índex per dia i recurs n'hi ha prou: cada recurs té 1–3 intervals lliures per dia. Un arbre d'intervals no aportaria res amb aquesta mida, i tindria sentit a partir de centenars de reserves per recurs i dia.

### 3.2 Pseudocodi

```
plan(escenari, mode):
  ordre ← participants per D0 mínim
  repetir com a màxim 12 vegades:
      r ← planOrder(ordre)
      si r no té pendents: retorna r
      ordre ← [pendents] + [resta]             # «squeaky wheel»: primer qui ha fallat
  retorna el millor r (menys pendents i, després, menys dies)

planOrder(ordre):
  c ← context(escenari)                        # FREE − BUSY − bloqueigs + cancel·lades alliberades
  per a cada p de l'ordre:
      per a cada D0 dins [d0_min, d0_max]      # compact: el més proper al preferit primer
          camí ← []
          per a cada visita v (S, B, W4 … W24):
              part ← solveVisit(c, p, v, D0, última cita del camí, càrrega d'aquell dia)
              si no n'hi ha: prova el D0 següent
              camí += part
          si el camí és complet: reserva(c, camí); següent participant
      si cap D0 funciona: p queda pendent i es conserven les seves reserves fixes

solveVisit(c, p, v, D0, prev, mode):
  per a cada plantilla d'ordre de v (protocol.js · templates):
    per a cada dia inicial dins la finestra:
      per a cada activitat a de la plantilla (A10 sempre l'última):
         dia mínim ← max(dia inicial, dia de prev, dia de l'informe si a està condicionada, D0 si a = A09 a B)
         per a cada dia des d'aquí fins al final de la finestra:
             si la càrrega del dia + durada(a) > màxim diari: següent dia
             t ← fi de l'anterior + max(descans, trasllat)
             x ← slot(c, p, a, dia, t)          # primera franja vàlida ≥ t
             si n'hi ha: col·loca-la i passa a l'activitat següent
      cost ← compact: 2000·dies + espera + 15·canvis d'edifici + dia final
             fast:    2000·dia final + minut final + 60·dies + espera
  retorna la seqüència completa de menys cost

slot(c, p, a, dia, t):
  per a cada parell (r1, r2) ∈ pairs[a], interval [l,u) de r1, [i,j) de r2, franja [h0,h1) de p:
      s ← max(l, i, t, h0, avís)
      si s + durada ≤ h1 i s + durada + 10 ≤ min(u, j): candidata
  retorna la candidata de s mínim
```

### 3.3 Complexitat

Amb P participants (10), R D0 candidats (≤ 6), V visites (8), T plantilles (≤ 16), F dies inicials (≤ 29), k activitats per visita (≤ 9), W dies per activitat (≤ 29), Π parells de recursos (≤ 4), I intervals per recurs i dia (≈ 1–3) i H franges de la persona (1–2):

* `slot`: O(Π · I² · H), pràcticament constant.
* `solveVisit`: O(T · F · k · W · slot). Amb poda real, uns quants milers d'operacions.
* `planOrder`: O(P · R · V · solveVisit). **≈ 35 ms** a Node 22.
* `plan`: com a molt 12 × `planOrder`. Amb les dades oficials, 1 intent (60 ms). Amb ordres aleatoris, de mitjana 1,9 intents (màxim 6).
* `audit`: O(n log n + P · V · n) amb n = 478. Menys d'1 ms.
* Espai: O(files del calendari + n) ≈ 7.100 intervals i 478 cites.

### 3.4 Decisions heurístiques i per què

1. **Primer encaix dins de cada plantilla.** Fa que el temps sigui previsible i el resultat fàcil d'explicar.
2. **Plantilles d'ordre predefinides.** Totes respecten R03–R06. No són regles, sinó una manera d'explorar l'espai. Si en falta alguna, només podem perdre qualitat, mai validesa, perquè el validador ho comprova.
3. **Un participant rere l'altre, sense retrocés global.** Si un participant falla, en lloc de fer backtracking complet es torna a començar posant-lo primer. En 200 ordres aleatoris, sense reintents només 89 eren complets i vàlids. Amb reintents, ho són els 200 (`tools/experiment_ordres.js`).
4. **Pesos del cost (2000, 15, 60).** Són lexicogràfics: primer els dies presencials, després l'espera. No representen cap preferència clínica validada i s'han d'ajustar amb coordinació.

### 3.5 Validesa, qualitat i òptim: tres preguntes diferents

| Pregunta | Resposta | Com ho sabem |
|---|---|---|
| **És vàlida?** | Sí, en tots els casos provats. | `audit()` en JS i un validador independent en Python (cap línia de codi compartida) sobre les 14 agendes, l'agenda reparada i 16 casos negatius i de frontera. |
| **És millor que l'altra estratègia?** | «Concentrar» té 13 dies i 1.710 minuts menys que «Avançar». «Avançar» acaba de mitjana 2,2 dies abans (12 d'agost davant del 14). | Totes dues tenen exactament el mateix conjunt de 478 activitats (provat). |
| **És l'òptim?** | No ho sabem. Està com a molt **11 dies (8 %)** per sobre d'una cota inferior. | La cota inferior és 137 (apartat 3.6). En 200 ordres hem arribat a 145. |

### 3.6 Cota inferior de dies presencials (demostració)

Relaxació: ignorem els altres participants i els calendaris i només fem servir els dies de la setmana dels equips i els límits del protocol. Per a cada participant:

* **S ≥ 3 dies.** La RM (dt./dj.) i el PET (dc./dv.) mai coincideixen. A08 ha de ser posterior als dos informes (D+1), és a dir, un tercer dia.
* **B ≥ 2.** Suma 310 min actius i el límit diari és de 240.
* **W4 ≥ 1.** Suma 235 min.
* **W8 ≥ 2 i W16 ≥ 2.** A08 necessita l'informe de RM del dia següent.
* **W12 ≥ 2.** Suma 310 min.
* **W20 ≥ 1.**
* **W24 ≥ 1.** Suma 220 min. Amb PET tau calen 2 dies, perquè la RM i el PET van en dies de la setmana diferents.
* S i B poden compartir com a molt un dia. Les altres finestres no se solapen.

Això dona 3+2+1+2+2+2+1+1−1 = **13 dies** per persona, +1 per a cadascuna de les 4 persones amb tau i +3 per a P006 (límit de 180 min, que no permet fer W4, W20 ni W24 en un sol dia). En total, **137**. El pla «Concentrar» en té 148.

## 4. Exemple complet: P001 i l'avaria de la RM

**Situació:** l'agenda base està validada. A les 12:00 de dilluns 1/2 s'avisa que l'equip RM01 no funcionarà dimarts 2/2 de 09:00 a 13:00. (És E01, però aplicat a l'agenda validada i no a la base buida.)

1. **Dades que es consulten** (`repair.js · affectedBy`): totes les cites que reserven `RM01`, o qualsevol recurs del grup bloquejat, aquell dia. Es compara l'interval `[inici, fi + 10)` de cada reserva amb `[09:00, 13:00)`.
   * P001 · A05 · 09:00–09:50 (AP002) → la reserva amb marge és 09:00–10:00. Se solapa: **afectada**.
   * P003 · A05 · 11:30–12:20 → la reserva amb marge és 11:30–12:30. Se solapa: **afectada**.
   * Aquest és el cas que la versió inicial no veia: amb l'agenda validada, l'avaria també afecta P003.
   * Les tres cites de P001 de dilluns abans de les 12:00 consten com a **realitzades** i no es toquen. AP002 s'anul·la i les seves franges RESERVED s'alliberen.
2. **Calendari resultant** (`context()` amb el bloqueig i AP002 alliberada; s'hi reserven totes les altres cites):
   * Dimarts 2/2: `RM01` = [08:00–09:00], [13:00–14:00]. `RM_SALA` = [08:00–09:00], [09:00–10:00], [10:00–14:00].
   * Dilluns i dimecres: la RM no hi és (només opera dt. i dj.). Franges descartades.
3. **Finestra de P001** (D0 = 15/2): la selecció ha de ser entre el 18/1 i el 14/2, però no abans de l'avís. Per tant, entre l'1/2 i el 14/2.
4. **Intersecció equip × sala × persona** (`slot()`): per al parell (RM01, RM_SALA) i la franja de P001 de dimarts (08:00–15:00):
   * s = max(08:00 de RM01, 08:00 de la sala, 08:00 de P001, avís) = 08:00 → e = 08:50.
   * Marge: 08:50 + 10 = 09:00 ≤ min(09:00, 09:00). **Hi cap just** (prova de frontera 14). Si l'avaria comencés a les 08:55, no hi cabria (prova 15).
5. **Dependències** (`audit()`): A08 de P001 és divendres 5/2 a les 10:15, i l'informe de RM és disponible dimecres 3/2 a les 08:00. Es compleix R04. Dimarts P001 no té cap altra cita, així que no cal comprovar trasllats.
6. **P003:** amb P001 a les 08:00, la primera franja lliure de RM01 i la sala és 13:00–13:50 (+10 = 14:00). P003 està disponible fins a les 14:00 i el límit diari continua per sota de 240 minuts.
7. **Alternatives i per què s'accepta la A:**

| Opció | Cites mogudes | Participants | Δ dies | Δ espera |
|---|---|---|---|---|
| A · Primera hora vàlida | **2** | P001, P003 | 0 | +90 min |
| B · Reorganitzar S de P003 (al més aviat) | 4 | P001, P003 | +1 | +5 min |
| C · Reorganitzar S de P003 (concentrar) | 10 | P001, P003 | 0 | +15 min |

La A mou només les dues cites afectades i no afegeix dies, però P003 haurà d'esperar 90 minuts més dimarts. Coordinació pot preferir la B si l'espera li sembla massa llarga. **La decisió la pren una persona.** Amb la versió inicial, aplicar E01 replanificava des de zero i movia 63 cites de 9 participants.

## 5. Ordre de processament

* Amb l'ordre oficial (per D0) no cal cap reintent.
* Sense reintents, 111 de 200 ordres aleatoris no eren complets i vàlids. El PET dels primers participants deixava sense franja la selecció dels altres.
* Amb reintents: 200/200 complets i vàlids, i entre 145 i 149 dies presencials (`tools/experiment_ordres.js`).

## 6. Com es podria millorar la cerca

1. **Multi-inici** (barat): provar N ordres i quedar-se el millor. Hem arribat a 145 dies provant 200 ordres en uns 25 s. No és a la demo perquè no aporta prou valor i hi afegiria espera.
2. **Cerca local:** moviments de «desplaçar una visita» o «intercanviar dues reserves PET» amb validació incremental.
3. **CP-SAT (OR-Tools)** quan calgui un **certificat d'òptim o d'inviabilitat global**, quan hi hagi diversos assajos compartint recursos o quan una persona de coordinació vulgui demanar «el mínim de canvis possible». Model: una variable d'interval opcional per activitat i parell de recursos, `NoOverlap` per recurs (durada + 10), precedències i informes com a desigualtats lineals, `AddCumulative` per al màxim diari i l'objectiu multicriteri. **No l'hem posat a la demo** perquè necessita Python o WebAssembly (uns quants MB) i trencaria el funcionament amb un sol HTML sense internet, a canvi d'un guany que no podem demostrar en 3 minuts. El lloc natural és un servei de *batch* nocturn o un banc de proves per mesurar la distància a l'òptim.

## 7. Inviable demostrat o no trobat

`repair.js · diagnosePerson()` fa una **relaxació**: elimina tots els altres participants i comprova, per a cada D0 possible:

1. si la persona està disponible el dia D0 (A09 ha de ser exactament D0);
2. si la capacitat de la persona dins de cada finestra (Σ min(disponibilitat, màxim diari)) arriba al total de minuts de la visita;
3. si existeix almenys una franja per a cada activitat dins de la finestra.

Si **tots** els D0 fallen alguna condició, la inviabilitat queda **demostrada**, perquè si no hi ha solució ni tan sols sense els altres participants, tampoc n'hi haurà amb ells.

* **E05 (P003):** l'únic D0 amb disponibilitat és el dimarts 23/2. La basal necessita 310 min i entre el 21 i el 25/2 la persona només en té 240. **Demostrat.**
* **E06:** per a cada D0 entre setmana, no hi ha cap franja de PET amiloide entre D0−28 i D0−1 (tot el PET està bloquejat al febrer i al març). **Demostrat** per als 10 participants.
* **PET bloquejat 15–28/2** (incidència en directe): en tres de les set cites afectades (P004, P005 i P006) està demostrat amb el D0 actual. En la resta hi ha franges però no encaixen sense moure altres persones. Sinapsi ho marca com a «no trobat» i ofereix la replanificació global com a últim recurs.
