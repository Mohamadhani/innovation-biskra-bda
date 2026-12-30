-- =============================================================================
-- Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
-- Module : Bases de Données Avancées (Master 1)
-- Fichier : 01_schema.sql
-- Description : Schéma relationnel PostgreSQL avec clés, contraintes,
--               index et types énumérés.
-- =============================================================================

BEGIN;

-- Nettoyage contrôlé (utile en développement uniquement)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS validations CASCADE;
DROP TABLE IF EXISTS startups_labels CASCADE;
DROP TABLE IF EXISTS patents CASCADE;
DROP TABLE IF EXISTS project_members CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS laboratories CASCADE;
DROP TABLE IF EXISTS departments CASCADE;
DROP TABLE IF EXISTS faculties CASCADE;

DROP TYPE IF EXISTS user_role CASCADE;
DROP TYPE IF EXISTS user_status CASCADE;
DROP TYPE IF EXISTS project_type CASCADE;
DROP TYPE IF EXISTS project_status CASCADE;
DROP TYPE IF EXISTS patent_status CASCADE;
DROP TYPE IF EXISTS validation_decision CASCADE;
DROP TYPE IF EXISTS member_role CASCADE;

-- =============================================================================
-- 1. Types énumérés (ENUM)
-- =============================================================================
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');
CREATE TYPE user_status AS ENUM ('ETUDIANT', 'DOCTORANT', 'CHERCHEUR');
CREATE TYPE project_type AS ENUM (
    'INVENTION',
    'PROTOTYPE',
    'BREVET',
    'PROJET_INNOVANT_LABEL',
    'STARTUP'
);
CREATE TYPE project_status AS ENUM (
    'BROUILLON',
    'SOUMIS',
    'EN_EVALUATION',
    'VALIDE',
    'REJETE'
);
CREATE TYPE patent_status AS ENUM (
    'EN_PREPARATION',
    'DEPOSE',
    'EN_EVALUATION',
    'DELIVRE'
);
CREATE TYPE validation_decision AS ENUM ('VALIDE', 'REJETE');
CREATE TYPE member_role AS ENUM ('PORTEUR', 'MEMBRE', 'ENCADRANT', 'INVENTEUR');

