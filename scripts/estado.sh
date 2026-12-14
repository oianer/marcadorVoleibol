#!/bin/bash
# Mueve una incidencia en el tablero. Uso: scripts/estado.sh <issue> <Backlog|Ready|"In progress"|Review|Done>
export GH_TOKEN=$(gh auth token --user oianer)
declare -A o=([Backlog]=c1c90fcd [Ready]=5b2aa79e ["In progress"]=d9c4e94f [Review]=b2c256ac [Done]=3b6f2318)
id=$(gh project item-list 2 --owner rotamosAdmin --limit 500 --format json --jq ".items[]|select(.content.number==$1 and .content.type==\"Issue\").id")
gh project item-edit --id "$id" --project-id PVT_kwHOAGFHvs4BvAZU --field-id PVTSSF_lAHOAGFHvs4BvAZUzhtCQ60 --single-select-option-id "${o[$2]}" >/dev/null && echo "#$1 -> $2"
