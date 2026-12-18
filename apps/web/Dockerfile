FROM node:20-alpine AS base

WORKDIR /app

# Copia manifests de workspaces
COPY package*.json ./
COPY packages/shared/package*.json ./packages/shared/
COPY packages/database ./packages/database/
COPY apps/web/package*.json ./apps/web/

# Instala dependências
RUN npm install

# Copia código-fonte
COPY packages/shared ./packages/shared
COPY apps/web ./apps/web

ENV INTERNAL_API_URL=http://api:4000
ENV NEXT_PUBLIC_API_URL=http://localhost:4000

# Build do shared e do Next.js
RUN npm run --workspace=@otservlist/shared build
RUN npm run --workspace=@otservlist/web build

EXPOSE 3000
CMD ["npm", "run", "--workspace=@otservlist/web", "start"]
