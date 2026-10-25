# ADR 0001: Izbira tehnološkega sklada (Tech Stack)

## Status
Potrjeno / V veljavi

## Kontekst
Razvijamo spletno aplikacijo za slovenske gornike in pohodnike, ki omogoča iskanje vrhov, pregled poti, interaktivne zemljevide, načrtovanje pohodov in shranjevanje uporabniških podatkov (fotografije, beleženje tur). Sistem zahteva učinkovito obdelavo geografskih podatkov (koordinate poti, meje gorovij, lokacije vrhov) in odziven uporabniški vmesnik.

## Odločitev
Za razvoj aplikacije izzivov primerno izbiramo naslednji tehnološki sklad:

### 1. Zaledni del (Backend)
- **Jezik / Okvir (Framework):** Node.js z ogrodjem **Express.js** (ali Python z ogrodjem **FastAPI** – izbira glede na obstoječ ekosistem, tukaj privzamemo Node.js/TypeScript ali FastAPI zaradi odlične podpore za geoprostorske poizvedbe). Naj bo **FastAPI (Python)** ali **Node.js (TypeScript)**. V tem dokumentu definiramo **Node.js + TypeScript** za enotnost s spletnim vmesnikom ali **Python + FastAPI** zaradi napredne obdelave podatkov. Izberimo **Node.js (TypeScript)** za hiter razvoj API-jev.
- **Podatkovna baza:** **PostgreSQL z razširitvijo PostGIS**. Ključna izbira za shranjevanje geografskih točk (vrhovi, izhodišča), linij (planinske poti) in poligonov (gorovja, območja).

### 2. Čelni del (Frontend)
- **Ogrodje:** **React** (z Vite) ali **Next.js** (zaradi SEO optimizacije opisov vrhov in poti).
- **Styling:** **Tailwind CSS** za hiter, odziven in sodoben vizualni dizajn.
- **Zemljevidi in GIS:** **Leaflet.js** (ali Mapbox GL JS) z integracijo OpenStreetMap / slovenske planinske kartografije za prikaz poti in vrhov.

### 3. Infrastruktura in DevOps
- **Upravljanje kode:** Git & GitHub.
- **Zasloni in gostovanje:** Vercel (Frontend), Render ali Railway (Backend), Supabase / Managed PostgreSQL (Podatkovna baza s PostGIS).

## Posledice
- **Prednosti:** PostGIS omogoča izjemno hitro računanje razdalj, bližnjih vrhov in tras. TypeScript zagotavlja tipsko varnost na celotnem skladu.
- **Slabosti:** Potrebno je predznanje dela s prostorskimi podatki (GeoJSON, koordinatni sistemi kot WGS84 / EPSG:4326).
