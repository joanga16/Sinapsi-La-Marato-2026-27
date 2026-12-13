# Sinapsi · BitsxLaMarató 2026

Prototip per coordinar i reprogramar assajos clínics a la Unitat de Memòria (repte *Plan Better, Research Better*). Treballa amb el protocol fictici NEURO-RUTA 02 v2.1 i amb dades 100 % sintètiques. No hi poseu mai dades reals de pacients.

Tot el projecte és a [`Sinapsi-kit/`](Sinapsi-kit/):

| Què | On |
|---|---|
| Demo autònoma (s'obre amb el navegador, sense internet; `#reset` per començar de zero) | [`Sinapsi-kit/Sinapsi.html`](Sinapsi-kit/Sinapsi.html) |
| Presentació amb guió oral (tecla `g`) | [`Sinapsi-kit/Guio-Sinapsi.html`](Sinapsi-kit/Guio-Sinapsi.html) |
| Codi font, dades, proves i instruccions d'instal·lació | [`Sinapsi-kit/Sinapsi/`](Sinapsi-kit/Sinapsi/) i el seu [README](Sinapsi-kit/Sinapsi/README.md) |
| Documentació: algorisme, informe de proves, pitch i defensa, adaptabilitat, decisions de disseny i captures | [`Sinapsi-kit/Sinapsi/docs/`](Sinapsi-kit/Sinapsi/docs/) |
| Agendes generades i comparació d'estratègies (CSV) | [`Sinapsi-kit/Sinapsi/sortida/`](Sinapsi-kit/Sinapsi/sortida/) |

Proves: `cd Sinapsi-kit/Sinapsi && sh test.sh` (Node 18+ i Python 3.9+). `python3 pack.py` regenera `Sinapsi-kit/Sinapsi.html`.
