# Image officielle Node.js LTS, variante légère Alpine Linux
FROM node:24-alpine

WORKDIR /app

# Dépendances d'abord : Docker met cette étape en cache
COPY package*.json ./
RUN npm ci --omit=dev

# Puis le code source
COPY src ./src

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "src/index.js"]