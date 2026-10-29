# Tech Stack

## 1. Domena in arhitekturni kontekst
Razvijamo specializirano spletno platformo, namenjeno alpinistom in zahtevnejšim gornikom. Glavni namen aplikacije je centralizacija strukturiranih podatkov o gorskih vrhovih in tehničnih alpinističnih smereh. Sistem omogoča napredno iskanje, pregled tehničnih opisov, ocen težavnosti (npr. UIAA, francoska lestvica), morfoloških karakteristik vzponov, fotodokumentacije sten in načrtovanje kompleksnih tur.

Arhitektura je načrtovana za obravnavo zahtevnih poletnih in zimskih vzponov ter vodenje varnostnih napotkov. Projekt zavestno izključuje klasične sprehajalne poti in funkcionalnosti neprekinjenega GPS sledenja, s čimer ohranja strikten fokus na visoki kakovosti tehničnih deskriptivnih podatkov.

## 2. Izbrana tehnološka arhitektura
Za zagotavljanje visoke odzivnosti, varnosti in razširljivosti sistema smo izbrali sodoben tehnološki sklad, ki temelji na preverjenih industrijskih standardih.

### 2.1 Zaledni sistem (Backend)
- **Tehnologiji:** Python z ogrodjem FastAPI

- **Utemeljitev arhitekture:** FastAPI je bil izbran zaradi izjemne hitrosti izvajanja (vgrajena asinhrona podpora) in striktne tipizacije. Uporaba validacijske knjižnice Pydantic zagotavlja robustno preverjanje in serializacijo vhodnih ter izhodnih podatkov pri REST API klicih. Avtomatsko generiranje interaktivne OpenAPI (Swagger) dokumentacije bistveno pohitri, poenostavi in standardizira integracijo z uporabniškim vmesnikom.

### 2.2 Podatkovni sloj (Database)
- **Tehnologija:** PostgreSQL

- **Utemeljitev arhitekture:** Izbrana je kot primarna podatkovna baza zaradi popolne ACID skladnosti, zanesljivosti in zmogljivosti pri kompleksnih relacijskih poizvedbah. Shema je optimizirana za relacijsko hrambo medsebojno povezanih entitet (uporabniški profili, gorovja, stene, smeri in ocene). V trenutni fazi sistem sloni na strukturiranih opisnih lokacijskih podatkih, zato uporaba prostorskih razširitev ne obremenjuje sistema, sama baza pa ponuja enostavno nadgradnjo (npr. s PostGIS) za morebitne prihodnje potrebe.

### 2.3 Uporabniški vmesnik (Frontend)
- **Tehnologiji:** React (podprt z Vite) in Tailwind CSS

- **Utemeljitev arhitekture:** Za razvoj hitre in odzivne enostranske aplikacije (SPA) se uporablja reaktivna komponentna arhitektura React. Kot graditelj (bundler) je uporabljen Vite, ki drastično skrajša čas prevajanja in ponuja odlično razvojno izkušnjo (HMR). Za vizualno plast se uporablja pristop "utility-first" s Tailwind CSS, ki omogoča hiter razvoj prilagodljivega (responsive), sodobnega in oblikovno konsistentnega vmesnika, brez ustvarjanja presežne ter težko vzdrževane CSS kode.

### 2.4 DevOps in upravljanje izvorne kode
- **Tehnologija:** Git in GitHub

- **Utemeljitev arhitekture:** Za distribuirano verzicioniranje kode in projektno sodelovanje se uporablja platforma GitHub. Ta služi kot osrednji repozitorij, omogoča strukturirano pregledovanje kode (Pull Requests) in predstavlja zanesljivo osnovo za potencialno vpeljavo CI/CD cevovodov (avtomatizirano testiranje in produkcijsko nameščanje) v nadaljnjih fazah življenjskega cikla aplikacije.
