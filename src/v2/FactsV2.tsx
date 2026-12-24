export const FactsV2 = () => (
  <section>
    <h2>Ce qui est réellement mesurable</h2>
    <div className="facts">
      <div><h3>Sur la route</h3><p>Le GPS d’un téléphone donne la vitesse par rapport au sol. Le compteur du véhicule affiche en général un peu plus. En tunnel ou en parking couvert, le signal disparaît et un tiret remplace la vitesse.</p></div>
      <div><h3>L’alerte de vitesse</h3><p>Vous choisissez la valeur. L’application ne connaît pas la limite de la route où vous roulez : seuls les panneaux font foi.</p></div>
      <div><h3>Dans le VTC Simulator</h3><p>La vitesse et la limite viennent du simulateur, sans GPS. Elles sont signalées comme simulées.</p></div>
    </div>
    <p className="note">Cet affichage ne remplace pas un instrument homologué. Fixez l’appareil et réglez-le à l’arrêt. Gardez l’écran allumé : le navigateur suspend la mesure en arrière-plan. Vos trajets restent sur cet appareil ; seul le fond de carte est demandé aux serveurs d’OpenStreetMap, qui voient donc la zone affichée.</p>
  </section>
);
