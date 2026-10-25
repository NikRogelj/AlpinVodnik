# Tech Stack

## Kontekst
Razvijamo specializirano spletno aplikacijo za alpiniste in gornike, ki omogoča iskanje gorskih vrhov, pregled tehničnih opisov alpinističnih smeri, podatkov o oceni težavnosti (npr. UIAA), dolžini in karakteristiki vzponov, pregled fotografij sten ter načrtovanje resnejših gorskih tur. Aplikacija je namenjena zahtevnim vzponom, zimskemu in letnemu alpinizmu ter se osredotoča na strukturirane podatke o stenah, smereh in varnostnih napotkih, zato ne vključuje klasičnih sprehajalnih poti ali GPS sledenja.

## Odločitev
Za razvoj aplikacije izbiramo naslednji tehnološki sklad:

### 1.Backend
- **Jezik in ogrodje:** **Python z ogrodjem FastAPI**. Izbran je zaradi izjemne hitrosti izvajanja, avtomatskega generiranja API dokumentacije (Swagger/OpenAPI), preproste validacije podatkov (preko Pydantic) in odlične podpore za asinhrono programiranje.

### 2.Database
- **Relacijska baza:** **PostgreSQL**. Uporablja se za zanesljivo in varno hrambo relacijskih podatkov (uporabniki, gorovja, vrhovi, poti, ocene in načrti pohodov) brez potrebe po kompleksnih prostorskih razširitvah (PostGIS), saj se lokacije in poti obravnavajo opisno.

### 3.Frontend
- **Ogrodje:** **React** (z Vite) za gradnjo odzivne in modularne enostranske aplikacije (SPA).
- **Oblikovanje (Styling):** **Tailwind CSS** za hiter, skladen in sodoben vizualni dizajn ter popolno odzivnost na vseh napravah.

### 4. Infrastruktura in DevOps
- **Upravljanje kode:** Git & GitHub.
