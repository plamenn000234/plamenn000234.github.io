  // a reader in the US: an American browser in an American time zone; both, so a cook in Spain with an English phone keeps the grams
  function isUS() {
    var z = ""; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
    return /-US$/i.test(navigator.language || "") && !/bot|crawl|spider|lighthouse/i.test(navigator.userAgent) && /^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|North_Dakota|Juneau|Sitka|Nome|Adak|Menominee|Metlakatla|Yakutat)|Pacific\/Honolulu)/.test(z);
  }
