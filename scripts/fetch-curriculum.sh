#!/usr/bin/env bash
set -euo pipefail

[ -z "${CURRICULUM_URL:-}" ] && exit 0

REMOTE_DIR="${CURRICULUM_REMOTE_DIR:-./data/remote-curriculum}"
FILE="$(basename "${CURRICULUM_URL%%\?*}")"
PKG="$(echo "${FILE}" | sed -E 's/\.(tar\.gz|tgz|zip)$//; s/-v?[0-9]+\.[0-9]+\.[0-9]+.*$//')"
TARGET="${REMOTE_DIR}/${PKG}"

TMP="$(mktemp -d)"
trap 'rm -rf "${TMP}"' EXIT

AUTH=()
[ -n "${CURRICULUM_TOKEN:-}" ] && AUTH=(-H "Authorization: Bearer ${CURRICULUM_TOKEN}")

curl -fsSL ${AUTH[@]+"${AUTH[@]}"} "${CURRICULUM_URL}" -o "${TMP}/${FILE}"

mkdir -p "${REMOTE_DIR}"
find "${REMOTE_DIR}" -mindepth 1 -maxdepth 1 -exec rm -rf -- {} +
mkdir -p "${TARGET}"
case "${FILE}" in
  *.zip) unzip -q "${TMP}/${FILE}" -d "${TARGET}" ;;
  *.tar.gz | *.tgz) tar -xzf "${TMP}/${FILE}" -C "${TARGET}" ;;
  *) echo "Unsupported archive: ${FILE}" >&2; exit 1 ;;
esac

echo "Loaded ${PKG} into ${TARGET}."
