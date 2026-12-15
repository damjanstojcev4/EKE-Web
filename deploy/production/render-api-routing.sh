#!/usr/bin/env bash
# Print a production snippet for offline review. Keep the method/path allowlist
# in sync with staging while using the production upstream and indexing policy.
set -euo pipefail
[[ $# == 1 ]]
templates=$(cd -- "$(dirname -- "$0")/../staging" && pwd)
case "$1" in
  routes) template=eke-staging-api-routes.conf ;;
  proxy) template=eke-staging-api-proxy.conf ;;
  *) exit 1 ;;
esac
sed -e 's/eke-staging-api-proxy/eke-production-api-proxy/g' \
    -e 's/127\.0\.0\.1:18081/127.0.0.1:18082/g' \
    -e '/add_header X-Robots-Tag/d' \
    -e 's/STAGING HTTPS/production HTTPS/g' "$templates/$template"
if [[ "$1" == routes ]]; then
  cat <<'NGINX'

# Legacy public title lookup. Explicit routes and UUID mutation rules above take precedence.
location ~ "^/api/projects/[^/;]+$" {
    limit_except GET { deny all; }
    include /etc/nginx/snippets/eke-production-api-proxy.conf;
}
NGINX
fi
