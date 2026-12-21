FROM node:24-bookworm-slim

# Prisma needs OpenSSL on Debian.
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN chown node:node /app
USER node

# npm ci runs our postinstall script, which generates Prisma Client.
COPY --chown=node:node package*.json prisma.config.js ./
COPY --chown=node:node prisma ./prisma
RUN npm ci --no-audit --no-fund

COPY --chown=node:node index.js server.js ./
COPY --chown=node:node src ./src
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node tests ./tests

EXPOSE 3000
CMD ["npm", "start"]
