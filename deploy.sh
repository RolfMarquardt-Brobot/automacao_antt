#!/bin/bash
# Deploy do backend Monitor SNE para o servidor
# Uso: ./deploy.sh

set -e

SERVER_IP="200.79.190.236"
SERVER_USER="ubuntu"
SERVER_PASS="G@lass1#ubuntu"
REMOTE_DIR="~/monitor-sne"

echo "🚀 Iniciando deploy do backend Monitor SNE..."

# Sync backend files
echo "📦 Enviando arquivos..."
sshpass -p "$SERVER_PASS" rsync -avz --exclude node_modules --exclude '*.db' --exclude .env \
  backend/ "$SERVER_USER@$SERVER_IP:$REMOTE_DIR/"

# Copy .env if it doesn't exist remotely
sshpass -p "$SERVER_PASS" ssh "$SERVER_USER@$SERVER_IP" "test -f $REMOTE_DIR/.env || echo 'CRIANDO .env...'"
sshpass -p "$SERVER_PASS" scp backend/.env "$SERVER_USER@$SERVER_IP:$REMOTE_DIR/.env" 2>/dev/null || true

# Install deps and restart
echo "📥 Instalando dependências e reiniciando..."
sshpass -p "$SERVER_PASS" ssh "$SERVER_USER@$SERVER_IP" << 'ENDSSH'
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
nvm use 20 2>/dev/null || true

cd ~/monitor-sne
npm install --production

# Restart with PM2
if command -v pm2 &> /dev/null; then
  pm2 delete monitor-sne 2>/dev/null || true
  pm2 start src/server.js --name monitor-sne
  pm2 save
  echo "✅ PM2: monitor-sne reiniciado"
else
  echo "⚠️ PM2 não encontrado. Instalando..."
  npm install -g pm2
  pm2 start src/server.js --name monitor-sne
  pm2 save
  pm2 startup 2>/dev/null || true
  echo "✅ PM2 instalado e monitor-sne iniciado"
fi
ENDSSH

echo ""
echo "✅ Deploy concluído!"
echo "📡 Backend disponível em: http://$SERVER_IP:3001"
