FROM node:20-alpine
# Tamil font so PDF reports can be produced in Tamil (the build still works if this package is unavailable)
RUN apk add --no-cache font-noto-tamil || echo "Tamil font package not installed: Tamil PDF reports will fall back to English"
WORKDIR /app/backend
COPY backend/package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY backend/ ./
COPY frontend/ /app/frontend/
RUN mkdir -p /app/backups && chown node:node /app/backups
ENV NODE_ENV=production PORT=5000 BACKUP_DIR=/app/backups
EXPOSE 5000
USER node
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:5000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
