# Sinapsi · BitsxLaMarató 2026

Prototip per coordinar i reprogramar assajos clínics a la Unitat de Memòria (repte *Plan Better, Research Better*). Treballa amb el protocol fictici NEURO-RUTA 02 v2.1 i amb dades 100 % sintètiques. No hi poseu mai dades reals de pacients.

Tot el projecte és a [`Sinapsi-v2-kit/`](Sinapsi-v2-kit/):

| Què | On |
|---|---|
| Demo autònoma (s'obre amb el navegador, sense internet; `#reset` per començar de zero) | [`Sinapsi-v2-kit/Sinapsi-v2.html`](Sinapsi-v2-kit/Sinapsi-v2.html) |
| Presentació amb guió oral (tecla `g`) | [`Sinapsi-v2-kit/Guio-Sinapsi-v2.html`](Sinapsi-v2-kit/Guio-Sinapsi-v2.html) |
| Codi font, dades, proves i instruccions d'instal·lació | [`Sinapsi-v2-kit/Sinapsi-v2/`](Sinapsi-v2-kit/Sinapsi-v2/) i el seu [README](Sinapsi-v2-kit/Sinapsi-v2/README.md) |
| Documentació: algorisme, informe de proves, pitch i defensa, adaptabilitat, canvis i captures | [`Sinapsi-v2-kit/Sinapsi-v2/docs/`](Sinapsi-v2-kit/Sinapsi-v2/docs/) |
| Agendes generades i comparació d'estratègies (CSV) | [`Sinapsi-v2-kit/Sinapsi-v2/sortida/`](Sinapsi-v2-kit/Sinapsi-v2/sortida/) |

Proves: `cd Sinapsi-v2-kit/Sinapsi-v2 && sh test.sh` (Node 18+ i Python 3.9+). `python3 pack.py` regenera `Sinapsi-v2-kit/Sinapsi-v2.html`.
