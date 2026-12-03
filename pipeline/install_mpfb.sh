#!/usr/bin/env bash
# Pinned build-time installer for MPFB (MakeHuman Plugin For Blender) v2.0.18.
# Installs into .tools/mpfb/ (git-ignored, never committed, never shipped).
# Terms: GPLv3 source code (build-time only); CC0 1.0 Universal bundled assets & output.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MPFB_VERSION="v2.0.18"
MPFB_URL="https://github.com/makehumancommunity/mpfb2/archive/refs/tags/${MPFB_VERSION}.tar.gz"
MPFB_SHA256="2909fdf3de140d7ba13b024f3316e8c9862b312d80b39469dfeaba25af30d1c8"

INSTALL_DIR="${REPO_ROOT}/.tools/mpfb"
TARBALL="${INSTALL_DIR}/mpfb2-${MPFB_VERSION}.tar.gz"
EXTRACT_DIR="${INSTALL_DIR}/mpfb2-${MPFB_VERSION#v}"
ADDON_DIR="${INSTALL_DIR}/addon"

mkdir -p "${INSTALL_DIR}"

if [[ ! -f "${TARBALL}" ]]; then
  echo "Downloading MPFB ${MPFB_VERSION} from ${MPFB_URL}..."
  curl -fsSL -o "${TARBALL}" "${MPFB_URL}"
fi

ACTUAL_SHA256="$(sha256sum "${TARBALL}" | awk '{print $1}')"
if [[ "${ACTUAL_SHA256}" != "${MPFB_SHA256}" ]]; then
  echo "ERROR: SHA256 mismatch for ${TARBALL}" >&2
  echo "  expected: ${MPFB_SHA256}" >&2
  echo "  actual:   ${ACTUAL_SHA256}" >&2
  exit 1
fi
echo "Verified MPFB ${MPFB_VERSION} sha256: ${ACTUAL_SHA256}"

if [[ ! -d "${ADDON_DIR}/mpfb" ]]; then
  rm -rf "${EXTRACT_DIR}" "${ADDON_DIR}"
  tar -xzf "${TARBALL}" -C "${INSTALL_DIR}"
  mkdir -p "${ADDON_DIR}"
  mv "${EXTRACT_DIR}/src/mpfb" "${ADDON_DIR}/mpfb"
  rm -rf "${EXTRACT_DIR}"
  echo "Extracted MPFB ${MPFB_VERSION} add-on to ${ADDON_DIR}/mpfb"
else
  echo "MPFB ${MPFB_VERSION} already extracted at ${ADDON_DIR}/mpfb"
fi

EXT_ZIP="${INSTALL_DIR}/mpfb-${MPFB_VERSION}-ext.zip"
if [[ ! -f "${EXT_ZIP}" ]]; then
  (cd "${ADDON_DIR}/mpfb" && zip -qr "${EXT_ZIP}" .)
fi

BLENDER="${REPO_ROOT}/.tools/blender-4.5.17-linux-x64/blender"
if [[ -x "${BLENDER}" ]]; then
  "${BLENDER}" --command extension install-file -r user_default -e "${EXT_ZIP}"
  echo "Installed and enabled MPFB ${MPFB_VERSION} extension in Blender 4.5.17"
else
  echo "WARNING: Blender binary not found at ${BLENDER}; skipped extension install-file" >&2
fi
