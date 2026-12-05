# The empty basket

The VHS tape drives the installed macOS Panda binary through two sessions. A loopback model
requests real reads, edits and a Ruby test in a temporary checkout. The state directory is
shared across both launches. A failed take retains its isolated workspace for diagnosis.

From this directory, run `bash capture.sh`. Review the clip for the failing comparison,
the edit, four passing assertions and the resumed transcript. The full-screen Panda UI and
the loopback server require a host that permits local connections and the native file worker.

The existing [ElevenLabs take](https://elevenlabs.io/app/flows/ZUZkpVfzu4zjqXmGe2Zd)
uses voice `EoJcJCqGl8AAkApfVDnc`, generation `zUPXh4ajYGPLzy3fE7kP`.
The edited `narration.mp3` includes same-voice pickup `65AFNAHbP5G8wlo5xdSu` for “Open the session picker”. The spoken copy is in `narration.txt`.
Run `bash make-video.sh` to capture, verify and render. It reuses an existing verified clip.
For manual preview, run `node prepare.mjs` to generate the artwork and design tokens from
the documentation site. Preview with `pnpm dlx hyperframes@0.7.103 preview` and render from this directory with
`pnpm dlx hyperframes@0.7.103 render --output panda-demo.mp4`.
The composition timings are provisional until checked against the recording.

The homepage manifest points to content-hashed objects on panda-media.mattriley.tools.
The production Alchemy deploy uploads the finished MP4 and poster using the bucket output
and the existing deployment credentials. Commit both files with the manifest when updating
the demo. The source recording and narration are local production inputs.
