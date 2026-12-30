-- =============================================================================
-- Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)
-- Fichier : 03_seed_data.sql
-- Description : Jeu de données réaliste et déterministe :
--               - 6 Facultés, 12 Départements, 6 Laboratoires
--               - 100 Utilisateurs (3 Admins, 97 Porteurs/Membres/Encadrants)
--               - 50 Projets (PRJ-2026-001 à PRJ-2026-050)
--               - Membres d'équipe, Brevets, Startups/Labels et Validations
-- Note : Les empreintes password_hash ci-dessous sont des hashes bcrypt de
--        démonstration uniquement ; remplacer en production par des comptes
--        créés via Spring Security (BCryptPasswordEncoder).
-- =============================================================================

BEGIN;

-- 1. Facultés (6 facultés de l'Université Mohamed Khider de Biskra)
INSERT INTO faculties (code, name, short_name) VALUES
    ('FST',  'Faculté des Sciences et de la Technologie',          'Sciences & Tech'),
    ('FSE',  'Faculté des Sciences Exactes et des Sciences de la Nature et de la Vie', 'Sc. Exactes & SNV'),
    ('FSEG', 'Faculté des Sciences Économiques, Commerciales et des Sciences de Gestion', 'Sc. Économiques'),
    ('FDSP', 'Faculté de Droit et des Sciences Politiques',        'Droit & Sc. Po'),
    ('FLL',  'Faculté des Lettres et des Langues',                 'Lettres & Langues'),
    ('FSHS', 'Faculté des Sciences Humaines et Sociales',          'Sc. Humaines');

-- 2. Départements (2 par faculté = 12)
INSERT INTO departments (faculty_id, name) VALUES
    (1, 'Génie Électrique'),
    (1, 'Génie Mécanique'),
    (2, 'Informatique'),
    (2, 'Sciences Agronomiques'),
    (3, 'Sciences de Gestion'),
    (3, 'Sciences Économiques'),
    (4, 'Droit Public'),
    (4, 'Sciences Politiques'),
    (5, 'Langue et Littérature Françaises'),
    (5, 'Langue Anglaise'),
    (6, 'Sociologie'),
    (6, 'Sciences de la Communication');

-- 3. Laboratoires (6)
INSERT INTO laboratories (faculty_id, code, name) VALUES
    (1, 'LGEB',  'Laboratoire de Génie Électrique de Biskra'),
    (1, 'LGM',   'Laboratoire de Génie Mécanique'),
    (2, 'LINFI', 'Laboratoire d''Informatique Intelligente'),
    (2, 'LAAS',  'Laboratoire d''Agronomie Saharienne'),
    (3, 'LEF',   'Laboratoire d''Économie et Finance'),
    (4, 'LDD',   'Laboratoire Droit et Développement');

-- 4. Utilisateurs : 3 Administrateurs + 97 Utilisateurs = 100 utilisateurs exacts
INSERT INTO users (
    first_name, last_name, email, password_hash, phone,
    role, status, faculty_id, department_id, specialty, level_or_grade, laboratory_id
) VALUES
    ('Mourad', 'Benali',   'm.benali@univ-biskra.dz',   '$2a$10$demoHashAdmin000000000000000000000000000000000000001', '+213552481930', 'ADMIN', 'CHERCHEUR', 1, 1, 'Systèmes Énergétiques', 'Professeur (Pr.)', 1),
    ('Samir',  'Boudiaf',  's.boudiaf@univ-biskra.dz',  '$2a$10$demoHashAdmin000000000000000000000000000000000000002', '+213551223344', 'ADMIN', 'CHERCHEUR', 2, 3, 'Bases de Données & IA', 'MCA', 3),
    ('Nadia',  'Khelifi',  'n.khelifi@univ-biskra.dz',  '$2a$10$demoHashAdmin000000000000000000000000000000000000003', '+213553112233', 'ADMIN', 'CHERCHEUR', 3, 5, 'Entrepreneuriat', 'MCA', 5);

-- Génération des 97 utilisateurs restants (IDs 4 à 100)
WITH
    first_names AS (
        SELECT ARRAY[
            'Yasmine','Karim','Amira','Anis','Sara','Walid','Lina','Mehdi','Rania','Oussama',
            'Amina','Hichem','Meriem','Billel','Ines','Sofiane','Manel','Riyad','Chaima','Tarek',
            'Nour','Adel','Salma','Fares','Kenza','Nassim','Yousra','Aymen','Imene','Sami'
        ] AS arr
    ),
    last_names AS (
        SELECT ARRAY[
            'Ziani','Rahmani','Belkacem','Mansouri','Khelifa','Toumi','Boudjemaa','Saadi','Guerfi','Hamidi',
            'Benyahia','Chikhi','Mebarki','Djeradi','Haddad','Slimani','Bouzid','Amrani','Benaissa','Kaci',
            'Meziane','Lounis','Khalfallah','Ferhat','Zerrouki','Boussaid','Medjdoub','Kadri','Ait Ali','Brahimi'
        ] AS arr
    ),
    specialties AS (
        SELECT ARRAY[
            'Systèmes Embarqués & IoT','Intelligence Artificielle','Énergies Renouvelables',
            'Agronomie Saharienne','Génie des Matériaux','Cybersécurité',
            'Finance Islamique & FinTech','Droit du Numérique','Traduction Automatique',
            'Communication Digitale'
        ] AS arr
    )
INSERT INTO users (
    first_name, last_name, email, password_hash, phone,
    role, status, faculty_id, department_id, specialty, level_or_grade, laboratory_id
)
SELECT
    fn.arr[1 + ((g * 7) % array_length(fn.arr, 1))],
    ln.arr[1 + ((g * 11) % array_length(ln.arr, 1))],
    LOWER('user' || g || '@univ-biskra.dz'),
    '$2a$10$demoHashUser0000000000000000000000000000000000000000',
    '+2135' || LPAD((50000000 + g * 137)::TEXT, 8, '0'),
    'USER'::user_role,
    CASE
        WHEN g % 5 = 0 THEN 'CHERCHEUR'::user_status
        WHEN g % 3 = 0 THEN 'DOCTORANT'::user_status
        ELSE 'ETUDIANT'::user_status
    END,
    CASE
        WHEN g <= 34 THEN 1
        WHEN g <= 62 THEN 2
        WHEN g <= 78 THEN 3
        WHEN g <= 86 THEN 4
        WHEN g <= 92 THEN 5
        ELSE 6
    END AS fac_id,
    CASE
        WHEN g <= 17 THEN 1
        WHEN g <= 34 THEN 2
        WHEN g <= 48 THEN 3
        WHEN g <= 62 THEN 4
        WHEN g <= 70 THEN 5
        WHEN g <= 78 THEN 6
        WHEN g <= 82 THEN 7
        WHEN g <= 86 THEN 8
        WHEN g <= 89 THEN 9
        WHEN g <= 92 THEN 10
        WHEN g <= 95 THEN 11
        ELSE 12
    END AS dept_id,
    sp.arr[1 + (g % array_length(sp.arr, 1))],
    CASE
        WHEN g % 5 = 0 THEN 'MCB / Chercheur'
        WHEN g % 3 = 0 THEN 'Doctorant LMD (3e année)'
        WHEN g % 2 = 0 THEN 'Master 2'
        ELSE 'Master 1'
    END,
    CASE
        WHEN g <= 34 THEN 1 + (g % 2)
        WHEN g <= 62 THEN 3 + (g % 2)
        WHEN g <= 78 THEN 5
        WHEN g <= 86 THEN 6
        ELSE NULL
    END
FROM generate_series(1, 97) AS g
CROSS JOIN first_names fn
CROSS JOIN last_names ln
CROSS JOIN specialties sp;

-- 5. Projets / Inventions : 50 projets exacts (PRJ-2026-001 à PRJ-2026-050)
WITH
    titles AS (
        SELECT ARRAY[
            'Système intelligent de gestion hydrique pour palmeraies sahariennes par IoT',
            'Dessalement solaire membranaire basse pression pour zones arides',
            'Plateforme IA de diagnostic des maladies du palmier dattier par drone',
            'Béton géopolymère isolant à base de sable des Ziban',
            'Application mobile de télé-suivi glycémique en milieu rural',
            'Micro-onduleur photovoltaïque haut rendement avec refroidissement passif',
            'Bio-fertilisant naturel issu des sous-produits de dattes Deglet Nour',
            'Système de détection précoce des feux de palmeraies par capteurs LoRaWAN',
            'Assistant juridique intelligent pour les contrats de startups algériennes',
            'Plateforme e-learning adaptative pour étudiants malvoyants'
        ] AS arr
    ),
    domains AS (
        SELECT ARRAY[
            'Énergie & Eau',
            'IA & Systèmes',
            'Agronomie Saharienne',
            'Matériaux & Génie',
            'Santé Numérique',
            'FinTech & Économie'
        ] AS arr
    ),
    kw_pool AS (
        SELECT ARRAY[
            ARRAY['IoT','Irrigation','Palmeraie','LoRaWAN','Biskra'],
            ARRAY['Solaire','Membrane','Eau','Dessalement'],
            ARRAY['IA','Drone','Vision','Deglet Nour'],
            ARRAY['Béton','Matériaux','Isolation','Ziban'],
            ARRAY['Santé','Mobile','Télémédecine','Capteurs'],
            ARRAY['FinTech','Blockchain','Startup','Algérie']
        ] AS arr
    )
INSERT INTO projects (
    project_id, owner_id, supervisor_id, faculty_id,
    title, description, objectives, domain, keywords,
    launch_date, type, status, progress_percent,
    is_confidential, rejection_reason, mongo_synced
)
SELECT
    'PRJ-2026-' || LPAD(g::TEXT, 3, '0'),
    3 + g, -- Utilisateurs 4..53 comme porteurs
    CASE WHEN g % 2 = 0 THEN 1 ELSE 2 END,
    CASE
        WHEN g <= 18 THEN 1
        WHEN g <= 32 THEN 2
        WHEN g <= 40 THEN 3
        WHEN g <= 44 THEN 4
        WHEN g <= 47 THEN 5
        ELSE 6
    END,
    t.arr[1 + ((g - 1) % array_length(t.arr, 1))] || ' (V' || ((g - 1) / 10 + 1) || ')',
    'Conception, prototypage et validation expérimentale du projet ' || 'PRJ-2026-' || LPAD(g::TEXT, 3, '0') ||
    ' au sein des laboratoires de l''Université de Biskra pour répondre aux défis régionaux.',
    'Atteindre un niveau TRL 5+, déposer un dossier de valorisation auprès du CATI et préparer le passage en startup labellisée.',
    d.arr[1 + (g % array_length(d.arr, 1))],
    CASE (g % 6)
        WHEN 0 THEN ARRAY['IoT','Irrigation','Palmeraie','LoRaWAN','Biskra']
        WHEN 1 THEN ARRAY['Solaire','Membrane','Eau','Dessalement']
        WHEN 2 THEN ARRAY['IA','Drone','Vision','Deglet Nour']
        WHEN 3 THEN ARRAY['Béton','Matériaux','Isolation','Ziban']
        WHEN 4 THEN ARRAY['Santé','Mobile','Télémédecine','Capteurs']
        ELSE ARRAY['FinTech','Blockchain','Startup','Algérie']
    END,
    (DATE '2022-09-01' + ((g * 29) % 1450))::DATE,
    CASE
        WHEN g % 5 = 0 THEN 'STARTUP'::project_type
        WHEN g % 4 = 0 THEN 'BREVET'::project_type
        WHEN g % 3 = 0 THEN 'PROTOTYPE'::project_type
        WHEN g % 2 = 0 THEN 'PROJET_INNOVANT_LABEL'::project_type
        ELSE 'INVENTION'::project_type
    END,
    CASE
        WHEN g <= 24 THEN 'VALIDE'::project_status
        WHEN g <= 34 THEN 'EN_EVALUATION'::project_status
        WHEN g <= 41 THEN 'SOUMIS'::project_status
        WHEN g <= 46 THEN 'REJETE'::project_status
        ELSE 'BROUILLON'::project_status
    END,
    CASE
        WHEN g <= 24 THEN 75 + (g % 26)
        WHEN g <= 34 THEN 45 + (g % 30)
        WHEN g <= 41 THEN 25 + (g % 20)
        WHEN g <= 46 THEN 15 + (g % 20)
        ELSE 10
    END,
    (g % 3 <> 0),
    CASE
        WHEN g BETWEEN 42 AND 46 THEN 'Dossier incomplet : pièces justificatives techniques manquantes et état de l''art à préciser.'
        ELSE NULL
    END,
    TRUE
FROM generate_series(1, 50) AS g
CROSS JOIN titles t
CROSS JOIN domains d
CROSS JOIN kw_pool k;

-- 6. Membres d'équipe (Porteur + 1 à 2 coéquipiers + Encadrant)
INSERT INTO project_members (project_pk, user_id, member_role)
SELECT p.id, p.owner_id, 'PORTEUR'::member_role
FROM projects p;

INSERT INTO project_members (project_pk, user_id, member_role)
SELECT p.id, 54 + (p.id % 40), 'MEMBRE'::member_role
FROM projects p
ON CONFLICT DO NOTHING;

INSERT INTO project_members (project_pk, user_id, member_role)
SELECT p.id, p.supervisor_id, 'ENCADRANT'::member_role
FROM projects p
WHERE p.supervisor_id IS NOT NULL
ON CONFLICT DO NOTHING;

-- 7. Brevets (28 brevets liés aux projets les plus avancés)
INSERT INTO patents (
    project_pk, title, filing_number, filing_date, organization, inventors_summary, status
)
SELECT
    p.id,
    'Brevet — ' || LEFT(p.title, 180),
    CASE
        WHEN p.id <= 22 THEN 'INAPI-2026-' || LPAD(p.id::TEXT, 4, '0')
        ELSE NULL
    END,
    CASE
        WHEN p.id <= 22 THEN p.launch_date + INTERVAL '120 days'
        ELSE NULL
    END,
    'INAPI Algérie',
    'Équipe ' || p.project_id || ' — Université de Biskra',
    CASE
        WHEN p.id <= 10 THEN 'DELIVRE'::patent_status
        WHEN p.id <= 16 THEN 'EN_EVALUATION'::patent_status
        WHEN p.id <= 22 THEN 'DEPOSE'::patent_status
        ELSE 'EN_PREPARATION'::patent_status
    END
FROM projects p
WHERE p.id <= 28;

-- 8. Startups et / ou Labels (18 entrées)
INSERT INTO startups_labels (
    project_pk, name, sector, creation_date, legal_status,
    label_name, support_structure, products_or_services, partners
)
SELECT
    p.id,
    'ZibanTech ' || p.id,
    p.domain,
    CASE WHEN p.id <= 12 THEN p.launch_date + INTERVAL '210 days' ELSE NULL END,
    CASE WHEN p.id <= 12 THEN 'SARL / Startup' ELSE NULL END,
    CASE WHEN p.id % 2 = 0 THEN 'Label Projet Innovant' ELSE 'Label Startup Algérie' END,
    'Incubateur Université Mohamed Khider de Biskra',
    'Solution technologique et services de maintenance liés à ' || p.project_id,
    'CATI Biskra, ANADE, Partenaires agricoles locaux'
FROM projects p
WHERE p.id <= 18;

-- 9. Historique initial des validations (24 validés + 5 rejetés)
INSERT INTO validations (project_pk, admin_id, decision, motif, decided_at)
SELECT
    p.id,
    CASE WHEN p.id % 2 = 0 THEN 1 ELSE 2 END,
    CASE WHEN p.status = 'VALIDE' THEN 'VALIDE'::validation_decision ELSE 'REJETE'::validation_decision END,
    CASE
        WHEN p.status = 'VALIDE' THEN 'Dossier complet et avis favorable du conseil scientifique.'
        ELSE p.rejection_reason
    END,
    NOW() - ((55 - p.id) || ' days')::INTERVAL
FROM projects p
WHERE p.status IN ('VALIDE', 'REJETE');

COMMIT;
