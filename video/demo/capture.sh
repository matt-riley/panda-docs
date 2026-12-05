#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
dest="$PWD"
work=$(mktemp -d)
echo "Recording workspace: $work"
cp -R checkout record.py session.tape "$work/"
cd "$work"
vhs session.tape
python3 record.py --verify || { echo "Failed take retained in $work" >&2; exit 1; }
mv session.mp4 "$dest/session.mp4"
cd "$dest"
rm -rf "$work"
