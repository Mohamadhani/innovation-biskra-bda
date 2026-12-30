# Scénario de démonstration locale (10 minutes)
**Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)**

## Avant d'entrer en salle (checklist rapide)
- [ ] `sudo systemctl status nginx postgresql mongod innovation-backend innovation-frontend` → tous `active (running)`.
- [ ] `curl -I http://innovation.local` → HTTP `200`.
- [ ] Onglets ouverts : `http://innovation.local`, terminal `psql`, terminal `mongosh`, Postman/Swagger (optionnel).
- [ ] Un compte `USER` et un compte `ADMIN` créés avec de vrais mots de passe hachés (`BCrypt`).

## Déroulé chronométré (10 min)

| Temps | Action | Ce que le jury doit voir |
|---|---|---|
| **0:00 – 1:30** | Architecture & services | Montrer `systemctl status` et `nginx/innovation.conf` : tout passe par `http://innovation.local` (port 80), ports internes non exposés. |
| **1:30 – 3:00** | Tableau de bord (`/` ) | KPIs, répartition par faculté, TRL par domaine (MongoDB) et classement des facultés (`RANK()`). Insister : **zéro valeur codée en dur**. |
| **3:00 – 4:30** | Parcours Utilisateur | Connexion, création d'un projet (`/projects/new`) → montrer dans `psql` (`mongo_synced = TRUE`) et dans `mongosh` (document créé avec le même `projectId`). |
| **4:30 – 6:00** | Détails & MongoDB | Ouvrir `/projects/PRJ-2026-001` → ajouter un rapport d'avancement → montrer la mise à jour dans MongoDB (`progress_reports`) et `%` dans PostgreSQL. |
| **6:00 – 7:30** | Espace Admin | Connexion `ADMIN` → tenter un rejet sans motif (bloqué) → rejeter avec motif → montrer l'enregistrement automatique dans `audit_logs` (trigger) → **Exporter CSV**. |
| **7:30 – 9:00** | Requêtes BDA | Exécuter `SELECT * FROM v_faculty_ranking;`, `EXPLAIN ANALYZE` et un pipeline MongoDB (`$unwind`/`$group`). |
| **9:00 – 10:00** | Questions individuelles | Chaque membre explique sa partie (voir `Rapport_Conception_Innovation_Biskra.md`). |

## Questions fréquentes du jury
1. **Pourquoi deux bases (PostgreSQL + MongoDB) ?**  
   PostgreSQL garantit ACID, contraintes et jointures structurées ; MongoDB gère les fiches techniques variables par domaine et les rapports évolutifs.
2. **Comment reliez-vous les deux bases ?**  
   Par la clé métier stable `project_id` / `projectId` (`PRJ-2026-XXX`), indexée `UNIQUE` des deux côtés.
3. **Que se passe-t-il si MongoDB tombe lors de la création d'un projet ?**  
   PostgreSQL reste la source de vérité avec `mongo_synced = FALSE` et l'erreur est journalisée pour reprise ultérieure.
4. **Comment évitez-vous les injections SQL/NoSQL ?**  
   Requêtes paramétrées `JdbcTemplate`, `Spring Data MongoDB`, validation DTO `@Valid` et `$jsonSchema` côté MongoDB.
