// Arranque de Google Reader Revenue Manager (fragmento oficial de Publisher Center).
// Va en archivo aparte porque la CSP de NOTICIASE no admite scripts en línea.
(self.SWG_BASIC = self.SWG_BASIC || []).push(function (basicSubscriptions) {
  basicSubscriptions.init({
    type: "NewsArticle",
    isPartOfType: ["Product"],
    isPartOfProductId: "CAow2Y_PDA:openaccess",
    clientOptions: { theme: "light", lang: "es" },
  });
});
