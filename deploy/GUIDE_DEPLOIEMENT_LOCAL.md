# Guide de déploiement local — Ubuntu 24.04 LTS
**Université de Biskra — Plateforme Universitaire d'Innovation (2026/2027)**

## 1. Préparer le compte de service et les répertoires
```bash
sudo useradd --system --home /opt/innovation --shell /usr/sbin/nologin innovation
sudo mkdir -p /opt/innovation/frontend /opt/innovation/backend /etc/innovation
```

## 2. Copier les secrets du backend (hors Git)
```bash
sudo cp backend/.env.example /etc/innovation/backend.env
sudo nano /etc/innovation/backend.env
# Remplir DB_PASSWORD, MONGODB_URI et JWT_SECRET (openssl rand -base64 48)
sudo chown root:root /etc/innovation/backend.env
sudo chmod 600 /etc/innovation/backend.env
```

## 3. Compiler Backend et Frontend
```bash
# Backend Spring Boot
cd backend
mvn clean package -DskipTests
sudo cp target/innovation.jar /opt/innovation/backend/innovation.jar

# Frontend Next.js
cd ../frontend
npm install
npm run build
sudo cp -r .next public package.json node_modules next.config.mjs /opt/innovation/frontend/

sudo chown -R innovation:innovation /opt/innovation
```

## 4. Activer Nginx
```bash
sudo cp deploy/nginx/innovation.conf /etc/nginx/sites-available/innovation
sudo ln -sf /etc/nginx/sites-available/innovation /etc/nginx/sites-enabled/innovation
sudo nginx -t
sudo systemctl reload nginx

# Ajouter le domaine local
echo "127.0.0.1 innovation.local" | sudo tee -a /etc/hosts
```

## 5. Activer et démarrer les services systemd
```bash
sudo cp deploy/systemd/innovation-frontend.service /etc/systemd/system/
sudo cp deploy/systemd/innovation-backend.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now innovation-backend innovation-frontend
sudo systemctl status innovation-backend innovation-frontend
```

## 6. Vérifications de démonstration (10 min)
```bash
curl -I http://innovation.local
curl -i http://innovation.local/api/statistics
sudo ss -lntp | grep -E '80|3000|8000|5432|27017'
```
En cas d'erreur **502 Bad Gateway**, inspecter :
```bash
sudo journalctl -u innovation-backend -n 50 --no-pager
sudo journalctl -u innovation-frontend -n 50 --no-pager
sudo nginx -t
```
