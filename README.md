# Plateforme universitaire d’innovation – Université de Biskra

Mini-projet de Bases de Données Avancées (2026/2027) : recensement des inventeurs, projets, brevets et startups.

## Architecture

Navigateur → Nginx (80) → Next.js (3000) et API Spring Boot (8000) → PostgreSQL (5432) et MongoDB (27017).

- **Frontend** : Next.js 14, React 18
- **Backend** : Java 21, Spring Boot 3.3, JWT
- **PostgreSQL** : source de vérité (utilisateurs, projets, validations)
- **MongoDB** : fiches techniques et rapports d’avancement, liés par `projectId`

## Installation (Ubuntu 24.04, connexion Internet requise)

Recommandé : VM avec 4 Go de RAM, 25 Go de disque et un processeur compatible AVX.

```bash
HOME :
sudo apt update && sudo apt install -y git
git clone https://github.com/Mohamadhani/innovation-biskra-bda.git
cd innovation-biskra-bda
sudo bash install_vm.sh

DESKTOP :
sudo apt install -y git
cd "$(xdg-user-dir DESKTOP)"
git clone https://github.com/Mohamadhani/innovation-biskra-bda.git
ls innovation-biskra-bda
cd innovation-biskra-bda
sudo bash install_vm.sh
```

Le script installe les paquets, compile le projet, crée les bases avec des données fictives, génère les secrets et configure systemd et Nginx.

Ouvrir ensuite **http://innovation.local** sur la machine qui héberge l’application.

## Compte administrateur

Les comptes fictifs ne permettent pas de se connecter. Créer un compte depuis l’interface, puis :

```bash
sudo -u postgres psql -d innovation -c "UPDATE users SET role='ADMIN' WHERE lower(email)='votre@email.com';"
```

Se déconnecter puis se reconnecter.

## Exploitation

```bash
systemctl status innovation-backend innovation-frontend nginx postgresql mongod
sudo journalctl -u innovation-backend -n 50 --no-pager
sudo systemctl restart innovation-backend innovation-frontend
```

Les secrets sont dans `/etc/innovation/backend.env` (hors Git, lecture réservée à root).

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `backend/` | API REST Spring Boot |
| `frontend/` | Interface Next.js |
| `db/postgresql/` | Schéma, vues, fonction, triggers, données, requêtes avancées |
| `db/mongodb/` | Validation, index, données, agrégations |
| `deploy/` | Configurations Nginx et systemd |
| `docs/`, `Rapport/` | Rapport et présentation |

## Fonctionnalités non encore disponibles

Dépôt de justificatifs, gestion des membres, saisie des brevets et startups depuis l’interface, gestion des comptes par l’administrateur, modification et suppression des projets, filtre par période.
