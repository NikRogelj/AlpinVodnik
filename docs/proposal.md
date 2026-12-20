# Project Proposal

## Problem
Alpinisti, turni smučarji in ljubitelji zahtevnejših gorskih vzponov v Sloveniji se soočajo s pomanjkanjem enotnega, preglednega in sodobnega vira podatkov o alpinističnih in zimskih smereh. Obstoječe informacije o plezalnih smereh, njihovi zahtevnosti, dolžini ter specifičnih zimskih ali letnih razmerah so pogosto razpršine po različnih vodnikih, forumih in osebnih zapisih, kar otežuje pripravo na vzpon.

## Users and roles
| Role | Description | What they can do |
|------|-------------|------------------|
| gost | neregistrirani uporabnik aplikacije | lahko išče in pregleduje seznam težjih pristopov, bere podrobne opise poti ter preverja tehnično zahtevnost in razmere |
| uporabnik | registriran uporabnik aplikacije | poleg pravic gosta lahko dodaja nove pristope, shranjuje poti med priljubljene (za kasnejše načrtovanje tur), beleži lastne opravljene vzpone ter objavlja aktualna poročila o trenutnih razmerah na poteh |

## User stories

Format: *As a <role>, I want <goal>, so that <benefit>.* Priority: **M**ust / **S**hould / **C**ould / **W**on't.
Create a GitHub issue for each story (use the "User story" issue template) and link it here.

| # | Story | Priority | Milestone | Issue |
|---|-------|----------|-----------|-------|
| 1 | Kot gost želim videti tehnične podrobnosti in obvezno opremo za specifično pot, zato da lahko varno ocenim, ali sem nanjo pripravljen. | M | midterm | #1 |
| 2 | Kot gost želim filtrirati poti po tehnični zahtevnosti, zato da vidim samo tiste vzpone, ki ustrezajo mojemu znanju in izkušnjam. | M | midterm | #2 |
| 3 | Kot uporabnik se želim prijaviti v svoj račun, zato da lahko dostopam do prilagojenih funkcij, kot so shranjevanje poti in dodajanje poročil o razmerah | M | midterm | #3 | 
| 4 | Kot uporabnik želim oddati poročilo o trenutnih razmerah na poti (sneg, led, podrta drevesa), zato da so ostali planinci obveščeni o nevarnostih. | M | final | #4|
| 5 | Kot uporabnik želim dodati nov pristop, ki še ne obstaja v bazi, zato da lahko prispevam manjkajoče poti in pomagam graditi celovito bazo za ostale planince. | M | midterm | #5|
| 6 | Kot uporabnik želim rezervirati ležišče v planinski koči neposredno prek aplikacije, zato da mi ni treba klicati oskrbnika. | S | final (mobilna aplikacija) | #6 |
| 7 | Kot uporabnik želim glasovno GPS navigacijo v živo (turn-by-turn), zato da se na neoznačenih poteh ne izgubim. | W | out of scope | #7 |

### Acceptance criteria (Zgodba 1: Ogled tehničnih podrobnosti)
- **Given** da brskam po seznamu planinskih poti.
- **When** kliknem na specifično pot
- **Then** vidim podrobnosti poti, vključno s tehnično zahtevnostjo, predivdenim časom ter osnovno in tehnično opremo za smer
- **Given** da poskušam odpreti stran s podrobnosti poti
- **When** povezava s podatkovno bazo spodleti ali je izbrana pot izbrisana
- **Then** vidim prijazno sporočilo o napaki

### Acceptance criteria (Zgodba 2: Filtriranje po zahtevnosti)
- **Given** da sem na glavni strani za iskanje.
- **When** izberem filter "Zimski vzpon (cepin in dereze)".
- **Then** se seznam posodobi in prikaže samo poti, ki so označene z zahtevo po zimski opremi.
- **Given** da sem na glavni strani za iskanje.
- **When** uporabim kombinacijo filtrov, ki ne vrne nobenega rezultata (npr. "Višinska razlika plezalne smeri 1000m" + "Čas vzpona do 1 ure").
- **Then** vidim sporočilo "Ni najdenih poti za izbrane kriterije." in gumb za ponastavitev filtrov.   

