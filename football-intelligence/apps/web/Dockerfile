FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
ARG API_INTERNAL_URL=http://localhost:4000
ENV API_INTERNAL_URL=${API_INTERNAL_URL}
RUN npm run build
ENV NODE_ENV=production
EXPOSE 3000
CMD ["npm","start"]
