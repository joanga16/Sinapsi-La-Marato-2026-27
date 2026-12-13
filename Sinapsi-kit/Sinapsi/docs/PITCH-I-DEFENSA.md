# Pitch, demo guiada i defensa · Sinapsi

**Preparació (abans de pujar a l'escenari, 1 min):** obriu `Sinapsi.html#reset` → *Revisar proposta* → Responsable: «Coordinació» → *Validar i publicar*. Deixeu-ho a la pantalla *Agenda*, setmana de l'1 al 5 de febrer. Tingueu oberta en una altra pestanya la presentació `Guio-Sinapsi.html`.

## 1. Pitch de 3 minuts

| Temps | Qui parla i què diu | Què es veu a la pantalla |
|---|---|---|
| 0:00–0:25 · **El problema humà** | «La Maria (persona fictícia, la P001 de les dades) té 74 anys i participa en un assaig d'Alzheimer. Demà a les nou té la ressonància i la seva filla ha demanat el dia lliure per acompanyar-la. Avui a les dotze ens diuen que la màquina estarà espatllada de 9 a 13. Ara mateix, coordinació hauria de revisar quatre calendaris, el protocol i les cites de les altres persones, i tot a mà.» | Diapositiva 1 |
| 0:25–0:40 · **Què és Sinapsi** | «Sinapsi llegeix el protocol i els calendaris de Sant Pau i manté una agenda validada de 478 activitats per a 10 participants. Però la clau és què passa quan alguna cosa falla.» | Pestanya Sinapsi: agenda validada, panell «Tot en ordre» |
| 0:40–1:30 · **Demo: l'avaria** | «Entrem l'avaria tal com ens arriba: equip RM, dimarts, de 9 a 13, avís dilluns a les 12.» Clic. «Sinapsi detecta dues cites afectades, no una: la de la Maria i una altra persona a les 11:30. Fixeu-vos en el motiu: la reserva més els deu minuts de marge se solapa amb l'avaria. Les altres 476 cites no es toquen i les ja fetes tampoc. Ens proposa tres alternatives, cadascuna validada contra les dotze regles del protocol. La A només mou aquestes dues cites. La Maria passa a les 8:00, i el marge acaba exactament a les 9:00, quan comença l'avaria.» | Modal *Impacte de la incidència* |
| 1:30–1:55 · **Qui decideix** | «Sinapsi no decideix. Ho fa la coordinadora: veu l'abans i el després, posa el seu nom i el motiu, i valida. Si mentrestant algú hagués canviat l'agenda, Sinapsi l'obligaria a recalcular.» | Agenda amb les cites ratllades i les noves → *Validar i publicar* |
| 1:55–2:15 · **Què veu la família** | «I això és el que veu la Maria: un avís en llenguatge clar, la pròxima cita amb el dia de la setmana, l'hora, l'edifici i la sala, i quan ha de venir acompanyada. Mai li ensenyem una proposta pendent.» | Portal del participant → P001 |
| 2:15–2:40 · **Saber aturar-se** | «Ara un cas sense solució: el PET està saturat durant dos mesos. Sinapsi no s'inventa cap agenda. Demostra que no hi ha cap franja de PET amiloide per a cap D0 admissible i ho escala a coordinació. Descartem la simulació i l'agenda validada queda intacta.» | E06 → modal *inviable demostrat* → *Descartar* |
| 2:40–3:00 · **Resultats i límits** | «Tot el que heu vist ho hem verificat amb un segon validador escrit des de zero, amb setze proves que intenten trencar-lo. Sobre dades sintètiques, la versió inicial movia 63 cites per aquesta avaria i nosaltres en movem 2. No hem mesurat cap estalvi real. Us proposem un pilot de vuit setmanes amb coordinació per mesurar-lo.» | Diapositiva final |

## 2. Versió d'un minut

«A la Unitat de Memòria, una màquina espatllada obliga a revisar a mà calendaris, protocol i altres pacients. **Sinapsi** manté una agenda validada de l'assaig i, quan passa un imprevist, troba les cites afectades i proposa alternatives que **mouen el mínim**. Cada alternativa es comprova contra les dotze regles del protocol. [Demo: avaria → 2 cites afectades → alternativa A → validar → portal.] Una persona de coordinació sempre decideix, i el participant veu només cites confirmades. Si no hi ha solució, Sinapsi ho demostra i ho escala. Ho hem verificat amb un validador independent. Proposem un pilot per mesurar l'impacte real.»

## 3. Demostració guiada: clics exactes

1. *Agenda*, setmana 1–5 febrer. Assenyaleu el dimarts 2: P001 · RM cerebral · 09:00 i P003 · RM · 11:30.
2. Menú **Incidències** → **Carregar exemple E01** (omple RM01, 2027-02-02, 09:00–13:00 i avís 2027-02-01 12:00).
3. **Calcular impacte i alternatives**. Llegiu la taula *Cites afectades · 2* i la línia «Es mantenen 476 de 478».
4. Opcional: obriu *Veure els canvis* de l'alternativa A.
5. **Triar l'alternativa A** → s'obre *Revisar i validar*. Mostreu la taula *Abans i després* (2 files).
6. **Tornar**: a l'agenda, les cites antigues surten ratllades amb «Abans» i les noves amb l'etiqueta «Nova».
7. Al panell superior, **Revisar i validar** → Responsable «Coordinadora Demo» → **Validar i publicar**.
8. **Portal participant** (a dalt a la dreta) → P001: *Avisos* i *Pròxima cita*.
9. **Coordinació** → **Incidències** → **E06 · Saturació del PET** → llegiu «inviable demostrat» i desplegueu P001 → **Descartar**.
10. Si sobra temps: **Historial** (qui, quan, motiu, abans i després).

### Si el jurat canvia les condicions en directe

| Petició | Què fer | Què passarà (verificat) |
|---|---|---|
| «I si l'avaria comença a les 08:55?» | Al formulari, *Des de* = 08:55 → Calcular | El marge de les 08:00–08:50 ja no hi cap. P001 passa a les 13:00 i P003 al dijous. Opció A: 2 cites mogudes |
| «I si falla la RM tot el dijous 4/2?» | RM01, 2027-02-04, 08:00–14:00, avís 03/02 12:00 | 1 cita afectada (P002). L'alternativa reorganitza la seva selecció (8 cites, només P002) |
| «I si un neuròleg no ve el 15/2?» | Equip NEU01, 2027-02-15, 08:00–15:00, avís 14/02 10:00 | 4 cites afectades de P001 i P002. Alternativa amb 5 canvis, cap altre participant afectat |
| «I si el PET falla el dimecres 3/2?» | PET01, 2027-02-03, 08:00–14:00, avís 01/02 08:00 | **No hi ha alternativa local** (no trobada, no demostrada) → *Calcular replanificació global*: vàlida, però mou 35 cites de 6 participants. **Millor:** al formulari «Habilitar una franja extraordinària», PET01+PET_SALA, 2027-02-04, 08:00–10:10 → apareix una alternativa local que mou **5** cites. Coordinació decideix si autoritza la franja |
| «I si la Maria no pot venir dimarts?» | Tipus *Participant no pot venir*, P001, 2027-02-02, 08:00–15:00 | 1 cita: la RM passa al dijous 4/2 a les 09:45 |
| «Què veu el professional el dia de la visita?» | Coordinació → **Visita** → P001 · B | Agenda de la visita, continuïtat (AE pendent de revisió, medicació, NPS) i plantilla del servei. És una plantilla, no una història clínica |
| «Qui pot canviar què?» | Selector de rol → *Responsable de Neuropsicologia* → Incidències → *Carregar exemple E07* → Calcular → Triar A | Només veu els seus recursos. La proposta arriba a coordinació, que la valida. Si intenta tocar la RM: «Sense permís» i queda a l'historial |
| «I si una secció no actualitza el calendari?» | Coordinació → Calendaris → *Simular E08* → *Enviar recordatori* → *Escalar* | 28 cites queden provisionals; el panell d'atenció ho mostra fins que la secció publica |
| «I si entra un altre estudi?» | Coordinació → **Estudis** | MEMO-PREV 01 es planifica amb el mateix motor: 68 activitats, 0 conflictes. Sense calendari compartit hi hauria 60 col·lisions |
| «I si un participant demana canviar una cita?» | Portal → P002 → *Demanar un canvi* → Coordinació → panell → *Atendre* → *Veure alternatives* o *Rebutjar* | La cita es manté fins que es resol. L'estat és visible al portal |

## 4. Deu preguntes difícils

1. **Com sabeu que el pla és vàlid?** Cada agenda passa dos validadors. Un en JS, dins l'app, es torna a executar abans de validar. L'altre és en Python, escrit des de zero, i llegeix directament els CSV oficials. Tots dos donen 0 errors en els 14 casos oficials i en l'agenda reparada, i rebutgen 16 errors introduïts a propòsit, incloses les fronteres del marge.
2. **Per què aquest algorisme i no un solver?** Resol el cas en 60 ms dins d'un sol HTML sense internet, el podem explicar pas a pas i la validesa no depèn d'ell. Un solver com CP-SAT tindria sentit per demostrar l'òptim o gestionar molts assajos alhora. És el següent pas, en un servei a part.
3. **És òptim?** No ho garantim. Està com a molt un 8 % per sobre d'una cota inferior demostrada (137 dies, davant dels 148 que obtenim). Amb més temps de cerca hem arribat a 145.
4. **Com mesureu l'impacte?** Avui només comparem plans sintètics: dues estratègies (−13 dies, −1.710 min) i la versió inicial contra Sinapsi davant la mateixa avaria (63 cites mogudes contra 2). L'impacte real s'ha de mesurar en un pilot: temps fins a validar, cites confirmades modificades per incidència, dies presencials per persona i trucades evitades.
5. **Què passa si falla una prova?** Si és un recurs, es configura com a incidència i Sinapsi proposa les alternatives. Si és un resultat (un informe endarrerit, com a E04), es retarda la seva disponibilitat i les dependències es recalculen.
6. **Com afegiríeu un altre protocol?** Ja ho hem fet amb un estudi fictici, MEMO-PREV 01: una carpeta amb 4 CSV i un `protocol.json` amb ID i versió, sense cap línia de codi nova. El mateix motor el planifica sobre els recursos que deixa NEURO-RUTA 02 (68 activitats, 0 conflictes) i un validador en Python ho confirma. Encara no es pot validar l'agenda del segon estudi des de la interfície (vegeu `docs/ADAPTABILITAT.md`).
7. **Quines dades es guarden?** Només sintètiques i només al navegador (`localStorage`): l'agenda validada, l'historial, les sol·licituds i els avisos. No hi ha servidor ni dades clíniques. En producció caldria un servidor de l'hospital, identitat, permisos i auditoria protegida.
8. **Com s'integraria a l'hospital?** No hi ha cap integració feta. El camí seria llegir les disponibilitats exportades (com aquests CSV), escriure propostes perquè les validi coordinació i, més endavant, connectar-ho amb l'agenda corporativa mitjançant les interfícies que aprovi l'hospital. No diem que estigui connectat amb SAP, REDCap ni Outlook.
9. **Què heu fet amb ChatGPT i Claude?** ChatGPT va generar la primera versió: el motor constructiu, la interfície i les proves. Claude ha fet una auditoria independent: ha trobat que una incidència movia 63 cites, que el límit diari tenia un error i que la cerca depenia de l'ordre. Ha escrit la reprogramació local, el validador en Python, el diagnòstic d'inviabilitat i la documentació. Nosaltres hem decidit l'enfocament, hem revisat el codi i som els qui el defensem. Totes les xifres es poden reproduir amb `sh test.sh`.
10. **Per què hauria de confiar-hi un metge?** Perquè Sinapsi no pren cap decisió clínica. Aplica regles logístiques del protocol, mostra per què proposa cada canvi i sempre espera la validació d'una persona. Quan no sap resoldre una situació, ho diu.

## 5. Pla alternatiu si falla la demo

1. Recarregueu amb `#reset` i torneu a validar la base (20 s).
2. Si el portàtil falla, obriu `Sinapsi.html` des del pendrive en un altre ordinador (no necessita internet).
3. Si no hi ha cap ordinador, ensenyeu les captures de `docs/captures/` en ordre: 03 → 04 → 05 → 06 → 08 → 10. El text del pitch no canvia.

## 6. Pilot proposat

* **Durada i abast:** 8 setmanes, un assaig real ja en marxa i 1–2 coordinadores, en paral·lel al sistema actual (sense substituir-lo).
* **Dades:** disponibilitats exportades i anonimitzades, amb l'autorització corresponent.
* **Indicadors:** minuts de coordinació per incidència, cites confirmades modificades per incidència, dies entre l'avís i la nova cita, dies presencials per participant, errors detectats abans de confirmar i satisfacció de la coordinadora (escala breu).
* **Criteri d'èxit:** acordat amb la Unitat de Memòria abans de començar. No hi ha cap xifra d'estalvi prèvia.
