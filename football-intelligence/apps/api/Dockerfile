FROM node:22-alpine
WORKDIR /app/apps/api
COPY apps/api/package*.json ./
RUN npm install --omit=dev
COPY apps/api/tsconfig.json ./tsconfig.json
COPY apps/api/src ./src
COPY database /app/database
RUN npm install --include=dev && npm run build && npm prune --omit=dev
ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm","start"]
