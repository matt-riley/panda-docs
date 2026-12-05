#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
if [[ ! -s session.mp4 ]]; then
  bash capture.sh
fi
node prepare.mjs
test -s narration.mp3 || { echo 'Missing narration.mp3' >&2; exit 1; }
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
pnpm dlx hyperframes@0.7.103 render . --strict --workers 2 --output "$work/panda-demo.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height:format=duration "$work/panda-demo.mp4"
ffmpeg -v error -ss 1 -i "$work/panda-demo.mp4" -frames:v 1 "$work/poster.jpg"
mv "$work/poster.jpg" poster.jpg
mv "$work/panda-demo.mp4" panda-demo.mp4
echo "Created $PWD/panda-demo.mp4"
