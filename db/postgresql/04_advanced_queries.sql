-- =============================================================================
-- Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
-- Fichier : 04_advanced_queries.sql
-- Description : Requêtes SQL avancées commentées (GROUP BY, HAVING, FILTER,
--               sous-requêtes, fonctions de fenêtre RANK(), et EXPLAIN ANALYZE).
-- =============================================================================

-- 1. KPIs globaux du tableau de bord (sans aucune valeur codée en dur)
SELECT * FROM v_dashboard_kpis;

-- 2. Classement des facultés par performance (VIEW utilisant RANK() + FILTER)
SELECT * FROM v_faculty_ranking ORDER BY rang ASC;

-- 3. Évolution annuelle des projets et des brevets déposés (GROUP BY + FILTER)
SELECT
    EXTRACT(YEAR FROM p.launch_date)::INT AS annee,
    COUNT(*) AS total_projets,
    COUNT(*) FILTER (WHERE p.status = 'VALIDE') AS projets_valides,
    COUNT(*) FILTER (WHERE p.status = 'REJETE') AS projets_rejetes,
    COUNT(DISTINCT pt.id) FILTER (WHERE pt.status IN ('DEPOSE','EN_EVALUATION','DELIVRE')) AS brevets_deposes
FROM projects p
LEFT JOIN patents pt ON pt.project_pk = p.id
GROUP BY EXTRACT(YEAR FROM p.launch_date)
ORDER BY annee ASC;

-- 4. Domaines les plus actifs ayant au moins 5 projets et un taux de validation > 40%
--    (GROUP BY + HAVING + FILTER)
SELECT
    domain,
    COUNT(*) AS nb_projets,
    COUNT(*) FILTER (WHERE status = 'VALIDE') AS nb_valides,
    ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'VALIDE') / COUNT(*), 1) AS taux_validation_pct
FROM projects
GROUP BY domain
HAVING COUNT(*) >= 5
   AND (100.0 * COUNT(*) FILTER (WHERE status = 'VALIDE') / COUNT(*)) > 40
ORDER BY taux_validation_pct DESC, nb_projets DESC;

-- 5. Sous-requête corrélée : Porteurs ayant plus de projets que la moyenne générale
SELECT
    u.id,
    u.first_name || ' ' || u.last_name AS porteur,
    u.status,
    f.short_name AS faculte,
    (SELECT COUNT(*) FROM projects p2 WHERE p2.owner_id = u.id) AS nb_projets
FROM users u
JOIN faculties f ON f.id = u.faculty_id
WHERE (SELECT COUNT(*) FROM projects p2 WHERE p2.owner_id = u.id) >= (
    SELECT AVG(cnt)
    FROM (SELECT COUNT(*) AS cnt FROM projects GROUP BY owner_id) t
)
ORDER BY nb_projets DESC, porteur ASC;

-- 6. Fonction de fenêtre : Rang de chaque projet par avancement au sein de sa faculté
SELECT
    p.project_id,
    f.short_name AS faculte,
    p.title,
    p.progress_percent,
    RANK() OVER (PARTITION BY p.faculty_id ORDER BY p.progress_percent DESC) AS rang_faculte,
    ROUND(AVG(p.progress_percent) OVER (PARTITION BY p.faculty_id), 1) AS moyenne_faculte
FROM projects p
JOIN faculties f ON f.id = p.faculty_id
ORDER BY f.short_name, rang_faculte;

-- 7. Recherche multi-critères par mot-clé (utilise l'index GIN sur keywords)
SELECT project_id, title, domain, status, keywords
FROM projects
WHERE keywords @> ARRAY['IoT']::TEXT[]
ORDER BY launch_date DESC;

-- 8. Test de la fonction transactionnelle de validation / rejet
--    (Exécuter dans un bloc BEGIN ... ROLLBACK lors d'une démonstration)
/*
BEGIN;
SELECT * FROM fn_decide_project('PRJ-2026-035', 1, 'REJETE', 'Architecture technique insuffisamment détaillée.');
SELECT * FROM audit_logs WHERE project_id = 'PRJ-2026-035' ORDER BY created_at DESC LIMIT 3;
ROLLBACK;
*/

-- 9. Analyse de performance avec EXPLAIN ANALYZE
--    Vérifie l'utilisation des index lors du filtrage administrateur combiné.
EXPLAIN ANALYZE
SELECT p.project_id, p.title, u.last_name, f.short_name, p.status
FROM projects p
JOIN users u ON u.id = p.owner_id
JOIN faculties f ON f.id = p.faculty_id
WHERE p.status = 'EN_EVALUATION'
  AND p.faculty_id = 1
  AND p.launch_date >= DATE '2023-01-01'
ORDER BY p.launch_date DESC;

-- 10. Vérification des comptes exacts (contrôle après seed)
SELECT 'users' AS table_name, COUNT(*) AS row_count FROM users
UNION ALL SELECT 'projects', COUNT(*) FROM projects
UNION ALL SELECT 'patents', COUNT(*) FROM patents
UNION ALL SELECT 'startups_labels', COUNT(*) FROM startups_labels
UNION ALL SELECT 'validations', COUNT(*) FROM validations;