### Acceptance criteria (Zgodba 3: Prijava uporabnika)
- **Given** da sem na zaslonu za prijavo.
- **When** vnesem veljaven e-poštni naslov in geslo ter kliknem "Prijava".
- **Then** sem uspešno prijavljen, preusmerjen na začetni zaslon, moja profilna slika in ime pa sta vidna v navigaciji.
- **Given** da sem na zaslonu za prijavo.
- **When** vnesem napačno geslo.
- **Then** nisem prijavljen in prikaže se mi rdeče opozorilo "Napačno geslo ali elektronski naslov." 

### Acceptance criteria (Zgodba 4: Oddaja poročila o razmerah)
- **Given** da sem prijavljen in se nahajam na strani specifične poti.
- **When** izpolnim besedilo poročila o razmerah in oddam obrazec.
- **Then** se poročilo shrani v bazo in je takoj vidno pod zavihkom "Trenutne razmere" z mojim uporabniškim imenom in časom objave.
- **Given** da sem prijavljen in se nahajam na strani specifične poti.
- **When** poskušam oddati poročilo s praznim besedilnim poljem.
- **Then** oddaja spodleti in prazno polje se obarva rdeče z napako "Opis razmer ne sme biti prazen."

### Acceptance criteria (Zgodba 5: Dodajanje novega pristopa)
- **Given** da sem prijavljen v sistem kot uporabnik in imam odprt obrazec za dodajanje nove poti

- **When** izpolnim vsa obvezna polja (ime poti, izhodišče, tehnična zahtevnost, čas vzpona) in kliknem gumb "Shrani pristop"

- **Then** se nova pot zapiše v podatkovno bazo, na zaslonu se izpiše sporočilo "Pristop je bil uspešno dodan" in preusmerjen sem na stran s podrobnostmi te nove poti

- **Given** da sem prijavljen v sistem in imam odprt obrazec za dodajanje nove poti

- **When** poskušam shraniti pristop, pri čemer sem izpustil eno ali več obveznih polj (npr. nisem izbral tehnične zahtevnosti)

- **Then** se obrazec ne pošlje v bazo, prazna obvezna polja pa se obrobijo rdeče z opozorilom "To polje je obvezno."

### Acceptance criteria (Zgodba 6: Rezervacija ležišča v koči)
- **Given** da sem prijavljen in imam odprto kočo z vsaj enim prostim terminom
- **When** v koledarju izberem dan prihoda in odhoda ter število oseb in potrdim rezervacijo
- **Then** vidim potrdilo s kodo, terminom in skupno ceno, rezervacija pa je vidna na mojem profilu (tudi brez povezave)
- **Given** da za izbrani termin ni dovolj prostih ležišč (ali je koča zaprta)
- **When** poskušam izbrati ta termin
- **Then** ga v koledarju ne morem izbrati, strežnik pa takšno rezervacijo zavrne

## Mobile app use case
Glavna vrednost mobilne aplikacije (React Native) je uporaba na terenu, neposredno pred, med ali takoj po gorski turi.

**Konkreten primer uporabe:**
Alpinist se vrne z vzpona (npr. s Štoržiča ali Kalške gore) in je še vedno na izhodišču, kjer je ravnokar dobil mobilni signal. Odpre aplikacijo in s tremi kliki hitro doda "Poročilo o razmerah". Z mobilnim telefonom neposredno zajame fotografijo morebitnega skalnega podora ali snežišča, aplikacije zabeleži čas, uporabnik pa samo na kratko vpiše "Veliko snega, potrebna zimska oprema". Tako je poročilo takoj na voljo ostalim uporabnikom v bazi, kar na spletni aplikaciji doma za računalnikom ne bi bilo mogoče izvesti s takšno ažurnostjo.

