FROM node:20-alpine AS base

WORKDIR /app

# Copia manifests de workspaces
COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY packages/database ./packages/database/
COPY apps/worker/package*.json ./apps/worker/

# Instala dependências
RUN npm install

# Copia código-fonte
COPY packages/shared ./packages/shared
COPY apps/worker ./apps/worker

# Build do shared e do worker
RUN npm run --workspace=@otservlist/shared build
RUN npm run --workspace=@otservlist/worker build

CMD ["npm", "run", "--workspace=@otservlist/worker", "start"]
