# The empty basket bug

The sixty-second Remotion film uses the real Panda terminal recording in
`../studio/session.mp4` from the demo checkout. A scripted loopback model requests
a read, an edit and a Ruby test. Panda performs those operations and reopens the
saved session. Only the opening problem statement uses illustration alone.
Lucy (Leeds, dry) narrates the film. Keep this production credit off the site.
The recorded take lives in ../studio/take.mp3 and the spoken script in narration.txt.
The input for the original terminal recording is preserved in session.tape, record.py
and checkout/. Run bash capture.sh with Panda and VHS installed for a fresh take.
Review the verified capture in this directory before replacing the studio copy.
The cut list in ../studio/index.jsx maps narration times to source times and
pixel crops. Recheck those against the new recording before rendering.

From video/studio run npm ci, then bash ../demo/make-video.sh with FFmpeg and Node
installed. This renders the film, muxes the recorded voice, extracts a poster and
refreshes the two SHA-256 addresses in ../manifest.json. Review the chapter times
in scripts/build-site.mjs and the captions in video/captions after timing changes.
Use PANDA_LOCAL_MEDIA=1 pnpm build from the site root for an offline preview.
Run pnpm build without that flag before deploying. Production Alchemy uploads both
objects using upload.sh.
