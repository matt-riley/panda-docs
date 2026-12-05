# Panda Docs

Static documentation site for [Panda](https://github.com/matt-riley/panda). `scripts/build-site.mjs`
renders the guides to `dist/`, which deploys to <https://panda.mattriley.tools> as an
assets-only Cloudflare Worker. Guide prose lives in the Panda repo; the build reads
Panda's `README.md` sections and selected `docs/*.md` at the commit pinned in `content.lock`.

## Setup

- Run commands from the repo root with pnpm (`packageManager: pnpm@12.26.0`); Node 24.11.1+ is
  required and CI uses Node 26.
- `pnpm install --frozen-lockfile`
- Builds and tests need a Panda checkout at `../panda` (override with `PANDA_SOURCE`) that
  contains the commit in `content.lock`. The build uses `git show <sha>:<path>`, so you don't need to
  check out that commit. If it's missing, run `git -C ../panda fetch origin <sha>`.
- `pnpm-workspace.yaml` deliberately blocks the `workerd` install script. This site ships
  assets only; don't re-enable it to silence a warning.

## Checks

Run all four CI checks before handoff:

```sh
pnpm test                    # node --test .pi/verify/site.mjs; builds fixtures in temp dirs
pnpm build                   # writes dist/ (gitignored and wiped on every run)
pnpm test:layout             # Playwright checks on dist/; run after pnpm build
bash .pi/verify/deploy.sh    # runs the deploy workflow step with fake creds, no Cloudflare calls
```

`pnpm test:layout` needs Chromium once: `pnpm exec playwright-core install --only-shell chromium`.

No linter or type-check is configured; don't look for a `pnpm lint` or `tsc` step.

To inspect the result, serve `dist/` rather than opening the files: routes and assets use
root-absolute URLs.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

`pnpm alchemy plan` uses the connected Alchemy profile to preview; deploy only after
approval.

## Changing published content

- Edit the prose in the Panda checkout, commit it, then point `content.lock` at that
  40-character commit SHA and rebuild. Never hand-edit `dist/`; the next build overwrites it.
  Don't copy guide text into this repo.
- The `guides` list in `scripts/build-site.mjs` defines the pages; the `landing` template holds
  the homepage copy. There is no content directory. To add or rename a guide, update the list and
  the assertions in `.pi/verify/site.mjs`.
- Guides built from `sections` slice Panda's README by exact H2 text. Renaming one of those
  headings upstream fails the build with "Pinned Panda README is missing the section".
- `video/manifest.json` maps a known route to a public HTTPS MP4 (optional WebM and poster) and a
  WebVTT file in `video/captions/`. The build rejects unknown routes, non-HTTPS or credentialed
  URLs, missing caption files and non-WebVTT content, and never fetches or bundles media.
- The public media R2 `Bucket` in `alchemy.run.ts` has no site binding by design. Don't remove it as
  dead code.

## Deploy and CI

- `pull_request` runs CI: fetch the pinned Panda commit, install, test, build, layout check, deploy-script check.
- Every push to `main` runs **Deploy production** against the `production` GitHub environment and
  the `live_mattriley` Alchemy stage. Don't push to `main` or merge a PR without explicit
  approval. Store Cloudflare credentials in environment secrets, never in the repo or workflow files.
- The scoped deploy token is minted by the bootstrap stack in `stacks/github.ts`; see README for
  the one-time setup. Retry a failed deploy by rerunning the Actions job.

## Commits and PRs

Follow Conventional Commits: one logical change per commit, with a lowercase imperative subject.
Examples from this repo's history include `feat: publish panda docs with ci` and
`ci(deploy): deploy main with scoped production credentials`. When updating `content.lock`, the
commit message should name the new Panda commit so reviewers can trace the prose change upstream.
