#!/usr/bin/env python3
"""Fetch the Atlas API reference pages and save the OpenAPI JSON each one embeds.
Unwrapped. Public documentation only. Usage: python3 extract_schemas.py"""
import json, re, sys, time, pathlib, requests
HERE = pathlib.Path(__file__).parent
PAGES = {
 "images2PosedRGBD": "images2-posed-rgbd", "atlasGenerate": "atlas-generate",
 "atlasChisel": "atlas-chisel", "posedImages2Splats": "posed-images2-splats",
 "splats2Mesh": "splats2-mesh", "getOperation": "get-operation",
 "createReadUrl": "create-read-url", "createAsset": "create-asset", "getAsset": "get-asset",
}
out = HERE / "schemas"; out.mkdir(exist_ok=True)
index = {}
for name, slug in PAGES.items():
    url = f"https://docs.atlas.worldlabs.ai/api-reference/{slug}.md"
    text = requests.get(url, timeout=30).text
    blocks = re.findall(r"```json\n(.*?)\n```", text, re.S)
    best = None
    for b in blocks:
        try: j = json.loads(b)
        except Exception: continue
        if isinstance(j, dict) and ("openapi" in j or "paths" in j or "components" in j):
            if best is None or len(b) > len(json.dumps(best)): best = j
    if best is None:
        print(f"{name}: NO OpenAPI block found in {url}"); continue
    (out / f"{name}.openapi.json").write_text(json.dumps(best, indent=1))
    index[name] = {"url": url, "fetchedAtUtc": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                   "paths": list(best.get("paths", {}).keys()), "bytes": len(json.dumps(best))}
    print(name, index[name]["paths"], index[name]["bytes"])
(out / "INDEX.json").write_text(json.dumps(index, indent=1))
