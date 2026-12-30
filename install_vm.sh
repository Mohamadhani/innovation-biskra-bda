#!/usr/bin/env bash
# Installation complète sur Ubuntu 24.04 (VM) : sudo bash install_vm.sh
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Lancez avec sudo."; exit 1; }
. /etc/os-release
[ "$VERSION_ID" = "24.04" ] || { echo "Ubuntu 24.04 requis (trouvé : $VERSION_ID)."; exit 1; }
cd "$(dirname "$(readlink -f "$0")")"
ENVF=/etc/innovation/backend.env

echo "=== 1/6 Paquets ==="
apt-get update
apt-get install -y nginx curl gnupg openssl openjdk-21-jdk maven postgresql
command -v npm >/dev/null || apt-get install -y nodejs npm
if [ ! -x /usr/bin/mongod ]; then
  curl -fsSL https://www.mongodb.org/static/pgp/server-8.0.asc | gpg --dearmor --yes -o /usr/share/keyrings/mongodb-server-8.0.gpg
  echo "deb [ arch=amd64 signed-by=/usr/share/keyrings/mongodb-server-8.0.gpg ] https://repo.mongodb.org/apt/ubuntu noble/mongodb-org/8.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-8.0.list
  apt-get update
  apt-get install -y mongodb-org
fi
systemctl enable --now postgresql mongod
sleep 5

echo "=== 2/6 Compilation ==="
(cd backend && mvn -q package -DskipTests)
(cd frontend && npm ci && npm run build)

echo "=== 3/6 Bases de données (première installation seulement) ==="
if [ ! -f "$ENVF" ]; then
  PG=$(openssl rand -hex 16); MG=$(openssl rand -hex 16); MGA=$(openssl rand -hex 16)
  su postgres -c "psql -v ON_ERROR_STOP=1" <<SQL
CREATE ROLE innovation_app LOGIN PASSWORD '$PG';
CREATE DATABASE innovation OWNER innovation_app;
SQL
  for f in 01_schema 02_views_functions_triggers 03_seed_data 05_corrections; do
    PGPASSWORD=$PG psql -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U innovation_app -d innovation -f db/postgresql/$f.sql
  done
  mongosh --quiet db/mongodb/01_collections_validation_indexes.js
  mongosh --quiet db/mongodb/02_seed_mongo.js
  mongosh --quiet <<JS
db.getSiblingDB('admin').createUser({user:'admin',pwd:'$MGA',roles:['root']});
db.getSiblingDB('innovation').createUser({user:'innovation_app',pwd:'$MG',roles:['readWrite']});
JS
  printf '\nsecurity:\n  authorization: enabled\n' >> /etc/mongod.conf
  systemctl restart mongod
  install -d -m 700 /etc/innovation
  echo "$MGA" > /etc/innovation/mongo_admin_password
  cat > "$ENVF" <<ENV
DB_URL=jdbc:postgresql://127.0.0.1:5432/innovation
DB_USER=innovation_app
DB_PASSWORD=$PG
MONGODB_URI=mongodb://innovation_app:$MG@127.0.0.1:27017/innovation?authSource=innovation
JWT_SECRET=$(openssl rand -hex 48)
ENV
  chmod 600 "$ENVF" /etc/innovation/mongo_admin_password
fi

echo "=== 4/6 Copie vers /opt/innovation ==="
id innovation >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin innovation
systemctl stop innovation-backend innovation-frontend 2>/dev/null || true
rm -rf /opt/innovation
install -d /opt/innovation/backend
cp backend/target/innovation.jar /opt/innovation/backend/
cp -r frontend /opt/innovation/
chown -R innovation:innovation /opt/innovation

echo "=== 5/6 systemd et Nginx ==="
cp deploy/systemd/*.service /etc/systemd/system/
cp deploy/nginx/innovation.conf /etc/nginx/sites-available/innovation
ln -sf /etc/nginx/sites-available/innovation /etc/nginx/sites-enabled/innovation
rm -f /etc/nginx/sites-enabled/default
grep -q innovation.local /etc/hosts || echo "127.0.0.1 innovation.local" >> /etc/hosts
nginx -t
systemctl daemon-reload
systemctl enable innovation-backend innovation-frontend nginx
systemctl restart innovation-backend innovation-frontend nginx

echo "=== 6/6 Vérification ==="
for i in $(seq 1 30); do
  curl -fs http://innovation.local/api/statistics >/dev/null && { echo "OK : ouvrez http://innovation.local"; exit 0; }
  sleep 2
done
echo "L'API ne répond pas. Voir : journalctl -u innovation-backend -n 50"
exit 1
