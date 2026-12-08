#!/usr/bin/env bash
# Assemble docs.urmzd.com from public/ and the SDK guide.
#
# Usage: scripts/build_site.sh [out_dir]
# BOOKS_DIR may point at a directory with a humagen-sdk checkout.
set -euo pipefail

# Humagen and O4VE publish their own guides at docs.withhumagen.com and
# docs.o4ve.com. Stubs in public/humagen/ and public/404.html redirect
# Humagen's old addresses there.
root=$(cd "$(dirname "$0")/.." && pwd)
out=${1:-"$root/_site"}
books_dir=${BOOKS_DIR:-$(mktemp -d)}

rm -rf "$out"
cp -R "$root/public" "$out"

src="$books_dir/humagen-sdk"
if [ ! -d "$src" ] && [ -d "$books_dir/saige" ]; then
  src="$books_dir/saige"
fi
if [ ! -d "$src" ]; then
  git clone --quiet --depth 1 https://github.com/urmzd/humagen-sdk.git "$src"
fi
src=$(cd "$src" && pwd)

# Keep the published canonical URL correct while the SDK changes its config.
config=$(mktemp "$src/.docs-hub.XXXXXX")
trap 'rm -f "$config" "$config.toml"' EXIT
sed 's|^site_url = .*|site_url = "https://docs.urmzd.com/humagen-sdk/"|' "$src/zensical.toml" > "$config.toml"
(cd "$src" && zensical build --config-file "$config.toml" --strict --clean)
cp -R "$src/site" "$out/humagen-sdk"
python3 "$root/scripts/sdk_redirects.py" "$out"
sha=$(git -C "$src" rev-parse HEAD)
printf '{"humagen-sdk":"%s"}\n' "$sha" > "$out/versions.json"
echo "Built the Humagen SDK guide at $sha"
