FROM node:26-bookworm AS build
WORKDIR /src
COPY . .
RUN --mount=type=cache,target=/root/.npm node docker/build-site.mjs /site

FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /site/ /srv/demos/
EXPOSE 80
