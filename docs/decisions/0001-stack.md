# ADR 0001: Izbira tehnološkega sklada (Tech Stack)

## Kontekst
Razvijamo spletno aplikacijo za slovenske gornike in pohodnike, ki omogoča iskanje vrhov, pregled opisov planinskih poti, podatkov o zahtevnosti in trajanju vzponov, pregled fotografij ter načrtovanje pohodov. Aplikacija se osredotoča na tekstovne opise, strukturirane podatke in uporabniške vsebine, zato **ne vključuje** interaktivnih zemljevidov ali GPS sledenja.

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
