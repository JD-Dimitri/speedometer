# SPEEDOMETER Vol (V3)

Version distincte de la V1, limitée aux véhicules volants : avion (par défaut), hélicoptère, drone, fusée.
Destinée au simulateur COCKPIT SCHOOL (`JD-Dimitri/cockpit-school`, branche `pro/fondations-pedagogie`).

- Code propre à la V3 : `src/v3/`, `v3/index.html`, `vite.v3.config.ts`. Elle réutilise le moteur et les composants de la V1 sans les modifier, comme la V2.
- `npm run build:v3` produit `dist-v3/index.html` (application en un fichier) et `dist-module/speedometer-vol.js` (module à intégrer, 14 Ko).
- Tests : `src/tests/v3.test.ts` et `e2e/v3.spec.ts` (lancer `npm run build` et `npm run build:v3` avant).

## Intégrer le module

Un script classique, sans dépendance ni requête réseau, qui définit `SPEEDOMETER_VOL`. Mêmes commandes que la V2, avec les grandeurs du vol.

```js
const c = SPEEDOMETER_VOL.monter(element, { appareil: 'avion', nom: 'Airbus A320-200' });
c.mesurer({ t: 12.4, indiquee: 128, sol: 150, mach: 0.45, altitude: 3000, verticale: 5, cap: 90,
            limite: 180, limiteMach: 0.82, survitesse: false, pause: false });
c.bilan();        // { duree, distance, vitesseMax }
c.recommencer({ appareil: 'helicoptere', nom: 'Airbus H125' });
c.demonter();
```

- Tout est en unités SI : secondes de simulation, m/s, mètres, degrés. `limite` aussi est en m/s (la V2 la reçoit en km/h).
- `appareil` : `avion`, `helicoptere`, `drone`, `fusee`. Avion et hélicoptère s'affichent en nœuds, pieds et ft/min ; drone en km/h ; fusée en m/s.
- Une valeur absente ou `null` affiche un tiret. Sans vitesse indiquée, le cadran montre la vitesse sol. Pour une fusée, donner la vitesse totale dans `sol`.
- La distance suit le temps simulé ; un saut de plus de 60 s n'est pas compté. Sans mesure pendant 3 s, un tiret remplace les valeurs, sauf en pause.
- Styles préfixés `sv-`, hors Shadow DOM : le traducteur de COCKPIT SCHOOL ne lit pas l'intérieur d'un Shadow DOM.

## Intégration dans COCKPIT SCHOOL

- `frontend/src/vendor/speedometer-vol.txt` : copie du module construit. `frontend/src/legacy-ext/compteur.ts` : panneau et lecture de `airdata()`, sans calcul de vol.
- « 🧭 Compteur » dans « ☰ Menu ». Test : `python3 tests/e2e_compteur.py` (parties `pc`, `ac0`, `ac1`, `tel`, `en`, à lancer une par une).

## Limites

GPS réel en vol non vérifié. Le GPS donne la vitesse sol, pas la vitesse indiquée. Traductions du panneau non relues.
