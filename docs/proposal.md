# Project Proposal

## Problem
Ljubitelji gora in pohodniki v Sloveniji se prepogosto soočajo s težavo razpršenih, nepreglednih ali zastarelih informacij o planinskih poteh, trenutnih razmerah in zahtevnosti vrhov. Načrtovanje varnega in ustreznega izleta zahteva brskanje po več virih hkrati, kar otežuje orientacijo, povečuje tveganje za izbiro neustrezne poti (glede na fizično pripravljenost ali vreme) ter zmanjšuje varnost v gorah. Aplikacija rešuje ta problem z zbiranjem preverjenih podatkov, opisov poti, zemljevidov in fotografij na enem mestu.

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
| 6 | Kot uporabnik želim rezervirati ležišče v planinski koči neposredno prek aplikacije, zato da mi ni treba klicati oskrbnika. | W | out of scope | #6 |
| 7 | Kot uporabnik želim glasovno GPS navigacijo v živo (turn-by-turn), zato da se na neoznačenih poteh ne izgubim. | W | out of scope | #7 |

### Acceptance criteria (Zgodba 1: Ogled tehničnih podrobnosti)
- **Given** da brskam po seznamu planinskih poti.
- **When** kliknem na specifično pot
- **Then** vidim podrobnosti poti, vključno s tehnično zahtevnostjo, predivdenim časom in seznamom priporočene opreme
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

## Mobile app use case
<!-- What will users do with the mobile app, and why on a phone? -->

## AI features
- **LLM feature:** <!-- e.g. natural-language search → structured filter -->
- **Agent task:** <!-- one sentence, multi-step, uses your API, e.g. "Find … and book it after I confirm" -->

## Plan
| Milestone | Stories / features |
|-----------|--------------------|
| Midterm (week 7) | |
| Final (week 12) | |

## Risks
<!-- What could go wrong, and what will you do about it? -->
