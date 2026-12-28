#!/usr/bin/env bash
# Deploys one commit of misfits-web on the Scaleway VM, without touching
# the rest of the mail stack.
# Runs ON the VM, piped over SSH by .forgejo/workflows/ci.yml (job deploy).
# Needs INJECT_SCW_REGISTRY_ENDPOINT and INJECT_WEB_SHA; the VM must be
# logged in to the registry already.
#
# The container is defined by /home/debian/docker-compose.deploy.yml, which
# mailguard owns and copies to the VM: the same definition (environment,
# OPENROUTER_API_KEY, mailnet) whichever of the two repositories deploys.
# docker-compose.web.yml is not used here.

set -euo pipefail

REGISTRY="${INJECT_SCW_REGISTRY_ENDPOINT:?}"
WEB_SHA="${INJECT_WEB_SHA:?}"
STACK_DIR="${STACK_DIR:-/home/debian}"
ENV_FILE="$STACK_DIR/.env.deploy"
COMPOSE_FILE="$STACK_DIR/docker-compose.deploy.yml"

for file in "$ENV_FILE" "$COMPOSE_FILE"; do
  if [ ! -f "$file" ]; then
    echo "::error::$file is missing on the VM: deploy mailguard first"
    exit 1
  fi
done

# Pulled before anything stops: a failed pull leaves the site as it is.
# The compose file runs misfits-web:latest, so this exact commit gets the tag.
sudo docker pull "$REGISTRY/misfits-web:$WEB_SHA"
sudo docker tag "$REGISTRY/misfits-web:$WEB_SHA" "$REGISTRY/misfits-web:latest"

# Version shown in the footer and by /build-meta.
upsert_env() {
  if grep -q "^$1=" "$ENV_FILE"; then
    sed -i "s|^$1=.*|$1=$2|" "$ENV_FILE"
  else
    printf '\n%s=%s\n' "$1" "$2" >> "$ENV_FILE"
  fi
}
upsert_env MISFITS_WEB_BUILD_VERSION "misfits-web@$WEB_SHA"
upsert_env NEXT_PUBLIC_MISFITS_WEB_BUILD_VERSION "misfits-web@$WEB_SHA"

# Read the way the deploy of mailguard reads it, so both give the container
# the same values.
set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

# The container may belong to the compose project of the former GitHub
# deploy (docker-compose.web.yml): removed by name.
sudo docker rm -f misfits-web 2>/dev/null || true
sudo -E docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" \
  up -d --no-deps --pull never misfits-web

# The web reaches email-api by its name on mailnet (#1360): else every
# rewrite of /api/* fails.
for _ in $(seq 1 20); do
  if sudo docker exec misfits-web node -e "fetch('http://email-api:8000/api/health/live').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"; then
    sudo docker image prune -f > /dev/null || true
    echo "misfits-web@$WEB_SHA is running and reaches email-api"
    exit 0
  fi
  sleep "${RETRY_SECONDS:-3}"
done
echo "::error::misfits-web does not reach http://email-api:8000 (#1360)"
sudo docker logs misfits-web --tail 50 2>&1 || true
exit 1
