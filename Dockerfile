# Runs on any host that builds from a Dockerfile (Railway, Render, Fly.io).
FROM node:24-slim
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Mount the host's persistent disk at /data, or the database is lost on every deploy.
ENV NODE_ENV=production POM_DATA_DIR=/data
EXPOSE 3000
CMD ["npm", "start"]
