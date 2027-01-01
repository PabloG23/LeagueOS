-- Flyway migration V28: Add league blacklist feature flag and player_league_bans table (without folio)

-- 1. Feature flag in tenant_settings (backward-compatible default FALSE)
ALTER TABLE tenant_settings
    ADD COLUMN IF NOT EXISTS enable_league_blacklist BOOLEAN NOT NULL DEFAULT FALSE;

-- Enable for Liga Municipal de Futbol de Metepec A.C.
UPDATE tenant_settings
SET enable_league_blacklist = TRUE
WHERE tenant_id = 'e39a6b17-5646-452d-929c-ca9a8dc4e44d';

-- 2. League-level blacklist table (cross-team, cross-season, independent of tournament suspensions)
CREATE TABLE IF NOT EXISTS player_league_bans (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id           UUID NOT NULL,

    -- Optional link to current registry (nullable for historical bans)
    player_id           UUID REFERENCES players(id) ON DELETE SET NULL,
    person_id           UUID REFERENCES persons(id) ON DELETE SET NULL,

    -- Snapshot / manual data
    full_name           VARCHAR(200) NOT NULL,
    normalized_name     VARCHAR(200) NOT NULL,
    team_name_snapshot  VARCHAR(150),
    curp                VARCHAR(18),
    source_matchday     VARCHAR(50),

    -- Ban rule
    ban_type            VARCHAR(20) NOT NULL, -- TEMPORARY | PERMANENT | INDEFINITE
    duration_years      INT,
    starts_at           DATE NOT NULL,
    ends_at             DATE,
    reason              TEXT,

    -- Lifecycle / audit
    status              VARCHAR(20) NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | LIFTED
    lifted_at           TIMESTAMP,
    lifted_reason       TEXT,
    created_by          UUID,
    lifted_by           UUID,
    created_at          TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_plb_tenant_status ON player_league_bans(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_plb_tenant_norm_name ON player_league_bans(tenant_id, normalized_name);
CREATE INDEX IF NOT EXISTS idx_plb_tenant_player ON player_league_bans(tenant_id, player_id);
CREATE INDEX IF NOT EXISTS idx_plb_tenant_curp ON player_league_bans(tenant_id, curp);

-- 3. Initial seed for Liga Municipal de Futbol de Metepec A.C. (only if table is empty for this tenant)
INSERT INTO player_league_bans (
    tenant_id, full_name, normalized_name, team_name_snapshot, source_matchday,
    ban_type, duration_years, starts_at, ends_at, reason, status
)
SELECT
    'e39a6b17-5646-452d-929c-ca9a8dc4e44d'::uuid,
    v.full_name, v.normalized_name, v.team_name_snapshot, v.source_matchday,
    v.ban_type, v.duration_years, v.starts_at::date, v.ends_at::date, v.reason, 'ACTIVE'
FROM (VALUES
    ('Julio Taguilan',                  'julio taguilan',                  'Atletico de Madrid', NULL,       'TEMPORARY',  1,    '2026-04-14', '2027-04-14', NULL),
    ('Mario Zonic Hernandez de la Cruz','mario zonic hernandez de la cruz','Inter San Lucas',    NULL,       'PERMANENT',  NULL, '2026-03-28', NULL,         NULL),
    ('Angel Rosano Castillo',           'angel rosano castillo',           'Moctezuma',          NULL,       'TEMPORARY',  3,    '2026-05-28', '2029-05-28', NULL),
    ('Francisco Echegaray',             'francisco echegaray',             'Industria',          NULL,       'TEMPORARY',  2,    '2026-06-16', '2028-06-16', NULL),
    ('Jorge Manuel Gonzalez',           'jorge manuel gonzalez',           'Rosario Sentral',    NULL,       'TEMPORARY',  3,    '2026-06-16', '2029-06-16', NULL),
    ('Jose Luis Morales',               'jose luis morales',               'San Salvador',       'Fecha 18', 'INDEFINITE', NULL, '2026-07-21', NULL,         'Queda suspendido de la liga'),
    ('Juan Carlos Garcia',              'juan carlos garcia',              'San Salvador',       'Fecha 18', 'TEMPORARY',  2,    '2026-07-21', '2028-07-21', NULL),
    ('Alejandro Villanueva',            'alejandro villanueva',            'Ticatkali',          NULL,       'TEMPORARY',  2,    '2026-08-18', '2028-08-18', NULL),
    ('Jorge Antonio Uribe',             'jorge antonio uribe',             'Alemania',           'Fecha 2',  'PERMANENT',  NULL, '2026-08-18', NULL,         NULL),
    ('Raul Ayala',                      'raul ayala',                      'Santos de Brasil',   NULL,       'PERMANENT',  NULL, '2026-08-18', NULL,         'Por agredir al arbitro 3 veces'),
    ('Edgar Romero',                    'edgar romero',                    'Atletico de Madrid', NULL,       'TEMPORARY',  3,    '2026-08-25', '2029-08-25', NULL),
    ('Noe Fernando',                    'noe fernando',                    'Real Madrid',        NULL,       'PERMANENT',  NULL, '2026-09-01', NULL,         NULL),
    ('Hugo Gonzalez',                   'hugo gonzalez',                   'Rosario Sentral',    NULL,       'PERMANENT',  NULL, '2026-09-01', NULL,         NULL),
    ('Jesus Martinez',                  'jesus martinez',                  'Providencia',        NULL,       'PERMANENT',  NULL, '2026-09-08', NULL,         NULL),
    ('Luis R',                          'luis r',                          'Deportivo Mexico',   NULL,       'TEMPORARY',  6,    '2026-10-06', '2032-10-06', 'Folio 050'),
    ('Omar Almazan',                    'omar almazan',                    'Real Madrid',        NULL,       'TEMPORARY',  3,    '2026-10-20', '2029-10-20', NULL),
    ('Oliver Solano',                   'oliver solano',                   'Bvs Real Sociedad',  NULL,       'TEMPORARY',  3,    '2026-11-17', '2029-11-17', NULL)
) AS v(full_name, normalized_name, team_name_snapshot, source_matchday, ban_type, duration_years, starts_at, ends_at, reason)
WHERE NOT EXISTS (
    SELECT 1 FROM player_league_bans WHERE tenant_id = 'e39a6b17-5646-452d-929c-ca9a8dc4e44d'::uuid
);
