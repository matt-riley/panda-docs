# Panda Docs

Static documentation for [Panda](https://github.com/matt-riley/panda). The homepage and styles live here.
The build generates the guides listed in `scripts/build-site.mjs` from a pinned Panda
commit. It skips internal plans, backlogs, and release procedures.

## Build and check

Use Node 24.11.1 or newer, pnpm, and a Panda Git checkout at `../panda`.
Set `PANDA_SOURCE` to use a different checkout. The checkout must contain the commit in
`content.lock`. You don't need to switch to that commit: the build reads Git objects,
not the working tree. Edit Panda's Markdown upstream, then bump `content.lock` and rebuild.

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open <http://127.0.0.1:8000/>. The deployment target is an assets-only Cloudflare Worker at
<https://panda.mattriley.tools>. It serves the same `dist/` files with no request handler or
public workers.dev alias. The Alchemy stack keeps the R2 bucket private and unbound to the site.
Preview with `pnpm alchemy plan` using the connected Alchemy profile; deploy only after approval.

## Production deployment

Pull requests test and build the site without Cloudflare credentials; they don't deploy
or run cleanup. Each push to `main` runs **Deploy production**, which fetches the pinned
content, tests it, checks the Cloudflare environment, then deploys the existing
`live_mattriley` stage. Alchemy runs `pnpm build` for the static site.

**One-time bootstrap, before landing the workflow:** restrict the GitHub
`production` environment to `main`. Add a required reviewer if you want manual
approval. Following [Alchemy's CI guide](https://alchemy.run/environments/ci.md),
use a separate local `admin` profile with Cloudflare token-management rights
(API token/key, not OAuth) and GitHub access to write environment secrets.
Never put those admin credentials in Actions.

```sh
pnpm alchemy profile create admin
pnpm alchemy profile edit --profile admin
export MATTRILEY_TOOLS_ZONE_ID='<Cloudflare zone ID for mattriley.tools>'
pnpm alchemy deploy --config stacks/github.ts --profile admin --stage production
gh secret list --env production
```

The bootstrap stack mints the deploy token and writes `CLOUDFLARE_API_TOKEN`
and `CLOUDFLARE_ACCOUNT_ID` into that environment. Reapply the same stack and
stage to change its policy. To retry a failed deployment, rerun the Actions job.

## Video examples

Record a Panda workflow and export an MP4 plus an English WebVTT caption file.
For example, a `/sessions/` video could show how to plan, code, and resume. Use a
throwaway workspace with no personal sessions or credentials visible.

Put the captions in `video/captions/`. Publish the video files and any poster separately at
public HTTPS URLs (for example, on an approved R2 media domain). Give changed media files
new object names so caches don't serve old versions. Add an entry to
`video/manifest.json`:

```json
{
  "/sessions/": {
    "mp4": "https://media.example.com/sessions.3af20000.mp4",
    "webm": "https://media.example.com/sessions.302c9e19.webm",
    "poster": "https://media.example.com/sessions.723a8a22.jpg",
    "captions": "sessions.en.vtt"
  }
}
```

`webm` and `poster` are optional. Use `/` for a homepage video. Without an entry,
a page has no player. Builds copy captions, never fetch or bundle video binaries,
and fail on unknown page routes or missing captions. Check playback and
seeking after publishing; the local test uses a fixture, not live media.