-- =============================================================================
-- 2. Référentiels académiques (Facultés, Départements, Laboratoires)
-- =============================================================================
CREATE TABLE faculties (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(20)  NOT NULL UNIQUE,
    name        VARCHAR(180) NOT NULL UNIQUE,
    short_name  VARCHAR(60)  NOT NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE departments (
    id          SERIAL PRIMARY KEY,
    faculty_id  INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
    name        VARCHAR(160) NOT NULL,
    UNIQUE (faculty_id, name)
);

CREATE TABLE laboratories (
    id          SERIAL PRIMARY KEY,
    faculty_id  INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
    code        VARCHAR(30)  NOT NULL UNIQUE,
    name        VARCHAR(200) NOT NULL
);

-- =============================================================================
-- 3. Utilisateurs / Porteurs de projet / Administrateurs
-- =============================================================================
CREATE TABLE users (
    id             SERIAL PRIMARY KEY,
    first_name     VARCHAR(100) NOT NULL,
    last_name      VARCHAR(100) NOT NULL,
    email          VARCHAR(180) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    phone          VARCHAR(30),
    role           user_role    NOT NULL DEFAULT 'USER',
    status         user_status  NOT NULL,
    faculty_id     INTEGER      NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
    department_id  INTEGER      REFERENCES departments(id) ON DELETE SET NULL,
    specialty      VARCHAR(150) NOT NULL,
    level_or_grade VARCHAR(100) NOT NULL,
    laboratory_id  INTEGER      REFERENCES laboratories(id) ON DELETE SET NULL,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_users_email_format CHECK (POSITION('@' IN email) > 1)
);

-- =============================================================================
-- 4. Projets / Inventions
--    Clé métier stable `project_id` (ex: PRJ-2026-001) utilisée comme lien
--    direct vers les documents MongoDB (source de vérité relationnelle).
-- =============================================================================
CREATE TABLE projects (
    id                SERIAL PRIMARY KEY,
    project_id        VARCHAR(30)    NOT NULL UNIQUE,
    owner_id          INTEGER        NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    supervisor_id     INTEGER        REFERENCES users(id) ON DELETE SET NULL,
    faculty_id        INTEGER        NOT NULL REFERENCES faculties(id) ON DELETE RESTRICT,
    title             VARCHAR(250)   NOT NULL,
    description       TEXT           NOT NULL,
    objectives        TEXT           NOT NULL,
    domain            VARCHAR(120)   NOT NULL,
    keywords          TEXT[]         NOT NULL DEFAULT '{}',
    launch_date       DATE           NOT NULL,
    type              project_type   NOT NULL,
    status            project_status NOT NULL DEFAULT 'BROUILLON',
    progress_percent  SMALLINT       NOT NULL DEFAULT 0,
    is_confidential   BOOLEAN        NOT NULL DEFAULT TRUE,
    rejection_reason  TEXT,
    mongo_synced      BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_projects_progress CHECK (progress_percent BETWEEN 0 AND 100),
    CONSTRAINT chk_projects_code_fmt CHECK (project_id ~ '^PRJ-[0-9]{4}-[0-9]{3,}$'),
    CONSTRAINT chk_projects_rejection_reason CHECK (
        (status <> 'REJETE') OR (rejection_reason IS NOT NULL AND LENGTH(TRIM(rejection_reason)) >= 5)
    )
);

-- =============================================================================
-- 5. Équipes projet (Relation N-N Users <-> Projects)
-- =============================================================================
CREATE TABLE project_members (
    project_pk  INTEGER     NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    member_role member_role NOT NULL DEFAULT 'MEMBRE',
    joined_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (project_pk, user_id)
);

-- =============================================================================
-- 6. Brevets
-- =============================================================================
CREATE TABLE patents (
    id                  SERIAL PRIMARY KEY,
    project_pk          INTEGER       NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title               VARCHAR(250)  NOT NULL,
    filing_number       VARCHAR(80)   UNIQUE,
    filing_date         DATE,
    organization        VARCHAR(120)  NOT NULL DEFAULT 'INAPI Algérie',
    inventors_summary   TEXT          NOT NULL,
    status              patent_status NOT NULL DEFAULT 'EN_PREPARATION',
    created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_patents_filing_fields CHECK (
        (status = 'EN_PREPARATION') OR (filing_number IS NOT NULL AND filing_date IS NOT NULL)
    )
);

-- =============================================================================
-- 7. Startups et / ou Labels
-- =============================================================================
CREATE TABLE startups_labels (
    id                   SERIAL PRIMARY KEY,
    project_pk           INTEGER      NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    name                 VARCHAR(180) NOT NULL,
    sector               VARCHAR(120) NOT NULL,
    creation_date        DATE,
    legal_status         VARCHAR(80),
    label_name           VARCHAR(120),
    support_structure    VARCHAR(160) NOT NULL DEFAULT 'Incubateur Université de Biskra',
    products_or_services TEXT,
    partners             TEXT,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    UNIQUE (project_pk, name)
);

-- =============================================================================
-- 8. Validations administratives (Décisions + Motif obligatoire si rejet)
-- =============================================================================
CREATE TABLE validations (
    id          SERIAL PRIMARY KEY,
    project_pk  INTEGER             NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    admin_id    INTEGER             NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    decision    validation_decision NOT NULL,
    motif       TEXT,
    decided_at  TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_validations_motif_on_reject CHECK (
        (decision <> 'REJETE') OR (motif IS NOT NULL AND LENGTH(TRIM(motif)) >= 5)
    )
);

-- =============================================================================
-- 9. Journal d'audit (Historique automatique des changements d'état)
-- =============================================================================
CREATE TABLE audit_logs (
    id          BIGSERIAL PRIMARY KEY,
    project_pk  INTEGER      REFERENCES projects(id) ON DELETE SET NULL,
    project_id  VARCHAR(30),
    actor_id    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    action      VARCHAR(60)  NOT NULL,
    old_status  VARCHAR(40),
    new_status  VARCHAR(40),
    details     TEXT,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 10. Index d'optimisation
-- =============================================================================
CREATE INDEX idx_users_faculty       ON users(faculty_id);
CREATE INDEX idx_users_status_role   ON users(status, role);
CREATE INDEX idx_projects_owner      ON projects(owner_id);
CREATE INDEX idx_projects_faculty    ON projects(faculty_id);
CREATE INDEX idx_projects_status     ON projects(status);
CREATE INDEX idx_projects_domain     ON projects(domain);
CREATE INDEX idx_projects_launch     ON projects(launch_date);
CREATE INDEX idx_projects_type_stat  ON projects(type, status);
CREATE INDEX idx_projects_keywords   ON projects USING GIN(keywords);
CREATE INDEX idx_patents_project     ON patents(project_pk);
CREATE INDEX idx_patents_status      ON patents(status);
CREATE INDEX idx_startups_project    ON startups_labels(project_pk);
CREATE INDEX idx_validations_project ON validations(project_pk);
CREATE INDEX idx_validations_admin   ON validations(admin_id);
CREATE INDEX idx_audit_project_date  ON audit_logs(project_id, created_at DESC);

COMMIT;
