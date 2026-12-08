#!/usr/bin/env bash
# Assemble docs.urmzd.com from public/ and the SDK guide.
#
# Usage: scripts/build_site.sh [out_dir]
# BOOKS_DIR may point at a directory with an SDK checkout named saige.
set -euo pipefail

# Humagen and O4VE publish their own guides at docs.withhumagen.com and
# docs.o4ve.com. Stubs in public/humagen/ and public/404.html redirect
# Humagen's old addresses there.
root=$(cd "$(dirname "$0")/.." && pwd)
out=${1:-"$root/_site"}
books_dir=${BOOKS_DIR:-$(mktemp -d)}

rm -rf "$out"
cp -R "$root/public" "$out"

src="$books_dir/saige"
if [ ! -d "$src" ]; then
  git clone --quiet --depth 1 https://github.com/urmzd/humagen-sdk.git "$src"
fi
(cd "$src" && zensical build --strict --clean)
cp -R "$src/site" "$out/saige"
sha=$(git -C "$src" rev-parse HEAD)
printf '{"saige":"%s"}\n' "$sha" > "$out/versions.json"
echo "Built the Humagen SDK guide at $sha"
