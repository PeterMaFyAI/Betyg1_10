# Betygssimulator (statisk webbapp)

En offline-vänlig simulator för att testa ett nytt betygssystem på grupp- och elevnivå. Appen körs i webbläsaren utan externa bibliotek och kan hostas direkt på GitHub Pages.

**Disclaimer:** Simulator, ej juridiskt bindande. Verkliga detaljer kan komma från förordning/föreskrifter.

## Funktioner

- Ämnen, elever och betyg (1–10) per ämne.
- Nationella prov (1–10) per ämne och elevens provgenomsnitt.
- Kalibrering på gruppnivå: nivåjustering eller nivå + spridning (percentilmatchning).
- Meritvärde enligt valfri viktning (default 70/30) mellan kalibrerat betygsvärde och provgenomsnitt.
- Export till CSV eller tab-separerad tabell.
- Enkla visualiseringar (histogram + scatterplot) med canvas.

## Kör lokalt

1. Klona eller ladda ner projektet.
2. Öppna `index.html` i en webbläsare.
3. Appen fungerar helt offline.

Tips: Om du vill köra via en lokal server (valfritt):

```bash
python -m http.server 8000
```

## Publicera på GitHub Pages

1. Lägg filerna i en GitHub-repo.
2. Gå till **Settings → Pages**.
3. Välj **Deploy from a branch** och sätt `main` + root (`/`).
4. Spara – din sida publiceras med en URL från GitHub Pages.

## Kalibreringsmetoder (förklarat för lärare)

### 1) Endast nivå (linjär justering)
Vi justerar betygsfördelningen så att gruppens genomsnitt blir samma som provens genomsnitt. Det innebär att alla elevers råa betygsvärden flyttas upp eller ner med samma antal steg.

### 2) Nivå + spridning (percentilmatchning)
Vi matchar elevens placering i betygsfördelningen mot samma placering i provfördelningen. En elev som ligger i övre 20% i betyg hamnar på motsvarande nivå i provresultaten. Det gör att både nivå och spridning blir mer lik provens fördelning.

## Viktning av meritvärde

Meritvärde beräknas som:

```
meritvärde = (vikt_betyg * kalibrerat_betygsvärde) + (vikt_prov * provgenomsnitt)
```

Alla sammanfattande värden klipps till skalan 1–10.

## Tekniska noter

- Inga externa bibliotek.
- All logik finns i `app.js`.
- TODO-kommentarer markerar platser där regler kan uppdateras när föreskrifter är kända.
