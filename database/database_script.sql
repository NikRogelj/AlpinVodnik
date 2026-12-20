-- Superseded by Alembic migrations (see alembic/versions/ and README.md ->
-- "Database schema (migrations)"). Kept only as a historical reference for
-- the original schema design; do not run this against a database managed
-- by Alembic, it does not update alembic_version and will drift from it.

DROP DATABASE IF EXISTS projekt_center_db;
CREATE DATABASE projekt_center_db;

-- 1. Uporabniške vloge
CREATE TYPE user_role AS ENUM ('uporabnik', 'admin', 'moderator');

-- 2. Tabela uporabnikov
CREATE TABLE users (
    id VARCHAR(255) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'uporabnik',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabela gora / vrhov
CREATE TABLE mountains (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    elevation_m INT NOT NULL,
    mountain_group VARCHAR(150),
    image_url TEXT,                            -- Povezava do slike, ki predstavlja goro

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Definiramo tip sezone smeri
CREATE TYPE route_season_type AS ENUM ('summer_climbing', 'winter_climbing', 'ice_climbing', 'ski_mountainering');

-- 5. Tabela smeri / pristopov
CREATE TABLE routes (
    id VARCHAR(255) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    mountain_id VARCHAR(255) NOT NULL REFERENCES mountains(id) ON DELETE CASCADE,
    
    -- Sezonska opredelitev smeri
    route_type route_season_type NOT NULL DEFAULT 'summer_climbing',
    
    -- Tehnične ocene glede na vrsto smeri
    climbing_difficulty VARCHAR(50), -- Francoska ocena za letne, UIAA za mešane - obvezno za poletne in mešane
    winter_grade VARCHAR(50),         -- Zimska/ledna/drytooling ocena (npr. 'WI3', 'M4') - obvezno za zimske in mešane
    ice_climbing_grade VARCHAR(50),
    avarge_slope VARCHAR(50),
    max_slope VARCHAR(50),
    ski_grade VARCHAR(50),
    
    -- Ali smer zahteva zimsko opremo (cepine, dereze)
    requires_winter_gear BOOLEAN DEFAULT FALSE,

    -- Ali je smer preverjena/potrjena (npr. s strani moderatorja/admina)
    verified BOOLEAN NOT NULL DEFAULT FALSE,

    -- Ostali parametri...
    route_elevation_gain_m INT NOT NULL,
    estimated_time_min INT NOT NULL,
    route_description_url VARCHAR(255) NOT null,
  
    parking_approach VARCHAR(255),
    parking_latitude DOUBLE PRECISION,
    parking_longitude DOUBLE PRECISION,
    approach_elevation_gain_m INT,
    approach_estimated_time INT,
    approach_length_km DOUBLE PRECISION,
    approach_description TEXT not null,
    
    created_by VARCHAR(255) REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,

    -- Varnostna pravila (Check constraints), ki zagotavljajo pravilnost podatkov:
    CONSTRAINT chk_season_grades CHECK (
        (route_type = 'summer_climbing' AND climbing_difficulty IS NOT NULL) OR
        (route_type = 'winter_climbing' AND winter_grade IS NOT NULL) OR
        (route_type = 'ice_climbing' AND ice_climbing_grade IS NOT NULL) OR
        (route_type = 'ski_mountainering' AND ski_grade IS NOT NULL AND avarge_slope IS NOT NULL AND max_slope IS NOT NULL)
    )
);

-- 6. Tabela slik za smeri
CREATE TABLE route_images (
    id VARCHAR(255) PRIMARY KEY,
    route_id VARCHAR(255) NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,                   -- Povezava do lokacije
    caption VARCHAR(255),                      -- Opis (npr. "Ključni raztečaj", "Skica smeri")
    order_number INT NOT NULL,                 -- Stevilka lokcaije za priakz slik po vrsti  #0 is the main background/showcase/thumbnail image
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tehnična oprema za smer (največ ena vrstica na smer; NULL = ni vneseno)
CREATE TYPE route_protection AS ENUM ('bolted', 'partial', 'unprotected');

CREATE TABLE route_gear (
    route_id VARCHAR(255) PRIMARY KEY REFERENCES routes(id) ON DELETE CASCADE,
    rope_length_m INTEGER,                    -- NULL = ni vneseno, 0 = vrv ni potrebna
    needs_quickdraws BOOLEAN NOT NULL DEFAULT FALSE,
    needs_cams BOOLEAN NOT NULL DEFAULT FALSE,
    needs_nuts BOOLEAN NOT NULL DEFAULT FALSE,
    needs_slings BOOLEAN NOT NULL DEFAULT FALSE,
    needs_pitons BOOLEAN NOT NULL DEFAULT FALSE,
    needs_ice_screws BOOLEAN NOT NULL DEFAULT FALSE,
    needs_crampons_axe BOOLEAN NOT NULL DEFAULT FALSE,
    protection route_protection,
    note VARCHAR(500)
);

-- 8. Tabela poročil o razmerah (popravljeni tuji ključi)
CREATE TABLE condition_reports (
    id VARCHAR(255) PRIMARY KEY,
    route_id VARCHAR(255) NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
    user_id VARCHAR(255) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    report_text TEXT NOT NULL,                -- Vsebina poročila (sneg, led, skala)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 9. Tabela priljubljenih smeri (obstoj vrstice = smer je priljubljena)
CREATE TABLE user_favorites (
    user_id VARCHAR(255) REFERENCES users(id) ON DELETE CASCADE,
    route_id VARCHAR(255) REFERENCES routes(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, route_id)
);

-- Indeksi za filtriranje in povezovanje smeri (JOIN na mountains, lastništvo)
CREATE INDEX idx_routes_mountain ON routes(mountain_id);
CREATE INDEX idx_routes_created_by ON routes(created_by);

-- Indeksi za hitro nalaganje slik smeri (route_id je
-- filter; poleg tega se filtrira/sortira po order_number)
CREATE INDEX idx_route_images_route_order ON route_images(route_id, order_number);

-- Indeksi za poročila o razmerah in priljubljene (route_id/user_id kot tuji
-- ključi z ON DELETE CASCADE oz. SET NULL)
CREATE INDEX idx_condition_reports_route ON condition_reports(route_id, created_at DESC);
CREATE INDEX idx_condition_reports_user ON condition_reports(user_id);
CREATE INDEX idx_user_favorites_route ON user_favorites(route_id);