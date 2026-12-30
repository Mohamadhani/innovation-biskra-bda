-- Corrections (à exécuter après 01, 02, 03). Peut être relancé sans risque.
BEGIN;

-- 1. Numérotation sûre des projets (remplace MAX(id)+1)
CREATE SEQUENCE IF NOT EXISTS project_code_seq;
SELECT setval('project_code_seq',
              GREATEST(COALESCE((SELECT MAX(split_part(project_id, '-', 3)::INT) FROM projects), 0), 1));
ALTER SEQUENCE project_code_seq OWNER TO innovation_app;

-- 2. Le journal d'audit enregistre l'auteur de la décision
CREATE OR REPLACE FUNCTION fn_log_project_status_change()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO audit_logs (project_pk, project_id, actor_id, action, old_status, new_status, details)
        VALUES (NEW.id, NEW.project_id,
                NULLIF(current_setting('app.actor_id', TRUE), '')::INT,
                'STATUS_CHANGE', OLD.status::TEXT, NEW.status::TEXT,
                COALESCE(NEW.rejection_reason, 'Changement d''état du projet'));
    END IF;
    RETURN NEW;
END;
$$;

-- 3. Décision possible uniquement sur un projet SOUMIS ou EN_EVALUATION
CREATE OR REPLACE FUNCTION fn_decide_project(
    p_project_code VARCHAR(30), p_admin_id INTEGER,
    p_decision validation_decision, p_motif TEXT DEFAULT NULL)
RETURNS TABLE (out_project_id VARCHAR(30), out_new_status project_status, out_decided_at TIMESTAMPTZ)
LANGUAGE plpgsql AS $$
DECLARE
    v_pk INTEGER;
    v_old project_status;
    v_new project_status := p_decision::TEXT::project_status;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM users WHERE id = p_admin_id AND role = 'ADMIN' AND is_active) THEN
        RAISE EXCEPTION 'Accès refusé : administrateur actif requis.';
    END IF;

    SELECT id, status INTO v_pk, v_old FROM projects WHERE project_id = p_project_code FOR UPDATE;
    IF v_pk IS NULL THEN
        RAISE EXCEPTION 'Projet introuvable : %', p_project_code;
    END IF;
    IF v_old NOT IN ('SOUMIS', 'EN_EVALUATION') THEN
        RAISE EXCEPTION 'Projet déjà traité ou non soumis (statut %).', v_old;
    END IF;
    IF p_decision = 'REJETE' AND LENGTH(TRIM(COALESCE(p_motif, ''))) < 5 THEN
        RAISE EXCEPTION 'Motif obligatoire (5 caractères minimum).';
    END IF;

    PERFORM set_config('app.actor_id', p_admin_id::TEXT, TRUE);

    INSERT INTO validations (project_pk, admin_id, decision, motif, decided_at)
    VALUES (v_pk, p_admin_id, p_decision, NULLIF(TRIM(p_motif), ''), NOW());

    UPDATE projects
    SET status = v_new,
        rejection_reason = CASE WHEN p_decision = 'REJETE' THEN TRIM(p_motif) END
    WHERE id = v_pk;

    RETURN QUERY SELECT p_project_code, v_new, NOW();
END;
$$;

COMMIT;
