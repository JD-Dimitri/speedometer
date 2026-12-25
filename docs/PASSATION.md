# Passation SPEEDOMETER

Dernière mise à jour : 24/12/2026.

- **Projet** : SPEEDOMETER, compteur de vitesse GPS pour PC et mobile.
- **Dépôt** : https://github.com/JD-Dimitri/speedometer
- **Point de départ** : `main`, commit `43671e1` (README seul). Code sur `feat/application-v1`, application construite sur `gh-pages`. Dernier commit : voir `git log`.

## Réalisé

- Mesure : GPS de l'appareil, récepteur série USB ou Bluetooth (NMEA RMC et GGA), télémétrie JSON, démonstration simulée.
- Filtrage : Kalman, rejet des sauts, vitesse déduite des positions si le GPS ne la fournit pas, vitesse 3D pour les engins volants.
- 21 modes rangés dans les onglets Roulant, Volant, Nautique et Sport ; allure à pied et à la nage ; distance du trajet et total par mode (hors simulations), 5 unités, alerte de vitesse, plein écran avec miroir pare-brise.
- Carte MapLibre et OpenStreetMap : position, tracé, départ, arrivée choisie ou réelle, distance et cap en ligne droite.
- Position affichée dès l'ouverture, avec la vitesse en direct, sans démarrer de trajet ; message sur la carte si le GPS est refusé ou en attente.
- GPS : recherche par le réseau si les satellites ne répondent pas, reprise si l'autorisation est accordée après coup, tableau « État du GPS » à joindre en capture en cas de panne.
- Mise à jour : la page est revérifiée en ligne à chaque ouverture (avant, une ancienne page pouvait rester en cache et ne plus démarrer).
- Trajets dans IndexedDB : consultation, relecture accélérée, export GPX, CSV et JSON.
- Application installable et utilisable hors ligne (fond de carte excepté), plus une version en un seul fichier HTML.

## Tests

- `npm test` : 43 tests du moteur et du stockage.
- `npm run test:e2e` : 23 parcours dans Chromium, avec GPS et récepteur série simulés et tuiles de carte remplacées.
- **Non vérifié** : GPS réel en déplacement, récepteur USB ou Bluetooth réel, Safari et iPhone.
- **CI** : `.github/workflows/ci.yml`, lancé à chaque push ; résultats dans l'onglet Actions du dépôt.

## Reste à faire

1. Essai réel sur téléphone, à comparer au compteur du véhicule.
2. Audit de sécurité.
3. Panne signalée par Dimitri sur son téléphone le 24/12/2026 : cause non confirmée, capture du tableau « État du GPS » à obtenir. Un fichier HTML ouvert depuis un aperçu de fichiers peut s’afficher en code source.
4. Non prévus dans cette version : itinéraire routier, mesure écran éteint (demanderait une application Android native), téléphone servant de GPS au PC.

## Décisions attendues

- Fusion dans `main`.
- Un gros trafic demanderait un autre fournisseur de tuiles que les serveurs publics d'OpenStreetMap.

## Prochaine action

Ouvrir https://jd-dimitri.github.io/speedometer/ sur le téléphone, rouler en passager et exporter le trajet en JSON pour vérifier la vitesse.

## Mettre à jour l'application en ligne

Construire (`npm run build`), puis copier le contenu de `dist/` à la racine de la branche `gh-pages`, avec un fichier `.nojekyll`. Autorisation de Dimitri requise.

## Avancement

JP 95 %, JPGLOB environ 75 % (estimation).
