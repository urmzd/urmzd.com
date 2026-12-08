"""Generate redirects for published SDK pages with an old /saige/ URL."""

from html import escape
import json
from pathlib import Path
import sys
from urllib.parse import quote


site = Path(sys.argv[1])
sdk = site / "humagen-sdk"
for page in sdk.rglob("index.html"):
    relative = page.relative_to(sdk)
    path = relative.parent.as_posix()
    target = "/humagen-sdk/" + (quote(path) + "/" if path != "." else "")
    redirect = site / "saige" / relative
    redirect.parent.mkdir(parents=True, exist_ok=True)
    target_attr = escape(target, quote=True)
    redirect.write_text(
        f'''<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Humagen SDK documentation</title>
<script>location.replace({json.dumps(target)} + location.search + location.hash);</script>
<noscript><meta http-equiv="refresh" content="0; url={target_attr}"></noscript>
<link rel="canonical" href="https://docs.urmzd.com{target_attr}">
<p><a href="{target_attr}">Open the Humagen SDK documentation</a></p>
</html>
''',
        encoding="utf-8",
    )
