-- 01_create_stations_table.sql

CREATE TABLE stations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) UNIQUE NOT NULL,
    province VARCHAR(255),
    city VARCHAR(255),
    road_name VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster lookup by name
CREATE INDEX idx_stations_name ON stations(name);
