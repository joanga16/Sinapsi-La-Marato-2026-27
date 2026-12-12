# Nexe · BitsxLaMarató 2026

Prototip en català per a la Unitat de Memòria. NEURO-RUTA 02 v2.1, dades sintètiques de l’organització. No utilitzeu dades personals o clíniques reals.

## Arrencada en un minut

Obriu Nexe.html amb Chrome, Edge o Firefox actualitzat. És autònom. Dins la carpeta Nexe també podeu obrir index.html o executar `python3 -m http.server 8000 --bind 127.0.0.1` i entrar a http://127.0.0.1:8000. Mantingueu la mateixa pestanya i adreça durant la demo. Cada origen té el seu propi estat. En mode fitxer la persistència depèn del navegador. La presentació és Guio-Nexe.html. Les captures i proposta.csv serveixen de pla B.

## Assaig de la demostració

1. Obriu Historial → Restablir base si heu fet proves. En una finestra privada nova també començareu de zero. Les dues reserves originals són AP001 i AP002. Les altres 476 activitats són propostes.
2. Compareu els plans. Mostreu 161 i 148 dies presencials per al mateix conjunt d’activitats. Tanqueu la finestra amb la creu. La setmana inicial es pot filtrar per P001 o per Equip i personal RM.
3. Incidències → E01. L’avaria comença a les 09:00. El motor situa la RM de 08:00 a 08:50 i reserva els deu minuts següents. Es considera el consentiment previ completat perquè el disparador és posterior. Reviseu, introduïu nom i motiu i valideu. Obriu Portal participant i Historial.
4. Incidències → E06. Totes les finestres vàlides de selecció cauen en el bloqueig o abans de la data inicial. Sense PET no hi ha itinerari complet. Descarteu. L’agenda validada es manté.
5. Opcional per a preguntes. Restabliu la base, valideu el pla compacte i obriu Portal participant. Demaneu un canvi a Neurologia de P001 del dia 1, torneu a Coordinació → Revisar → Veure alternatives. Trieu-ne una i valideu. Hi ha tres opcions mostrades i només una cita modificada. Les reserves originals estan protegides i requereixen gestió manual o l’escenari específic.

## Com funciona

- build.py llegeix els CSV de data i genera data.js. La font és el paquet original sense necessitat de macros. pack.py fusiona l’HTML, el CSS i els scripts. No cal cap servei extern.
- motor.js transforma les dates a dies naturals relatius a l’1 de febrer i les hores a minuts locals. Una franja és [inici, fi). Per a cada activitat creua els recursos equivalents de cada grup, la disponibilitat de la persona i el límit d’hores. Cada recurs necessita el marge posterior de 10 minuts. Els trasllats i el descans de neuropsicologia es combinen prenent el màxim. Els acompanyants comparteixen disponibilitat segons les dades del repte.
- La cerca és constructiva i determinista. Recorre P001–P010, prova D0 dins del rang, enumera ordres de proves predefinits i dies d’inici, i selecciona el primer encaix disponible dins de cada ordre. Tanca un itinerari abans de reservar-ne els recursos per a la resta. Si una visita falla prova un altre D0. No fa retrocés global. El temps creix amb els participants, dates candidates, ordres, dies de finestra, activitats i parells de recursos. El calendari està indexat per dia i recurs.
- Per concentrar visites prioritza D0 proper al preferit i minimitza localment 2000 × dies + minuts entre cites + 15 × canvis d’edifici + dia final relatiu. Per avançar dates prova primer D0 primerenc i minimitza 2000 × dia final + minut de finalització + 60 × dies + minuts entre cites. Pesos de demostració. No hi ha garantia d’òptim global.
- validate.js comprova el resultat complet amb un segon recorregut que comparteix la normalització de dades amb el motor. Revisa SoA, ordre, D0, finestres, informes, PET, solapaments, recursos, descansos, marges i disponibilitat. alternatives prova canvis locals en passos de cinc minuts, amb un màxim de tres resultats. Si falla la cerca local pot existir una solució movent més cites.
- app.js gestiona agenda, detalls, revisió, historial amb diferències, portal i CSV. L’exportació respecta participant i recurs seleccionats i abasta totes les setmanes. El portal és una simulació de rol, sense autenticació. Les sol·licituds i confirmacions només circulen en aquesta instància. Les incidències E01–E06 parteixen independentment de la base original. Validar un escenari substitueix el pla vigent després de revisar les diferències. Per canviar una cita aïllada conserveu les altres amb Cercar alternatives.
- La matriu, finestres, durades i grups provenen dels CSV. Les dependències, plantilles d’ordre, casos especials i textos d’impacte són específics de v2.1. El CSV de regles és descriptiu. Per afegir un protocol diferent cal versionar les dependències i adaptar el codi. No hi ha importació automàtica de PDFs ni motor multiassaig complet.

## Proves i manteniment

Des de la carpeta Nexe amb Python 3 i Node 20 o superior executeu

```bash
python3 build.py
sh test.sh
python3 pack.py
```

tests.js comprova 14 combinacions i cinc alteracions deliberades. ui-tests.js i flow.js fan proves de lògica amb DOM simulat. resultats.txt conté la sortida. E01–E04 donen deu itineraris. E05 deixa P003 pendent, amb 429 activitats per als altres nou. Només pot fer la basal el 23 de febrer, amb 240 minuts disponibles per a 310 minuts actius. E06 preserva les dues reserves i bloqueja la validació. No compareu estalvis entre plans de cobertura diferent.

## Següent pilot

Provar amb coordinació sobre casos anonimitzats i autoritzats. Mesurar temps fins a validar, canvis sobre cites confirmades, dies per persona, conflictes i minuts entre cites. Per a producció caldrien identitat i permisos reals, dades al servidor, control de concurrència i versions, auditoria protegida, validació de protocols i integracions aprovades per l’hospital. No hi ha missatges externs, registre clínic, connexió a SAP, REDCap o Outlook ni decisió mèdica. Cap xifra representa estalvi observat en pacients reals.
