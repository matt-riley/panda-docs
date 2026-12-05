#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
bucket=${PANDA_MEDIA_BUCKET:?Alchemy must supply the bucket name}
for file in panda-demo.mp4 poster.jpg; do
  ext=${file##*.}
  digest=$(shasum -a 256 "$file" | cut -c1-12)
  key="panda-demo.$digest.$ext"
  type=video/mp4
  field=mp4
  if [[ $ext == jpg ]]; then type=image/jpeg; field=poster; fi
  node -e 'const url = require("../manifest.json")["/"][process.argv[1]]; if (url !== "https://panda-media.mattriley.tools/" + process.argv[2]) throw Error("Rendered media differs from manifest")' "$field" "$key"
  pnpm dlx wrangler@4.161.0 r2 object put "$bucket/$key" --file "$file" --content-type "$type" --cache-control 'public, max-age=31536000, immutable' --remote
done
