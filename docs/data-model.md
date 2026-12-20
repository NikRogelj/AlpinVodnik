# Data Model

```mermaid
erDiagram
    USERS ||--o{ ROUTES : "ustvaril"
    USERS ||--o{ CONDITION_REPORTS : "objavil"
    USERS ||--o{ USER_FAVORITES : "shrani_opravi"
    
    MOUNTAINS ||--|{ ROUTES : "ima_smeri"
    
    ROUTES ||--o{ ROUTE_IMAGES : "vsebuje_slike"
    ROUTES ||--o| ROUTE_GEAR : "zahteva_opremo"
    ROUTES ||--o{ CONDITION_REPORTS : "ima_porocila"
    ROUTES ||--o{ USER_FAVORITES : "je_priljubljena"

    MOUNTAINS |o--o{ HUTS : "ima_koce_v_blizini"
    HUTS ||--o{ RESERVATIONS : "ima_rezervacije"
    USERS ||--o{ RESERVATIONS : "rezerviral"

    HUTS {
        varchar(255) id PK
        varchar(255) name
        text description
        varchar(150) mountain_group
        varchar(255) mountain_id FK "neobvezno"
        int elevation_m
        float latitude
        float longitude
        text access_description
        int capacity "stevilo lezisc"
        numeric price_per_night "EUR na osebo"
        int open_from_month "NULL = vse leto"
        int open_to_month
        boolean has_food
        boolean has_water
        boolean has_shower
        boolean has_electricity
        boolean has_wifi
        boolean has_winter_room
        boolean accepts_cards
        boolean dogs_allowed
        varchar(50) phone
        varchar(255) email
        varchar(255) website
        timestamp created_at
    }

    RESERVATIONS {
        varchar(255) id PK
        varchar(16) code UK "npr. AV-7K3F9Q"
        varchar(255) hut_id FK "ON DELETE RESTRICT"
        varchar(255) user_id FK "ON DELETE CASCADE"
        date check_in
        date check_out "dan odhoda ni zaseden"
        int guests
        numeric price_per_night "ob rezervaciji"
        numeric total_price
        reservation_status status "confirmed | cancelled"
        varchar(500) note
        timestamp created_at
        timestamp cancelled_at
    }

    USERS {
        varchar(255) id PK
        varchar(50) username UK
        varchar(255) email UK
        varchar(255) password_hash
        user_role role
        timestamp created_at
    }

    MOUNTAINS {
        varchar(255) id PK
        varchar(255) name
        int elevation_m
        varchar(150) mountain_group
        text image_url
        timestamp created_at
    }

    ROUTES {
        varchar(255) id PK
        varchar(255) name
        varchar(255) mountain_id FK
        route_season_type season_type
        varchar(50) technical_difficulty
        varchar(50) winter_grade
        boolean requires_winter_gear
        int route_elevation_gain_m
        int estimated_time_min
        varchar(255) route_description_url
        varchar(255) parking_approach
        float parking_latitude
        float parking_longitude
        int approach_elevation_gain_m
        int approach_estimated_time
        float approach_length_km
        text approach_description
        varchar(255) created_by FK
        timestamp created_at
    }

    ROUTE_IMAGES {
        varchar(255) id PK
        varchar(255) route_id FK
        text image_url
        varchar(255) caption
        int order_number
        timestamp created_at
    }

    ROUTE_GEAR {
        varchar(255) route_id PK, FK
        int rope_length_m "NULL = ni vneseno, 0 = ni potrebna"
        boolean needs_quickdraws
        boolean needs_cams
        boolean needs_nuts
        boolean needs_slings
        boolean needs_pitons
        boolean needs_ice_screws
        boolean needs_crampons_axe
        enum protection "bolted, partial, unprotected"
        varchar(500) note
    }

    CONDITION_REPORTS {
        varchar(255) id PK
        varchar(255) route_id FK
        varchar(255) user_id FK
        text report_text
        boolean has_ice
        boolean has_snow
        timestamp created_at
    }

    USER_FAVORITES {
        varchar(255) user_id PK, FK
        varchar(255) route_id PK, FK
        boolean is_completed
        boolean is_liked
        timestamp created_at
    }
```

## Koče in rezervacije

- Rezervirajo se **ležišča**, ne cela koča. Noč `d` je zasedena, če je `check_in <= d < check_out`.
- Prosta ležišča za noč = `capacity` − vsota `guests` potrjenih rezervacij. Posebne tabele zasedenosti ni.
- Cena = `price_per_night` × število noči × število oseb. Izračuna jo strežnik in jo shrani ob rezervaciji,
  zato poznejša sprememba cene koče potrdila ne spremeni.
- Hkratni rezervaciji iste koče se izvedeta ena za drugo (`SELECT ... FOR UPDATE` na vrstici koče),
  zato zadnjih ležišč ne moreta dobiti dva.
- Omejitve: brez preteklih datumov, največ 14 noči, 10 oseb (in največ kapaciteta), leto dni vnaprej, samo
  v sezoni; isti uporabnik v isti koči nima prekrivajočih se rezervacij.
- Preklic: uporabnik do dneva pred prihodom, admin do odhoda. Preklicana rezervacija ostane v zgodovini.
- Koče z rezervacijami ni mogoče izbrisati (409).

## Oprema smeri

- **Osnovna oprema** (čelada, pas …) je določena z vrsto smeri v strežniški kodi in se ne shranjuje.
- **Oprema za smer** je ena vrstica `route_gear` na smer: dolžina vrvi (`NULL` = ni vneseno,
  `0` = ni potrebna) in da/ne za posamezno opremo za varovanje.
- Ledni vijaki so dovoljeni samo pri zimskem in lednem plezanju; turna smuka ima le dolžino vrvi,
  dereze in cepin ter opombo.
- Ureja jo avtor smeri ali admin. Po vsakem urejanju mora admin smer znova potrditi.
