#!/usr/bin/env bash
# Adds new flowers through the existing endpoint POST /api/products/flowers.
# No backend change needed. Run it ONCE while the backend is running
# (there is no duplicate check, so running it twice creates every flower twice).
#
# Usage:  ./add-flowers.sh                       (backend on http://localhost:8080)
#         ./add-flowers.sh http://localhost:9090

API="${1:-http://localhost:8080}"

post() {
  curl -s -o /dev/null -w "%{http_code}  $2\n" -X POST "$API/api/products/flowers" \
    -H 'Content-Type: application/json' -d "$1"
}

#            name                color     price  stock
post '{"name":"Red Rose",        "color":"RED",    "price":3.50, "stock":60}' "Red Rose"
post '{"name":"White Rose",      "color":"WHITE",  "price":3.50, "stock":40}' "White Rose"
post '{"name":"Pink Peony",      "color":"PINK",   "price":5.90, "stock":25}' "Pink Peony"
post '{"name":"Coral Peony",     "color":"ORANGE", "price":6.20, "stock":4}'  "Coral Peony"
post '{"name":"Yellow Tulip",    "color":"YELLOW", "price":2.40, "stock":80}' "Yellow Tulip"
post '{"name":"Pink Tulip",      "color":"PINK",   "price":2.40, "stock":70}' "Pink Tulip"
post '{"name":"White Lily",      "color":"WHITE",  "price":4.80, "stock":30}' "White Lily"
post '{"name":"Orange Lily",     "color":"ORANGE", "price":4.80, "stock":30}' "Orange Lily"
post '{"name":"Purple Sweet Pea","color":"PURPLE", "price":1.90, "stock":50}' "Purple Sweet Pea"
post '{"name":"Pink Sweet Pea",  "color":"PINK",   "price":1.90, "stock":50}' "Pink Sweet Pea"
post "{\"name\":\"Baby's Breath\", \"color\":\"WHITE\",  \"price\":1.50, \"stock\":100}" "Baby's Breath"
post '{"name":"Feverfew",        "color":"WHITE",  "price":1.20, "stock":100}' "Feverfew"
