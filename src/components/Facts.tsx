export const Facts = () => (
  <section>
    <h2>Ce qui est réellement mesurable</h2>
    <div className="facts">
      <div><h3>Sur route, sur rail, sur l’eau</h3><p>Le GPS d’un téléphone donne la vitesse par rapport au sol. En tunnel ou en parking couvert, le signal disparaît et le compteur affiche un tiret au lieu d’une ancienne valeur.</p></div>
      <div><h3>En vol</h3><p>La vitesse affichée est celle par rapport au sol, montée ou descente comprise. Ce n’est pas la vitesse air de l’anémomètre : le vent fait la différence. Le Mach est calculé avec l’atmosphère standard.</p></div>
      <div><h3>En fusée</h3><p>Les récepteurs GPS grand public ont un plafond. Exemple, la puce u-blox MAX-M10M : 500 m/s, 80 km d’altitude et 4 g. Au-delà, branchez l’ordinateur de vol en USB ou Bluetooth et envoyez une ligne par mesure :</p><pre>{'{"v":812.5,"alt":20500,"vz":800}'}</pre><p>v et vz en m/s, alt en mètres. Ajoutez lat et lon pour la carte.</p></div>
      <div><h3>Sur PC</h3><p>La plupart des PC n’ont pas de GPS et se situent par Wi-Fi, trop imprécis pour une vitesse. Branchez un récepteur GPS USB ou Bluetooth (trames NMEA), ou utilisez le téléphone.</p></div>
    </div>
    <p className="note">Cet affichage ne remplace pas un instrument homologué. Fixez l’appareil et réglez-le à l’arrêt. Gardez l’écran allumé : le navigateur suspend la mesure en arrière-plan. Vos trajets restent sur cet appareil ; seul le fond de carte est demandé aux serveurs d’OpenStreetMap, qui voient donc la zone affichée.</p>
  </section>
);
