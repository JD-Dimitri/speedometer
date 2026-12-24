# SPEEDOMETER Auto (V2)

Version distincte de la V1, limitée aux véhicules roulants : voiture par défaut, option « Autre véhicule roulant » (moto, vélo, camion, bus, train).
Destinée au VTC Simulator (`JD-Dimitri/vtc-simulator`, branche `develop`).

- Code propre à la V2 : `src/v2/`, `v2/index.html`, `vite.v2.config.ts`. Elle réutilise le moteur et les composants de la V1 sans les modifier.
- `npm run build:v2` produit `dist-v2/index.html` (application en un fichier) et `dist-module/speedometer-vtc.js` (module à intégrer).
- Tests : `src/tests/v2.test.ts` et `e2e/v2.spec.ts` (lancer `npm run build` et `npm run build:v2` avant).

## Intégrer le module

Un script classique, sans dépendance ni requête réseau, qui définit `SPEEDOMETER`. Ses styles sont isolés de la page.

```js
const c = SPEEDOMETER.monter(element, { source: 'simulateur', vehicule: 'voiture' });
c.mesurer({ t: 12.4, vitesse: 13.9, limite: 50, cap: 90, pause: false }); // s, m/s, km/h, degrés
c.bilan();     // { duree, distance, vitesseMax, vitesseMoyenne, accelerationMax, freinageMax } en unités SI
c.demonter();
```

- `source` : `simulateur` (défaut, aucune demande de position), `gps` ou `demo`.
- `vehicule` : `voiture`, `moto`, `velo`, `camion`, `bus`, `train`. `choix: true` affiche le sélecteur.
- `limiter(kmh)` règle l'alerte pour `gps` et `demo` ; `recommencer()` remet le trajet à zéro.
- Sous 240 px de large, seul le cadran est affiché. `--speedometer-cadran` règle sa taille.
- Sans mesure pendant 3 s (6 s en GPS), un tiret remplace la vitesse, sauf en pause.

## Limites

GPS réel en déplacement non vérifié. L'alerte ne connaît pas la limite de la route réelle. Interface en français seulement.
