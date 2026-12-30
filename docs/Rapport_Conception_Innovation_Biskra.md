# Rapport de conception et de réalisation
## Plateforme Universitaire d'Innovation — Université Mohamed Khider de Biskra

**Module :** Bases de Données Avancées (BDA)  
**Niveau :** Master 1 — Année universitaire **2026/2027**  
**Équipe :** *(À compléter : Noms, prénoms et matricules des 2 à 4 membres)*  
**Environnement cible :** Ubuntu 24.04 LTS, Nginx, systemd, Next.js, Spring Boot (Java 21), PostgreSQL, MongoDB

---

## 1. Contexte et objectifs

La plateforme centralise la gestion des étudiants, doctorants et chercheurs développant des inventions, prototypes, brevets ou startups au sein de l'Université de Biskra. Elle répond à quatre objectifs principaux :
1. **Recensement** des porteurs de projet, équipes, encadrants, brevets et startups/labels.
2. **Validation administrative** avec traçabilité complète et motif obligatoire en cas de rejet.
3. **Suivi documentaire** des caractéristiques techniques variables, rapports d'avancement et métadonnées de justificatifs.
4. **Statistiques institutionnelles temps réel** calculées directement depuis PostgreSQL et MongoDB, sans aucune valeur codée en dur.

---

## 2. Architecture technique

L'application repose sur une architecture web moderne déployée en local derrière un reverse proxy **Nginx** :

```text
Navigateur utilisateur
   │
   ▼  http://innovation.local (Port 80)
[ Nginx Reverse Proxy ]
   ├── /      ──► Next.js / React / TypeScript (127.0.0.1:3000)
   └── /api/  ──► Spring Boot / Java 21 REST API (127.0.0.1:8000)
                      ├── PostgreSQL (127.0.0.1:5432) — Données structurées
                      └── MongoDB    (127.0.0.1:27017) — Données documentaires
```

- Aucun port interne (3000, 8000, 5432, 27017) n'est exposé publiquement.
- Le frontend appelle exclusivement des URL relatives **`/api/...`**, évitant tout problème CORS et passant obligatoirement par Nginx.
- Les deux services (`innovation-frontend.service` et `innovation-backend.service`) sont gérés par **systemd** sous un compte système non privilégié (`innovation`).

---

## 3. Choix techniques et répartition des données

| Donnée | Base retenue | Source de vérité | Justification |
|---|---|---|---|
| Facultés, départements, laboratoires | PostgreSQL | PostgreSQL | Référentiels stables avec intégrité référentielle (`FK`). |
| Utilisateurs, rôles (`USER`/`ADMIN`), profils | PostgreSQL | PostgreSQL | Authentification, unicité d'email, sécurité transactionnelle. |
| Projets (`project_id`), équipes, brevets, startups/labels | PostgreSQL | PostgreSQL | Jointures complexes, agrégations SQL (`RANK`, `FILTER`, `HAVING`). |
| Décisions (`validations`) et `audit_logs` | PostgreSQL | PostgreSQL | Audit immuable garanti par triggers et transactions ACID. |
| Fiches techniques variables (`project_technical_specs`) | MongoDB | MongoDB | Attributs hétérogènes (matériel IoT vs logiciel IA), tableaux et sous-documents. |
| Rapports d'avancement (`progress_reports`) | MongoDB | MongoDB | Documents évolutifs et recherche plein texte (`text index`). |
| Métadonnées des justificatifs (`justification_metadata`) | MongoDB | MongoDB | Empreinte `SHA-256`, type MIME et taille (fichiers stockés hors webroot). |

### Intégration des deux bases et gestion des échecs partiels
- **Clé métier stable :** `project_id` (PostgreSQL `VARCHAR(30) UNIQUE`) ↔ `projectId` (MongoDB `string` indexé `UNIQUE` sur `project_technical_specs`), format `^PRJ-[0-9]{4}-[0-9]{3,}$`.
- **Écriture coordonnée (`POST /api/projects`) :**
  1. Insertion dans **PostgreSQL** dans une transaction ACID avec `mongo_synced = FALSE`.
  2. Création du document technique dans **MongoDB**.
  3. Passage à `mongo_synced = TRUE` en cas de succès.
  4. En cas d'indisponibilité MongoDB, l'erreur est journalisée et le projet reste repérable (`mongo_synced = FALSE`) pour reprise ultérieure, évitant les documents orphelins.

---

## 4. Fonctionnalités avancées de bases de données

