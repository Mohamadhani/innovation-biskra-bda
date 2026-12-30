-- =============================================================================
-- Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
-- Fichier : 02_views_functions_triggers.sql
-- Description : Vues analytiques, fonction transactionnelle et triggers d'audit
--               (Exigence PDF section 7 : >= 2 vues, >= 1 fonction/procédure,
--                >= 2 triggers).
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. Vues (Views)
-- =============================================================================

-- Vue 1 : Indicateurs globaux du tableau de bord institutionnel (KPIs)
CREATE OR REPLACE VIEW v_dashboard_kpis AS
SELECT
    (SELECT COUNT(*) FROM users WHERE role = 'USER') AS total_inventeurs,
    (SELECT COUNT(*) FROM projects) AS total_projets,
    (SELECT COUNT(*) FROM startups_labels WHERE label_name IS NOT NULL AND TRIM(label_name) <> '') AS total_labels,
    (SELECT COUNT(*) FROM patents WHERE status IN ('DEPOSE', 'EN_EVALUATION', 'DELIVRE')) AS total_brevets_deposes,
    (SELECT COUNT(*) FROM patents WHERE status = 'DELIVRE') AS total_brevets_delivres,
    (SELECT COUNT(*) FROM startups_labels WHERE legal_status IS NOT NULL AND TRIM(legal_status) <> '') AS total_startups,
    (SELECT COUNT(*) FROM projects WHERE status = 'VALIDE') AS projets_valides,
    (SELECT COUNT(*) FROM projects WHERE status = 'EN_EVALUATION') AS projets_en_evaluation,
    (SELECT COUNT(*) FROM projects WHERE status = 'REJETE') AS projets_rejetes;

-- Vue 2 : Classement des facultés avec fonction de fenêtre RANK() et FILTER
CREATE OR REPLACE VIEW v_faculty_ranking AS
SELECT
    RANK() OVER (
        ORDER BY COUNT(DISTINCT p.id) DESC,
                 COUNT(DISTINCT pt.id) DESC,
                 COUNT(DISTINCT sl.id) DESC
    ) AS rang,
    f.id AS faculty_id,
    f.code AS faculty_code,
    f.name AS faculty_name,
    f.short_name,
    COUNT(DISTINCT p.id) AS total_projets,
    COUNT(DISTINCT p.id) FILTER (WHERE p.status = 'VALIDE') AS projets_valides,
    COUNT(DISTINCT pt.id) FILTER (WHERE pt.status IN ('DEPOSE', 'EN_EVALUATION', 'DELIVRE')) AS brevets_deposes,
    COUNT(DISTINCT pt.id) FILTER (WHERE pt.status = 'DELIVRE') AS brevets_delivres,
    COUNT(DISTINCT sl.id) AS total_startups_labels,
    ROUND(
        100.0 * COUNT(DISTINCT p.id) FILTER (WHERE p.status = 'VALIDE')
        / NULLIF(COUNT(DISTINCT p.id), 0),
        1
    ) AS taux_validation_pct
FROM faculties f
LEFT JOIN projects p ON p.faculty_id = f.id
LEFT JOIN patents pt ON pt.project_pk = p.id
LEFT JOIN startups_labels sl ON sl.project_pk = p.id
GROUP BY f.id, f.code, f.name, f.short_name;

-- Vue 3 : Synthèse complète d'un projet (pour listes & export CSV autorisé)
CREATE OR REPLACE VIEW v_project_summary AS
SELECT
    p.project_id,
    p.title,
    p.type,
    p.domain,
    p.status,
    p.progress_percent,
    p.launch_date,
    p.is_confidential,
    u.first_name || ' ' || u.last_name AS porteur_nom,
    u.email AS porteur_email,
    u.status AS porteur_statut,
    f.name AS faculty_name,
    f.short_name AS faculty_short_name,
    COALESCE(sup.first_name || ' ' || sup.last_name, 'Non assigné') AS encadrant_nom,
    COUNT(DISTINCT pm.user_id) AS nb_membres,
    COUNT(DISTINCT pt.id) AS nb_brevets,
    COUNT(DISTINCT sl.id) AS nb_startups_labels
