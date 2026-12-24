# Consignes pour les assistants

- Lire `docs/PASSATION.md` et la feuille de route du README avant toute modification.
- Travailler sur une branche. Aucun commit, push, fusion dans `main` ni déploiement sans autorisation de Dimitri.
- Interface et documentation interne en français ; unités internes SI (m, s, m/s).
- `src/modules/` ne dépend pas de React. L'état de la mesure vit dans `src/services/session.ts`.
- Une valeur simulée ou relue porte toujours sa mention à l'écran et dans les exports.
- Sans signal, afficher un tiret, jamais la dernière vitesse connue.
- Avant de rendre un travail : `npm test`, `npm run build`, `npm run test:e2e`.
