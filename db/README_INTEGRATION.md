# Intégration PostgreSQL + MongoDB (`db/`)
**Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)**

## 1. Répartition des données et Source de Vérité

| Donnée | Base | Justification |
|---|---|---|
| Utilisateurs, facultés, départements, laboratoires | **PostgreSQL** | Données fortement structurées avec contraintes d'intégrité référentielle. |
| Projets (`project_id`, titre, statut, porteur, encadrant) | **PostgreSQL** | Transactions ACID, validations administratives, droits d'accès et jointures. |
| Équipes (`project_members`), brevets, startups/labels | **PostgreSQL** | Relations N-N et 1-N strictes, agrégations SQL (`RANK`, `FILTER`, `HAVING`). |
| Décisions (`validations`) et historique (`audit_logs`) | **PostgreSQL** | Traçabilité obligatoire, triggers automatiques d'audit et horodatage. |
| Caractéristiques techniques variables (`project_technical_specs`) | **MongoDB** | Attributs hétérogènes selon le domaine (matériel/IoT vs logiciel/IA), tableaux et sous-documents. |
| Rapports d'avancement (`progress_reports`) | **MongoDB** | Contenu évolutif, recherche plein texte et pipelines `$unwind` / `$group`. |
| Métadonnées des justificatifs (`justification_metadata`) | **MongoDB** | Évolution flexible des catégories/empreintes SHA-256 (les fichiers binaires restent sur disque sécurisé). |

## 2. Lien stable et contrôle de cohérence
- Clé métier partagée : **`project_id`** (PostgreSQL `VARCHAR(30) UNIQUE`) ↔ **`projectId`** (MongoDB `string` indexé `UNIQUE` sur `project_technical_specs`).
- Format imposé des deux côtés : `^PRJ-[0-9]{4}-[0-9]{3,}$`.
- Aucune duplication non maîtrisée : le titre, le statut, la faculté et les droits restent exclusivement dans PostgreSQL.

## 3. Gestion des échecs partiels (Spring Boot)
Lors de la création d'un projet (`POST /api/projects`) :
1. Insertion du projet dans **PostgreSQL** avec `mongo_synced = FALSE` (dans une transaction ACID).
2. Création du document correspondant dans **MongoDB** (`project_technical_specs`).
3. Si MongoDB réussit → mise à jour `mongo_synced = TRUE` dans PostgreSQL.
4. Si MongoDB échoue → le projet reste traçable avec `mongo_synced = FALSE` et l'erreur est journalisée (permet une reprise ou un rollback applicatif propre, sans document orphelin).

## 4. Commandes d'exécution sous Ubuntu 24.04 LTS

### PostgreSQL
```bash
sudo -u postgres psql -c "CREATE ROLE innovation_app LOGIN PASSWORD 'CHANGE_ME';"
sudo -u postgres psql -c "CREATE DATABASE innovation OWNER innovation_app;"

psql -U innovation_app -d innovation -h 127.0.0.1 -f db/postgresql/01_schema.sql
psql -U innovation_app -d innovation -h 127.0.0.1 -f db/postgresql/02_views_functions_triggers.sql
psql -U innovation_app -d innovation -h 127.0.0.1 -f db/postgresql/03_seed_data.sql
psql -U innovation_app -d innovation -h 127.0.0.1 -f db/postgresql/04_advanced_queries.sql
```

### MongoDB
```bash
mongosh "mongodb://innovation_app:CHANGE_ME@127.0.0.1:27017/innovation?authSource=innovation" db/mongodb/01_collections_validation_indexes.js
mongosh "mongodb://innovation_app:CHANGE_ME@127.0.0.1:27017/innovation?authSource=innovation" db/mongodb/02_seed_mongo.js
mongosh "mongodb://innovation_app:CHANGE_ME@127.0.0.1:27017/innovation?authSource=innovation" db/mongodb/03_aggregations_and_crud.js
```
