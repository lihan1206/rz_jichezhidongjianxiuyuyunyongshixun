FROM node:20-slim AS build
WORKDIR /app
COPY package.json package-lock.json build.mjs ./
COPY src ./src
RUN npm config set registry https://registry.npmmirror.com && npm ci && npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
