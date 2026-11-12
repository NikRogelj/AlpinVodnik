# Data Model

```mermaid
erDiagram
    USERS ||--o{ ROUTES : "ustvaril"
    USERS ||--o{ CONDITION_REPORTS : "objavil"
    USERS ||--o{ USER_FAVORITES : "shrani_opravi"
    
    MOUNTAINS ||--|{ ROUTES : "ima_smeri"
    
    ROUTES ||--o{ ROUTE_IMAGES : "vsebuje_slike"
    ROUTES ||--o{ ROUTE_EQUIPMENT : "zahteva_opremo"
    ROUTES ||--o{ CONDITION_REPORTS : "ima_porocila"
    ROUTES ||--o{ USER_FAVORITES : "je_priljubljena"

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

    ROUTE_EQUIPMENT {
        varchar(255) id PK
        varchar(255) route_id FK
        varchar(100) equipment_name
        boolean is_mandatory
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
