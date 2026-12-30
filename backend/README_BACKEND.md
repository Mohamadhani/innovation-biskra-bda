# Backend — Spring Boot (Java 21)
**Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)**

## Points clés
- **Double persistance** : `JdbcTemplate` (PostgreSQL : vues `v_dashboard_kpis`, `v_faculty_ranking`, fonction transactionnelle `fn_decide_project`, triggers d'audit) + `Spring Data MongoDB` (`project_technical_specs`, `progress_reports`, pipeline d'agrégation TRL par domaine).
- **Sécurité** : Spring Security stateless (JWT HMAC-SHA256), mots de passe hachés `BCrypt (12)`, contrôle de propriété côté serveur sur chaque projet, routes `/api/admin/**` et `PATCH /api/projects/{id}/status` réservées au rôle `ADMIN`, zéro secret dans Git.
- **Échec partiel maîtrisé** : `POST /api/projects` écrit d'abord dans PostgreSQL avec `mongo_synced = FALSE`, puis synchronise MongoDB et passe `mongo_synced = TRUE`.

## Endpoints principaux
| Méthode | URL | Accès | Rôle |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Création de compte (`BCrypt`) |
| `POST` | `/api/auth/login` | Public | Connexion → JWT |
| `GET` / `PUT` | `/api/auth/me` | Authentifié | Consultation / modification profil |
| `GET` | `/api/statistics` | Public | KPIs, classement, évolution annuelle, TRL MongoDB |
| `GET` | `/api/projects` | Authentifié | Liste filtrée (mes projets ou tous si `ADMIN`) |
| `GET` | `/api/projects/{id}` | Propriétaire / Membre / `ADMIN` | Détails fusionnés SQL + MongoDB |
| `POST` | `/api/projects` | Authentifié | Création projet + sync MongoDB |
| `POST` | `/api/projects/{id}/progress` | Propriétaire / Membre / `ADMIN` | Ajout rapport MongoDB + `%` PostgreSQL |
| `PATCH` | `/api/projects/{id}/status` | `ADMIN` | Valider / Rejeter (motif obligatoire) |
| `GET` | `/api/admin/validations` | `ADMIN` | Historique des décisions |
| `GET` | `/api/admin/audit-logs` | `ADMIN` | Journal d'audit des changements d'état |
| `GET` | `/api/admin/export/csv` | `ADMIN` | Export CSV autorisé |

## Build et lancement (Ubuntu 24.04 LTS)
```bash
cp .env.example .env
# Renseigner DB_PASSWORD, MONGODB_URI et JWT_SECRET (min 32 caractères)
set -a && source .env && set +a

mvn clean package -DskipTests
java -jar target/innovation.jar
```
