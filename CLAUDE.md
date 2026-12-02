# Website van Splithood (splithood.com, GitHub Pages)

- Elke pagina en taal heeft een eigen adres (`/functies/`, `/en/features/`, `/de/funktionen/`). De mappen, `index.html`, `404.html`, `sitemap.xml`, `robots.txt`, `llms.txt` en `llms-full.txt` worden gemaakt door `build/build.js`. Pas ze niet met de hand aan.
- Teksten staan in `content.js` (ook titel en omschrijving per pagina, onder `seo`) en `sources.js`. Opmaak staat in `site.js` en `build/template.html`.
- **Na elke wijziging in `content.js`, `sources.js`, `site.js` of `build/template.html`: `node build/build.js`, en zet de gebouwde bestanden in dezelfde commit.** Controleren: `node build/build.js --check`. Zonder dit zien bezoekers de nieuwe tekst wel, maar Google en AI-zoekers de oude.
- Een nieuwe pagina: toevoegen aan `ROUTES` in `site.js` en `build/build.js`, een `seo`-regel per taal in `content.js`, en zo nodig een vertaalde naam in `SLUG` in `site.js`.
- Feiten in `llms.txt` komen uit de Engelse teksten in `content.js` (vragen over prijs, horloge, gegevens en downloaden). Verandert zo'n vraag van titel, kijk dan of `build/build.js` hem nog vindt.
- `9db4d2cfd22187515c3711751fe9e8e9.txt` is de sleutel voor IndexNow (Bing en andere zoekmachines horen zo meteen welke pagina's nieuw zijn). Laten staan. Na een grote wijziging opnieuw melden: POST naar https://api.indexnow.org/indexnow met host, key en urlList uit sitemap.xml.
