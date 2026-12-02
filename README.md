# SiivousJohto — Päivittäisen työnjohdon minidemo

**Kokeile livenä selaimessa:** https://siivousminidemo.onrender.com/ (ei vaadi kirjautumista)

Selaimessa kokeiltava **React + Vite + TypeScript** -minidemo siivousyrityksen päivittäisen työnjohdon ja poikkeustilanteiden hallintaan.

Kaikki sovelluksessa näkyvät kohteet, siivoojat ja yhteystiedot ovat täysin kuvitteellisia. Muutokset tallentuvat paikallisesti selaimen `localStorage`-muistiin, ja alkuperäisen demotilan voi palauttaa milloin tahansa yläpalkin **Palauta demo** -painikkeella.

---

## Ratkaistu ongelma

Siivousyrityksen työnjohtajan aamu ja työpäivä keskeytyvät usein äkillisiin poikkeamiin: työntekijä sairastuu, kulkutunniste ei toimi kohteessa tai asiakas tilaa pikaisen lisäsiivouksen. Perinteisissä taulukoissa päällekkäisyyksien, vaadittujen pätevyyksien (esim. *Sairaalasiivous*, *Avainkohde*, *Ajokortti*) ja tuntitasapainon tarkistaminen käsin on hidasta ja virhealtista.

Minidemo ratkaisee tämän tarjoamalla yhden selkeän näkymän:
1. **Päivän työvuorojen hallinta (päätyönkulku):**
   - Tilannekuva ja tunnusluvut (avoimet vuorot, käynnissä olevat, valmiit, poikkeamat).
   - Vuorojen suodatus tilan, alueen ja hakusanan mukaan.
   - Vuorojen tilan päivitys (*Suunniteltu* → *Käynnissä* → *Valmis*) sekä uusien lisätilausten/vuorojen luonti (**Lisää vuoro**).
2. **Poikkeustilanteiden käsittely:**
   - **Äkillinen sairauspoissaolo:** Yhden klikkauksen sairauspoissaolokirjaus vapauttaa kyseisen siivoojan tekemättömät vuorot automaattisesti *Avoin — Sijainen puuttuu* -tilaan ja luo niistä korkean prioriteetin poikkeaman.
   - **Älykäs sijaisenhaku (`rankSubstituteCandidates`):** Järjestää tiimin jäsenet automaattisesti saatavuuden (ei päällekkäisiä vuoroja), vaadittujen pätevyyksien, kotialueen ja jäljellä olevien viikkotuntien perusteella, estäen samalla vahingossa tapahtuvat tuplabuukkaukset.
   - **Kohdepoikkeamat:** Avain-, laite-, myöhästymis- ja laatupoikkeamien kirjaus sekä kuittaaminen ratkaistuksi, täydellä tapahtumalokilla.

---

## Käynnistysohje

Vaatimukset: Node.js (suositus v20+) ja npm.

```bash
# 1. Asenna riippuvuudet
npm install

# 2. Käynnistä kehityspalvelin
npm run dev
```

Avaa selaimessa terminaalin tulostama osoite (tyypillisesti `http://localhost:5173`). Erillistä kirjautumista tai taustapalvelinta ei tarvita.

### Testaus ja tuotantopaketti

```bash
# Aja yksikkötestit (Vitest)
npm test

# Aja linteri (oxlint)
npm run lint

# Käännä tuotantoversio (TypeScript + Vite)
npm run build
```

---

## Keskeiset tekniset valinnat

- **React + Vite + TypeScript:** Nopea kehitys- ja käännössykli sekä vahva tyypitys (`src/types/cleaning.ts`) vuoro-, pätevyys- ja poikkeamatiedoille.
- **Puhdas liiketoimintalogiikka (`src/utils/shiftLogic.ts`):** Aikavälien päällekkäisyystarkistus, sijaiskandidaattien pisteytys ja tunnuslukujen laskenta on eriytetty UI-komponenteista puhtaisiin funktioihin, mikä tekee niistä helposti testattavia (`src/utils/shiftLogic.test.ts`).
- **Paikallinen demotila (`localStorage`):** Mahdollistaa täysin itsenäisen kokeilun ilman tietokantaa tai ulkoisia integraatioita.

## Keskeneräiset asiat ja jatkokehitysideat

- **Backend-integraatio & monikäyttäjätila:** Demo toimii selaimen paikallisessa muistissa; tuotantokäytössä tila ja tapahtumaloki tallennettaisiin palvelimelle.
- **Mobiilinäkymä siivoojalle:** Erillinen työntekijänäkymä omien vuorojen kuittaukseen ja poikkeamien lähettämiseen puhelimella.
- **Monipäiväinen viikkonäkymä:** Nyt fokus on yhden työpäivän operatiivisessa työnjohdossa; luonteva jatko olisi viikkokalenteri ja työehtosopimuksen lepoaikatarkistukset.