FROM projects p
JOIN users u ON u.id = p.owner_id
JOIN faculties f ON f.id = p.faculty_id
LEFT JOIN users sup ON sup.id = p.supervisor_id
LEFT JOIN project_members pm ON pm.project_pk = p.id
LEFT JOIN patents pt ON pt.project_pk = p.id
LEFT JOIN startups_labels sl ON sl.project_pk = p.id
GROUP BY
    p.project_id, p.title, p.type, p.domain, p.status, p.progress_percent,
    p.launch_date, p.is_confidential, u.first_name, u.last_name, u.email,
    u.status, f.name, f.short_name, sup.first_name, sup.last_name;

-- =============================================================================
-- 2. Triggers
-- =============================================================================

-- Trigger 1 : Mise à jour automatique de la colonne updated_at
CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TRIGGER trg_patents_updated_at
    BEFORE UPDATE ON patents
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TRIGGER trg_startups_updated_at
    BEFORE UPDATE ON startups_labels
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- Trigger 2 : Journalisation automatique de tout changement d'état d'un projet
CREATE OR REPLACE FUNCTION fn_log_project_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO audit_logs (
            project_pk,
            project_id,
            action,
            old_status,
            new_status,
            details
        ) VALUES (
            NEW.id,
            NEW.project_id,
            'STATUS_CHANGE',
            OLD.status::TEXT,
            NEW.status::TEXT,
            COALESCE(NEW.rejection_reason, 'Changement d''état du projet')
        );
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_project_status_audit
    AFTER UPDATE OF status ON projects
    FOR EACH ROW EXECUTE FUNCTION fn_log_project_status_change();

-- =============================================================================
-- 3. Fonction / Procédure stockée : Validation ou rejet administratif atomique
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_decide_project(
    p_project_code VARCHAR(30),
    p_admin_id     INTEGER,
    p_decision     validation_decision,
    p_motif        TEXT DEFAULT NULL
)
RETURNS TABLE (
    out_project_id VARCHAR(30),
    out_new_status project_status,
    out_decided_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_project_pk  INTEGER;
    v_admin_role  user_role;
    v_new_status  project_status;
    v_decided_at  TIMESTAMPTZ := NOW();
BEGIN
    -- Vérification du rôle administrateur
    SELECT role INTO v_admin_role
    FROM users
    WHERE id = p_admin_id AND is_active = TRUE;

    IF v_admin_role IS NULL OR v_admin_role <> 'ADMIN' THEN
        RAISE EXCEPTION 'Accès refusé : l''utilisateur % n''est pas administrateur actif.', p_admin_id;
    END IF;

    -- Récupération du projet avec verrou de ligne (transaction sûre)
    SELECT id INTO v_project_pk
    FROM projects
    WHERE project_id = p_project_code
    FOR UPDATE;

    IF v_project_pk IS NULL THEN
        RAISE EXCEPTION 'Projet introuvable : %', p_project_code;
    END IF;

    -- Motif obligatoire en cas de rejet
    IF p_decision = 'REJETE' AND (p_motif IS NULL OR LENGTH(TRIM(p_motif)) < 5) THEN
        RAISE EXCEPTION 'Un motif d''au moins 5 caractères est obligatoire pour rejeter un projet.';
    END IF;

    v_new_status := CASE
        WHEN p_decision = 'VALIDE' THEN 'VALIDE'::project_status
        ELSE 'REJETE'::project_status
    END;

    -- Enregistrement de la décision
    INSERT INTO validations (project_pk, admin_id, decision, motif, decided_at)
    VALUES (v_project_pk, p_admin_id, p_decision, NULLIF(TRIM(p_motif), ''), v_decided_at);

    -- Mise à jour du projet (déclenche automatiquement trg_projects_updated_at et trg_project_status_audit)
    UPDATE projects
    SET status = v_new_status,
        rejection_reason = CASE WHEN p_decision = 'REJETE' THEN TRIM(p_motif) ELSE NULL END
    WHERE id = v_project_pk;

    -- Retour de confirmation
    RETURN QUERY SELECT p_project_code, v_new_status, v_decided_at;
END;
$$;

COMMIT;
