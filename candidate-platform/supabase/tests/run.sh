#!/usr/bin/env bash
# يشغّل Postgres مؤقتاً ويختبر الصلاحيات. يحتاج Postgres مثبتاً محلياً.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); bin=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true); [ -n "$bin" ] && PATH=$bin:$PATH
d=$(mktemp -d); as=(); if [ "$(id -u)" = 0 ]; then chown postgres "$d"; as=(runuser -u postgres --); fi
trap '"${as[@]}" env PATH="$PATH" pg_ctl -D "$d/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$d"' EXIT
"${as[@]}" env PATH="$PATH" initdb -D "$d/db" -A trust -U postgres -E UTF8 --locale=C >/dev/null
"${as[@]}" env PATH="$PATH" pg_ctl -D "$d/db" -o "-k $d -c listen_addresses=''" -w -l "$d/log" start >/dev/null
for f in "$here/stub.sql" "$here"/../migrations/*.sql "$here/rules.sql"; do
  psql -h "$d" -U postgres -qAt -v ON_ERROR_STOP=1 -f "$f" >/dev/null
done
echo 'كل اختبارات الصلاحيات نجحت'
