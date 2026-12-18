FROM node:20-alpine AS base

WORKDIR /app

# Copia manifests de workspaces
COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY packages/database ./packages/database/
COPY apps/api/package*.json ./apps/api/

# Instala dependências
RUN npm install

# Copia código-fonte
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Build do shared e da api
RUN npm run --workspace=@otservlist/shared build
RUN npm run --workspace=@otservlist/api build

EXPOSE 4000
CMD ["npm", "run", "--workspace=@otservlist/api", "start"]
