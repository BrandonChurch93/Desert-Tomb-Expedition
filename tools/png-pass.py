#!/usr/bin/env python3
"""
Lossless PNG recompression pass for Desert Tomb Expedition.

Re-encodes shipped PNGs under public/assets/ at PNG compress_level=9, proving
bit-identical decoded pixels (mode + size + raw bytes SHA-256 and
numpy.array_equal) before writing any file.

Rules enforced:
- Lossless only: any PNG whose decoded pixels differ is left untouched and listed.
- Files belonging to rows still marked "stand-in" in parts/PARTS.json are never
  touched.
- Files excluded from dist/ by vite.config.ts are skipped.
- For every recompressed file listed in a "built" row of parts/PARTS.json,
  updates that file's sha256; leaves every standInSha256 baseline and every
  row state untouched.
- If any gallery architecture PNG changed, updates its bytes/sha256 in
  public/assets/gallery/architecture/manifest.json.

Usage:
  python3 tools/png-pass.py
  python3 tools/png-pass.py --dry-run
  python3 tools/png-pass.py --ledger out/work/sz1/png_pass_ledger.json
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent

EXCLUDED_FROM_DIST = frozenset(
    {
        "public/assets/camp/ramp_albedo.png",
        "public/assets/camp/ramp_normal.png",
        "public/assets/camp/ramp_orm.png",
        "public/assets/gallery/architecture/king1/fires_left2_king1.png",
        "public/assets/gallery/architecture/king1/fires_left3_king1.png",
        "public/assets/gallery/architecture/king1/fires_left4_king1.png",
        "public/assets/gallery/architecture/king1/fires_right2_king1.png",
        "public/assets/gallery/architecture/king1/fires_right3_king1.png",
    }
)


def pixel_sha256(im: Image.Image) -> str:
    h = hashlib.sha256()
    h.update(f"{im.mode}|{im.size[0]}x{im.size[1]}|".encode("ascii"))
    h.update(im.tobytes())
    return h.hexdigest()


def _process_one(args: tuple[str, str, bool]) -> dict:
    repo_root, rel_path, dry_run = args
    full = os.path.join(repo_root, rel_path)
    with open(full, "rb") as f:
        orig_bytes = f.read()
    old_sha = hashlib.sha256(orig_bytes).hexdigest()

    im_orig = Image.open(io.BytesIO(orig_bytes))
    im_orig.load()
    px_before = pixel_sha256(im_orig)
    arr_orig = np.array(im_orig)

    buf = io.BytesIO()
    im_orig.save(buf, format="PNG", compress_level=9)
    new_bytes = buf.getvalue()

    im_new = Image.open(io.BytesIO(new_bytes))
    im_new.load()
    px_after = pixel_sha256(im_new)
    arr_new = np.array(im_new)

    identical = (
        px_before == px_after
        and im_orig.mode == im_new.mode
        and im_orig.size == im_new.size
        and bool(np.array_equal(arr_orig, arr_new))
    )

    if not identical:
        return {
            "path": rel_path,
            "action": "untouched_mismatch",
            "old_bytes": len(orig_bytes),
            "new_bytes": len(orig_bytes),
            "saved_bytes": 0,
            "old_sha256": old_sha,
            "new_sha256": old_sha,
            "pixel_sha256_before": px_before,
            "pixel_sha256_after": px_after,
            "pixel_identical": False,
        }

    if len(new_bytes) < len(orig_bytes):
        if not dry_run:
            with open(full, "wb") as f:
                f.write(new_bytes)
        new_sha = hashlib.sha256(new_bytes).hexdigest()
        return {
            "path": rel_path,
            "action": "recompressed",
            "old_bytes": len(orig_bytes),
            "new_bytes": len(new_bytes),
            "saved_bytes": len(orig_bytes) - len(new_bytes),
            "old_sha256": old_sha,
            "new_sha256": new_sha,
            "pixel_sha256_before": px_before,
            "pixel_sha256_after": px_after,
            "pixel_identical": True,
        }

    return {
        "path": rel_path,
        "action": "untouched_not_smaller",
        "old_bytes": len(orig_bytes),
        "new_bytes": len(orig_bytes),
        "saved_bytes": 0,
        "old_sha256": old_sha,
        "new_sha256": old_sha,
        "pixel_sha256_before": px_before,
        "pixel_sha256_after": px_after,
        "pixel_identical": True,
    }


def _refresh_gallery_manifest(repo_root: Path, new_info: dict[str, tuple[int, str]]) -> int:
    manifest_path = repo_root / "public" / "assets" / "gallery" / "architecture" / "manifest.json"
    if not manifest_path.exists():
        return 0
    prefix = "public/assets/gallery/architecture/"
    relevant = {
        k[len(prefix) :]: v for k, v in new_info.items() if k.startswith(prefix)
    }
    if not relevant:
        return 0
    doc = json.loads(manifest_path.read_text(encoding="utf-8"))
    changed = 0
    files = doc.get("files")
    if isinstance(files, list):
        for entry in files:
            rel = entry.get("file") or entry.get("path")
            if rel in relevant:
                entry["bytes"], entry["sha256"] = relevant[rel]
                changed += 1
        if "totalBytes" in doc:
            doc["totalBytes"] = sum(int(e.get("bytes", 0)) for e in files)
    if changed:
        manifest_path.write_text(json.dumps(doc, indent=2) + "\n", encoding="utf-8")
    return changed


def main() -> int:
    parser = argparse.ArgumentParser(description="Lossless PNG recompression pass with pixel-SHA256 proof.")
    parser.add_argument("--dry-run", action="store_true", help="Measure savings and verify pixels without writing files.")
    parser.add_argument("--workers", type=int, default=4, help="Parallel worker processes (default: 4).")
    parser.add_argument(
        "--ledger",
        type=str,
        default=None,
        help="Optional path to write full per-file JSON ledger (e.g. out/work/sz1/png_pass_ledger.json).",
    )
    args = parser.parse_args()

    t0 = time.time()
    parts_path = REPO_ROOT / "parts" / "PARTS.json"
    pub_assets = REPO_ROOT / "public" / "assets"
    parts_doc = json.loads(parts_path.read_text(encoding="utf-8"))

    standin_files: set[str] = set()
    for bucket in parts_doc["units"].values():
        for row in bucket["parts"]:
            if row.get("state") == "stand-in":
                for f in row.get("files", []):
                    standin_files.add(f["path"])

    pngs: list[str] = []
    for root, _, filenames in os.walk(pub_assets):
        for fn in sorted(filenames):
            if fn.lower().endswith(".png"):
                rel = os.path.relpath(os.path.join(root, fn), REPO_ROOT).replace("\\", "/")
                if rel in standin_files or rel in EXCLUDED_FROM_DIST:
                    continue
                pngs.append(rel)
    pngs.sort()

    mode_label = "DRY RUN" if args.dry_run else "WRITE"
    print(
        f"[{mode_label}] Processing {len(pngs)} shipped PNGs "
        f"(skipped {len(EXCLUDED_FROM_DIST)} dist-excluded, {len(standin_files)} stand-in paths)...",
        flush=True,
    )

    work = [(str(REPO_ROOT), rel, args.dry_run) for rel in pngs]
    with ProcessPoolExecutor(max_workers=max(1, args.workers)) as ex:
        results = list(ex.map(_process_one, work))

    recomp = [r for r in results if r["action"] == "recompressed"]
    not_smaller = [r for r in results if r["action"] == "untouched_not_smaller"]
    mismatches = [r for r in results if r["action"] == "untouched_mismatch"]
    total_saved = sum(r["saved_bytes"] for r in results)
    old_total = sum(r["old_bytes"] for r in results)
    new_total = sum(r["new_bytes"] for r in results)

    print(
        f"DONE in {time.time() - t0:.1f}s: recompressed={len(recomp)}, "
        f"untouched_not_smaller={len(not_smaller)}, mismatches={len(mismatches)}"
    )
    print(
        f"Bytes: {old_total} -> {new_total} "
        f"(saved {total_saved} B = {total_saved / 1e6:.2f} MB dec / {total_saved / 1048576:.2f} MiB)"
    )

    updated_entries = 0
    manifest_updates = 0
    if not args.dry_run and recomp:
        new_sha_by_path = {r["path"]: r["new_sha256"] for r in recomp}
        new_info_by_path = {r["path"]: (r["new_bytes"], r["new_sha256"]) for r in recomp}
        for bucket in parts_doc["units"].values():
            for row in bucket["parts"]:
                if row.get("state") == "built":
                    for f in row.get("files", []):
                        if f["path"] in new_sha_by_path:
                            f["sha256"] = new_sha_by_path[f["path"]]
                            updated_entries += 1
        parts_path.write_text(json.dumps(parts_doc, indent=2) + "\n", encoding="utf-8")
        manifest_updates = _refresh_gallery_manifest(REPO_ROOT, new_info_by_path)
        print(
            f"Updated {updated_entries} built-row file hashes in parts/PARTS.json "
            f"and {manifest_updates} entries in gallery architecture manifest.json."
        )

    if args.ledger:
        ledger_path = Path(args.ledger)
        if not ledger_path.is_absolute():
            ledger_path = REPO_ROOT / ledger_path
        ledger_path.parent.mkdir(parents=True, exist_ok=True)
        ledger_path.write_text(
            json.dumps(
                {
                    "dry_run": args.dry_run,
                    "total_processed": len(results),
                    "recompressed_count": len(recomp),
                    "untouched_not_smaller_count": len(not_smaller),
                    "mismatch_count": len(mismatches),
                    "old_total_bytes": old_total,
                    "new_total_bytes": new_total,
                    "saved_bytes": total_saved,
                    "updated_parts_entries": updated_entries,
                    "updated_manifest_entries": manifest_updates,
                    "files": results,
                },
                indent=2,
            )
            + "\n",
            encoding="utf-8",
        )
        print(f"Wrote ledger to {ledger_path}")

    return 0 if not mismatches else 1


if __name__ == "__main__":
    raise SystemExit(main())