### 4.1 PostgreSQL (`db/postgresql/`)
- **Contraintes et types :** 7 `ENUM`, clés primaires/étrangères, `CHECK` sur la progression (`0..100`), format `project_id`, motif obligatoire en cas de rejet, et champs de dépôt obligatoires dès qu'un brevet quitte le statut `EN_PREPARATION`.
- **Indexation :** index B-Tree composites (`(type, status)`, `(status, role)`), index sur clés étrangères et index **GIN** sur `keywords` (`TEXT[]`).
- **Vues (3) :**
  - `v_dashboard_kpis` : compteurs globaux en direct.
  - `v_faculty_ranking` : classement des facultés utilisant **`RANK() OVER (...)`** et **`FILTER (WHERE ...)`**.
  - `v_project_summary` : vue de synthèse utilisée par l'export CSV.
- **Fonction transactionnelle :** `fn_decide_project(...)` vérifie le rôle `ADMIN`, verrouille la ligne (`FOR UPDATE`), impose le motif si `REJETE`, insère dans `validations` et met à jour `projects`.
- **Triggers (2 types) :**
  - `trg_*_updated_at` : horodatage automatique de chaque modification.
  - `trg_project_status_audit` : journalisation automatique de tout changement d'état dans `audit_logs`.
- **Analyse de performance :** `EXPLAIN ANALYZE` inclus dans `04_advanced_queries.sql` sur la requête de filtrage administrateur combiné.

### 4.2 MongoDB (`db/mongodb/`)
- **Validation stricte :** `$jsonSchema` (`validationLevel: 'strict'`, `validationAction: 'error'`) sur les 3 collections.
- **Index :** unique sur `projectId` et `storageKey`, composé sur `(domain, trlLevel)`, multikey sur `techStack`/`tags` et index texte sur `progress_reports.summary`.
- **Pipelines d'agrégation (4) :** utilisent `$match`, `$group`, `$project`, `$sort` et `$unwind` (TRL moyen par domaine, top technologies, taux de complétion des jalons, volume des justificatifs).

---

## 5. Sécurité et qualité

| Mesure | Implémentation |
|---|---|
| Mots de passe | Hachage `BCryptPasswordEncoder(12)` (jamais en clair). |
| Authentification | JWT HMAC-SHA256 stateless (`Authorization: Bearer ...`). |
| Contrôle d'accès | Route `/api/admin/**` et `PATCH /api/projects/{id}/status` réservées à `ADMIN` ; vérification propriétaire/membre côté serveur pour chaque projet. |
| Injections SQL / NoSQL | Requêtes paramétrées `JdbcTemplate` et `Spring Data MongoDB` (zéro concaténation). |
| Validation des entrées | DTO Java (`@Valid`, `@NotBlank`, `@Pattern`, `@Min`/`@Max`) + contraintes SQL + `$jsonSchema` MongoDB. |
| Gestion des fichiers | Limite 10 Mo (`spring.servlet.multipart.max-file-size`), liste blanche MIME, empreinte `SHA-256`. |
| Confidentialité | Champ `is_confidential` sur les projets non publiés ; accès restreint. |
| Gestion des secrets | Exclus de Git (`.gitignore`), lus via `/etc/innovation/backend.env` (`chmod 600 root:root`). |
| Gestion d'erreurs | `GlobalExceptionHandler` sans fuite de stacktrace. |

---

## 6. Jeu de données et tests

- **Seed déterministe :** 6 facultés, 12 départements, 6 laboratoires, **100 utilisateurs** (3 admins + 97 porteurs/membres), **50 projets** (`PRJ-2026-001` à `PRJ-2026-050`), 28 brevets, 18 startups/labels, 50 fiches techniques MongoDB, 100 rapports et 50 métadonnées justificatifs.
- **Scénarios de test à vérifier avant la soutenance :**
  1. `GET http://innovation.local/api/statistics` → HTTP `200`, chiffres cohérents avec PostgreSQL et MongoDB.
  2. `GET http://innovation.local/api/projects` sans token → HTTP `401`/`403`.
  3. Création d'un projet par un utilisateur (`POST /api/projects`) → `mongoSynced: true`.
  4. Tentative d'accès au projet d'un autre utilisateur → HTTP `403`.
  5. Rejet d'un projet sans motif par un `ADMIN` → HTTP `400`.
  6. Rejet avec motif valide → mise à jour `projects`, insertion `validations`, entrée automatique dans `audit_logs`.
  7. Export CSV (`GET /api/admin/export/csv`) avec compte `ADMIN` → téléchargement valide.

---

## 7. Répartition des contributions

*(À compléter avant remise avec les noms réels de votre équipe)*

| Membre (Nom & Prénom) | Matricule | Contributions principales |
|---|---|---|
| *(Membre 1)* | *(À remplir)* | Modélisation PostgreSQL, vues, triggers, `EXPLAIN` |
| *(Membre 2)* | *(À remplir)* | Collections MongoDB, `$jsonSchema`, pipelines, seed |
| *(Membre 3)* | *(À remplir)* | Backend Spring Boot, sécurité JWT, API REST, CSV |
| *(Membre 4)* | *(À remplir)* | Frontend Next.js (Stitch), Nginx, systemd, rapport |
