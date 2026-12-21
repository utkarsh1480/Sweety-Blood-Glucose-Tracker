FROM node:24-bookworm-slim

WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package*.json ./
RUN npm ci --no-audit --no-fund

COPY --chown=node:node index.html vite.config.js jsconfig.json components.json ./
COPY --chown=node:node public ./public
COPY --chown=node:node src ./src
COPY --chown=node:node tests ./tests

EXPOSE 5173
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
