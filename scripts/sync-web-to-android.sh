#!/usr/bin/env bash
# web/ içeriğini Android assets/www klasörüne kopyalar.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/web"
DEST="$ROOT/android/app/src/main/assets/www"

if [[ ! -d "$SRC" ]]; then
  echo "Kaynak klasör bulunamadı: $SRC" >&2
  exit 1
fi

mkdir -p "$DEST"
find "$DEST" -mindepth 1 -delete
cp -a "$SRC"/. "$DEST"/

echo "Web dosyaları senkronize edildi:"
echo "  $SRC  ->  $DEST"
