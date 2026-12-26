# 1) Construye el front-end de React
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
ARG VITE_APP_NAME=DServer
ENV VITE_APP_NAME=$VITE_APP_NAME
RUN npm run build

# 2) Imagen final: solo el servidor y los archivos estáticos
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY --from=client /client/dist ./public
ENV STATIC_DIR=/app/public
USER node
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://localhost:3001/api/health || exit 1
CMD ["node", "src/index.js"]
