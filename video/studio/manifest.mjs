import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
function url(file) {
  const hash = createHash("sha256")
    .update(readFileSync("../demo/" + file))
    .digest("hex")
    .slice(0, 12);
  return `https://panda-media.mattriley.tools/panda-demo.${hash}.${file.split(".").pop()}`;
}
const manifest = JSON.parse(readFileSync("../manifest.json"));
Object.assign(manifest["/"], {
  mp4: url("panda-demo.mp4"),
  poster: url("poster.jpg"),
});
writeFileSync("../manifest.json", JSON.stringify(manifest, null, 2) + "\n");
