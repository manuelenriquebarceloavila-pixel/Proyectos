FROM node:22-alpine
WORKDIR /app
RUN npm install --global npm@11.6.2
COPY package.json ./package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN npm install --workspace @football-intelligence/api --include-workspace-root=false
COPY apps/api/ ./apps/api/
COPY database/ ./database/
WORKDIR /app/apps/api
RUN npm run build
ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm","start"]
