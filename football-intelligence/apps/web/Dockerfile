FROM node:22-alpine
WORKDIR /app
RUN npm install --global npm@11.6.2
COPY package.json ./package.json
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN npm install --workspace @football-intelligence/web --include-workspace-root=false
COPY apps/web/ ./apps/web/
WORKDIR /app/apps/web
ARG API_INTERNAL_URL=http://api:4000
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm","start"]
