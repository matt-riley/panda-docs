#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../studio"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/assets"
cp session.mp4 ../../scripts/assets/{panda.webp,paper.png,anton-latin-400-normal.woff2} "$work/assets/"
./node_modules/.bin/remotion render index.jsx Basket "$work/film.mp4" --public-dir="$work/assets" --concurrency=5 --crf=16
ffmpeg -v error -i "$work/film.mp4" -i take.mp3 -c:v copy -c:a aac -b:a 192k -af apad -t 60 -movflags +faststart "$work/panda-demo.mp4"
ffmpeg -v error -ss 4 -i "$work/panda-demo.mp4" -frames:v 1 -q:v 2 "$work/poster.jpg"
mv "$work/panda-demo.mp4" "$work/poster.jpg" ../demo/
node manifest.mjs