## AI features
- **LLM feature (Strukturiran izhod):** 
Pametno iskanje v naravnem jeziku. Uporabnik v iskalnik napiše: *"Iščem plezalne poti z oceno 5 v Kamniško-Savinjskih Alpah, kjer trenutno ne rabim 12-zobih derez in cepina, do 1000 višinskih metrov."* LLM to nestrukturirano besedilo procesira in zanesljivo pretvori v strukturiran JSON objekt, ki ga razume zaledni sistem (FastAPI): 
  `{"region": "KSA", "type": "plezalna", "difficulty": "5", "max_elevation_gain": 1000, "gear_excluded": ["dereze", "cepin"]}`. Ta JSON se nato uporabi kot filter za poizvedbo v PostgreSQL bazi.
  
- **Agent task (Večstopenjska naloga s potrditvijo):** 
  AI Agent kot osebni asistent za načrtovanje ture.
  1. **Zahteva uporabnika:** Uporabnik agentu napiše: *"Načrtuj mi turo na Mali Oltar za to soboto. Preveri, kakšna oprema je trenutno potrebna."*
  2. **Akcija agenta (Klic API 1):** Agent samostojno naredi `GET` klic na interni API za vrh "Mali Oltar", preveri zadnja poročila o razmerah in seznam priporočene opreme.
  3. **Generiranje predloga in točka potrditve:** Agent uporabniku odgovori: *"Zadnja poročila za Mali Oltar opozarjajo na poledenelost. Priporočena je standardna plezalna oprema. Ali želiš, da to turo skupaj s seznamom opreme shranim v tvoj plan za to soboto?"*
  4. **Potrditev uporabnika:** Uporabnik odgovori: *"Da, shrani."*
  5. **Akcija agenta (Klic API 2):** Agent v imenu uporabnika samodejno izvede `POST /api/planned-tours` zahtevo na FastAPI zaledje ter turo zapiše v bazo.
     
## Plan
| Milestone | Stories / features |
|-----------|--------------------|
| Midterm (week 7) | **Postavitev jedra aplikacije (Core MVP):**<br>- Postavitev podatkovne baze (PostgreSQL) in osnovnega API-ja (FastAPI).<br>- Izdelava spletnega vmesnika v Reactu.<br>- Avtentikacija in prijava uporabnikov (Issue #3).<br>- Iskanje, filtriranje in prikaz tehničnih podrobnosti poti (Issue #1, #2).<br>- Osnovni obrazec za dodajanje novih pristopov v bazo (Issue #5). | |
| Final (week 12) | **Napredne funkcionalnosti in AI:**<br>- Implementacija mobilne aplikacije (React Native) s funkcijo branja GPS lokacije.<br>- Rezervacija ležišč v planinskih kočah s koledarjem prostih terminov in potrdilom (Issue #6).<br>- Razvoj in integracija obrazca za oddajanje poročil o razmerah s terena (Issue #4).<br>- Razvoj LLM pametnega iskanja (strukturiran JSON izhod).<br>- Implementacija AI agenta za načrtovanje tur z zmožnostjo klicanja API orodij in točko potrditve.<br>- Zaključno testiranje in odpravljanje napak. |

## Risks
1. **Natančnost in "halucinacije" LLM modela (Varnostni vidik)**
   * *Tveganje:* AI agent ali LLM model si lahko pri iskanju ali predlaganju ture izmisli podatke ali pa predlaga napačno obvezno opremo (npr. da za zasneženo pot ne priporoči derez in cepina), kar je v gorništvu izjemno nevarno.
   * *Rešitev:* Uporaba striktnega strukturiranega izhoda (OpenAI Structured Outputs / Pydantic) in močnega sistemskega ukaza (System Prompt), ki modelu strogo prepoveduje ugibanje in ga omeji izključno na branje podatkov, ki jih vrne FastAPI zaledje.

2. **Pomanjkanje začetnih podatkov (Cold start problem)**
   * *Tveganje:* Ob vmesnem zagovoru (midterm) bo podatkovna baza morda prazna, kar bo onemogočilo smiselno demonstracijo iskanja, filtriranja po tehnični zahtevnosti in pregledovanja vrhov.
   * *Rešitev:* Še pred začetkom razvoja uporabniškega vmesnika bom napisal skripto (seed script), s katero bom bazo ročno napolnil z vsaj 20-30 dobro dokumentiranimi in znanimi tehničnimi pristopi (npr. Špik, Hajnževo sedlo, Grintovec) z vsemi ustreznimi metapodatki.
