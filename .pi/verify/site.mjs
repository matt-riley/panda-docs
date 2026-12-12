import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const root = fileURLToPath(new URL("../../", import.meta.url));
const pin = readFileSync(join(root, "content.lock"), "utf8");
const source = resolve(root, process.env.PANDA_SOURCE ?? "../panda");

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), "panda-docs-check-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, "content.lock"), pin);
  mkdirSync(join(cwd, "video/captions"), { recursive: true });
  writeFileSync(join(cwd, "video/manifest.json"), "{}\n");
  const build = () =>
    execFileSync(process.execPath, [join(root, "scripts/build-site.mjs")], {
      cwd,
      env: { ...process.env, PANDA_SOURCE: source },
      encoding: "utf8",
      stdio: "pipe",
    });
  const page = (file) => readFileSync(join(cwd, "dist", file), "utf8");
  return { cwd, build, page };
}

test("build publishes the pinned Panda user guides with site links and no internal plans", (t) => {
  const { build, page } = fixture(t);
  build();
  assert.match(page("index.html"), /href="\/getting-started\/">/);
  assert.match(
    page("index.html"),
    new RegExp("github.com/matt-riley/panda/tree/" + pin.trim()),
  );
  const gettingStarted = page("getting-started/index.html");
  assert.match(gettingStarted, /brew install matt-riley\/tools\/panda/);
  assert.match(
    gettingStarted,
    /<code class="hljs language-sh"><span class="hljs-title function_">cargo<\/span> install <span class="hljs-params">--locked<\/span>/,
  );
  assert.match(
    page("model-providers/index.html"),
    /<code class="hljs language-json">.*<span class="hljs-attr">&quot;virtualModels&quot;<\/span>/s,
  );
  assert.match(
    gettingStarted,
    /href="\/model-providers\/">Provider and routing guide/,
  );
  assert.doesNotMatch(gettingStarted, /<video|initial-plan|Test and fuzz/);
  assert.match(
    page("sessions/index.html"),
    /href="\/workspaces\/#terminal-scrollback"/,
  );
  assert.match(page("workspaces/index.html"), /id="terminal-scrollback"/);
  assert.match(page("404.html"), /<h1>Page not found<\/h1>/);
});

test("an invalid source pin fails the build rather than using the checkout's current files", (t) => {
  const { cwd, build } = fixture(t);
  writeFileSync(join(cwd, "content.lock"), "main\n");
  assert.throws(build, /content\.lock.*40-character commit SHA/);
});

const video = {
  mp4: "https://media.example.com/sessions.3af20000.mp4",
  webm: "https://media.example.com/sessions.302c9e19.webm",
  poster: "https://media.example.com/sessions.723a8a22.jpg",
  captions: "sessions.en.vtt",
};
function manifest(cwd, route, entry) {
  writeFileSync(
    join(cwd, "video/manifest.json"),
    JSON.stringify({ [route]: entry }),
  );
}

test("a page with a video gets native controls, sources and same-origin captions", (t) => {
  const { cwd, build, page } = fixture(t);
  manifest(cwd, "/sessions/", video);
  const captions =
    "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nResume a session.\n";
  writeFileSync(join(cwd, "video/captions", video.captions), captions);
  build();
  const html = page("sessions/index.html");
  assert.match(
    html,
    /<video controls preload="none" playsinline poster="https:\/\/media\.example\.com\/sessions\.723a8a22\.jpg">/,
  );
  assert.match(
    html,
    /<source src="https:\/\/media\.example\.com\/sessions\.302c9e19\.webm" type="video\/webm">/,
  );
  assert.match(
    html,
    /<source src="https:\/\/media\.example\.com\/sessions\.3af20000\.mp4" type="video\/mp4">/,
  );
  assert.match(
    html,
    /<track kind="captions" src="\/assets\/video\/sessions\.en\.vtt" srclang="en"/,
  );
  assert.equal(page("assets/video/sessions.en.vtt"), captions);
  assert.doesNotMatch(page("index.html"), /<video/);
});

test("the build rejects unknown video routes, non-public URLs and missing captions", (t) => {
  const { cwd, build } = fixture(t);
  manifest(cwd, "/not-a-guide/", video);
  assert.throws(build, /unknown video page: \/not-a-guide\//);
  manifest(cwd, "/sessions/", {
    ...video,
    mp4: "http://media.example.com/example.mp4",
  });
  assert.throws(build, /mp4 must be a public HTTPS URL/);
  manifest(cwd, "/sessions/", video);
  assert.throws(build, /caption file not found: sessions\.en\.vtt/);
});

test("the Midnight Shift film, captions and chapters agree with the published assets", async () => {
  const { createHash } = await import("node:crypto");
  const entry = JSON.parse(readFileSync(join(root, "video/manifest.json")))[
    "/"
  ];
  for (const [key, file] of [
    ["mp4", "panda-demo.mp4"],
    ["poster", "poster.jpg"],
  ]) {
    const bytes = readFileSync(join(root, "video/demo", file));
    const digest = createHash("sha256")
      .update(bytes)
      .digest("hex")
      .slice(0, 12);
    assert.equal(
      entry[key],
      "https://panda-media.mattriley.tools/panda-demo." +
        digest +
        "." +
        file.split(".").pop(),
    );
  }
  const captions = readFileSync(
    join(root, "video/captions", entry.captions),
    "utf8",
  );
  const cues = [...captions.matchAll(/00:00:(\d+\.\d+) --> 00:00:(\d+\.\d+)/g)];
  assert.equal(cues.length, 22);
  let end = -1;
  for (const [, from, to] of cues) {
    assert.ok(end < Number(from) && Number(from) < Number(to));
    end = Number(to);
  }
  assert.ok(end <= 60);
});

test("sessions links to the demo only when the homepage has a player", (t) => {
  const { cwd, build, page } = fixture(t);
  const sessions = () => page("sessions/index.html");
  build();
  assert.ok(!sessions().includes('href="/#demo"'));

  manifest(cwd, "/", video);
  writeFileSync(
    join(cwd, "video/captions", video.captions),
    "WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nCheckout.\n",
  );
  build();
  assert.match(page("index.html"), /id="demo"/);
  assert.match(sessions(), /In <a href="\/#demo">the checkout demo<\/a>/);
});
