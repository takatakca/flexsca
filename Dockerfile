# FLEXS website image for Coolify (or any Docker host): build the Vite app, serve it with nginx.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# Public browser configuration only. Leave unset to use the values committed in .env;
# set them as build variables in Coolify to point the site at another Supabase project.
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_SUPABASE_PROJECT_ID
ARG VITE_WEB_PUSH_PUBLIC_KEY
# Commit being built, written to /version.json. Coolify passes it when "Include Source Commit in Build" is on.
ARG SOURCE_COMMIT
RUN npm run build
# Gives each public page its own title and description in its first HTML (for link previews and
# crawlers that do not run scripts). Skipped without failing the build if anything is missing.
RUN node scripts/build-page-heads.mjs || echo "build-page-heads: skipped"
# Lists every business page in the sitemap. If the directory cannot be read during the build,
# the script keeps the page sitemap and the build still succeeds.
RUN node scripts/build-sitemaps.mjs

FROM nginx:1.29-alpine
COPY deploy/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1/healthz || exit 1
