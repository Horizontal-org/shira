#!/bin/bash
set -e

cd `realpath $0 | xargs dirname`

git pull

current_branch="`git rev-parse --abbrev-ref HEAD 2>/dev/null`"

docker compose -f docker-compose-cloud.yml pull
docker compose -f docker-compose-cloud.yml -p shira-${current_branch} up -d
docker system prune -a -f
