# AlpinVodnik - mobilna aplikacija

React Native (Expo SDK 58, TypeScript, Expo Router). Prenos spletnega vmesnika iz `web/` na telefon;
uporablja isti backend (FastAPI) in isto bazo.

## Zasloni

| Zaslon | Pot | Opomba |
|--------|-----|--------|
| Gore (domov) | `(tabs)/index` | seznam gora, dotik odpre goro in njene poti |
| Vse poti | `(tabs)/search` | iskanje, filtri (celozaslonsko okno), neskončno drsenje |
| Koče | `(tabs)/huts` | seznam koč, iskanje, razvrščanje po imenu ali oddaljenosti (GPS) |
| Moje poti | `(tabs)/mine` | preklop med dodanimi (gumb "Uredi") in priljubljenimi potmi |
| Profil | `(tabs)/profile` | **moje rezervacije**, podatki, sprememba gesla, izbris računa, odjava, administracija |
| Koča | `hut/[hutId]` | opis, opremljenost, kontakt, zemljevid, koledar prostih ležišč in rezervacija |
| Potrdilo rezervacije | `reservation/[reservationId]` | koda, termin, cena, preklic; vidno tudi brez povezave |
| Podrobnosti smeri | `route/[routeId]` | galerija, opis, dostop, osnovna in tehnična oprema, všeček, potrditev/brisanje |
| Nova / uredi pot | `route/new`, `route/[routeId]/edit` | slike iz galerije ali kamere, lokacija parkirišča na zemljevidu |
| Prijava / registracija | `login`, `signup` | |
| Administracija | `admin/*` | potrditve poti, poti, gore, koče in njihove rezervacije, uporabniki (samo vloga `admin`) |

Koče nimajo slik. Testne koče (izmišljene cene in kapacitete) vstavi `POST /dev/seed/huts`
(`ENV=dev`); za razliko od `/dev/seed/all` ne prepiše obstoječih gora, smeri in njihovih slik.

## Zagon (razvoj)

Potrebuješ Node.js (LTS) in telefon z aplikacijo **Expo Go** (ali Android emulator).

```powershell
# 1. backend + baza (iz korena repozitorija)
#    a) z Dockerjem:
docker compose up
#    b) brez Dockerja (lokalni PostgreSQL + Python), --host 0.0.0.0 je nujen, da ga doseže telefon:
alembic upgrade head
uvicorn src.main:app --host 0.0.0.0 --port 8000

# 2. testni podatki (ENV=dev): v brskalniku odpri http://localhost:8000/docs in pokliči POST /dev/seed/all

# 3. mobilna aplikacija
cd mobile
npm install
npx expo start
```

Skeniraj QR kodo z Expo Go. Telefon in računalnik morata biti v istem Wi-Fi omrežju.

### Povezava z backendom

Telefon ne more uporabiti `localhost`. Naslova backenda uporabnik v aplikaciji ne more spreminjati;
določi se takole:

1. Spremenljivka `EXPO_PUBLIC_API_URL` (ob zagonu/gradnji). Za APK je nastavljena v `eas.json`
   (profil `preview`). Če se naslov spremeni, je treba APK zgraditi znova.
2. Samodejno: IP računalnika, kjer teče `expo start`, vrata `8000` (Expo Go na pravem telefonu).
3. Android emulator: `http://10.0.2.2:8000`.

Če povezava ne uspe: v Windows požarnem zidu dovoli dohodni promet na vrata 8000 (backend) in 8081 (Expo).
Slike so na backendu shranjene z absolutnimi URL-ji (`MEDIA_BASE_URL`); aplikacija jih samodejno preusmeri na
naslov strežnika, ki ga uporablja, zato `MEDIA_BASE_URL` za mobilno aplikacijo ni treba spreminjati.

Za dostop iz drugega omrežja posreduj vrata 8000 (npr. v VS Code: **Ports → Forward a Port**, vidnost **Public**)
in dobljeni `https://...` naslov vpiši v `eas.json` ali v `EXPO_PUBLIC_API_URL`.

## APK (Android)

```powershell
cd mobile
npx eas-cli@latest login          # brezplačen Expo račun
npx eas-cli@latest build -p android --profile preview
```

Dobiš povezavo do `.apk`. HTTP (brez https) je v aplikaciji dovoljen (`usesCleartextTraffic` v `app.json`),
ker backend na lokalnem računalniku nima certifikata.

## Preverjanje

```powershell
npm run typecheck
npx expo-doctor
```

## Razlike glede na spletni vmesnik

- Navigacija: spodnji zavihki (Gore, Vse poti, Koče, Moje poti, Profil) namesto zgornje vrstice;
  "Dodaj pot" je plavajoči gumb.
- Koče in rezervacije obstajajo samo v mobilni aplikaciji (spletni vmesnik jih nima).
- Zadnje znane rezervacije in uporabnik so shranjeni na telefonu, da je potrdilo vidno brez signala;
  ob odjavi se izbrišejo.
- Filtri so v celozaslonskem oknu; seznam poti se nalaga sproti (neskončno drsenje namesto "Prejšnja/Naslednja").
- Slike: izbira iz galerije ali posnetek s kamero (`expo-image-picker`).
- Lokacija parkirišča: zemljevid (Leaflet/OpenStreetMap v WebView) se odpre v celozaslonskem oknu; potrebuje internet.
- Žeton je v `expo-secure-store` (ne v `localStorage`).
- Pri urejanju poti se celoten opis smeri naloži v obrazec (na webu ga je bilo treba vnesti znova).
