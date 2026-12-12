import { execFileSync } from "node:child_process";
import {
  cpSync,
  copyFileSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import { Marked, Parser, Renderer, TextRenderer, lexer } from "marked";

// highlight.js colours only shell builtins, so also mark each command word and its options.
hljs.registerLanguage("bash", (api) => {
  const language = bash(api);
  language.contains.push(
    {
      scope: "title.function",
      match:
        /(?<=^[ \t]*|[|&;][ \t]*)(?!(?:if|then|else|elif|fi|for|while|until|do|done|case|esac|function)\b)[A-Za-z_.\/][\w.\/+-]*(?![\w.\/+-]*=)/,
    },
    { scope: "params", match: /(?<=\s)--?[A-Za-z][\w-]*/ },
  );
  return language;
});
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);

const sha = readFileSync("content.lock", "utf8").trim();
if (!/^[0-9a-f]{40}$/.test(sha))
  throw new Error("content.lock must contain a 40-character commit SHA");
const source = resolve(process.env.PANDA_SOURCE ?? "../panda");
const repo = "https://github.com/matt-riley/panda";
function fromPanda(file) {
  try {
    return execFileSync("git", ["-C", source, "show", `${sha}:${file}`], {
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `Cannot read ${file} at Panda commit ${sha} in ${source}. Fetch that commit or set PANDA_SOURCE.`,
      { cause: error },
    );
  }
}

const guides = [
  {
    slug: "getting-started",
    title: "Getting started",
    sections: ["Run on macOS", "Offline session transfer on Linux"],
  },
  {
    slug: "sessions",
    title: "Sessions and tools",
    sections: ["Use a session", "Prompt, tools and sessions"],
  },
  {
    slug: "model-providers",
    title: "Model providers and routing",
    source: "docs/native-providers.md",
  },
  {
    slug: "workspaces",
    title: "Workspaces and terminal",
    source: "docs/terminal-workspaces.md",
  },
  {
    slug: "workspace-resources",
    title: "Workspace trust, packages and MCP",
    source: "docs/workspace-resources.md",
  },
  { slug: "codemode", title: "Codemode", sections: ["Codemode"] },
  { slug: "scripting", title: "Scripting and RPC", sections: ["Scripting"] },
  {
    slug: "configuration",
    title: "Configuration and diagnostics",
    sections: ["Settings and Markdown resources", "Offline diagnostics"],
  },
].map((page, i) => ({ ...page, page: i + 1, href: `/${page.slug}/` }));
const readme = lexer(fromPanda("README.md"));
const bySource = new Map(
  guides.filter((page) => page.source).map((page) => [page.source, page.href]),
);

function section(name) {
  const start = readme.findIndex(
    (t) => t.type === "heading" && t.depth === 2 && t.text === name,
  );
  if (start === -1)
    throw new Error(`Pinned Panda README is missing the section “${name}”`);
  const next = readme.findIndex(
    (t, i) => i > start && t.type === "heading" && t.depth <= 2,
  );
  return readme
    .slice(start, next === -1 ? undefined : next)
    .map((t) => t.raw)
    .join("")
    .trim();
}

const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );

// Highlight at build time; untagged or unknown languages stay plain text.
function highlight(code, lang) {
  const language = hljs.getLanguage(lang) ? lang : "";
  const html = language
    ? hljs.highlight(code, { language }).value
    : escape(code);
  return `<code${language ? ` class="hljs language-${escape(language)}"` : ""}>${html}</code>`;
}

function render(markdown, file) {
  // Heading ids must not collide with ids the page shell and artwork already use.
  const ids = new Set(
    Array.from(layout("", "").matchAll(/\sid="([^"]+)"/g), ([, id]) => id),
  );
  const outline = [];
  const text = new TextRenderer();
  const markdownRenderer = new Marked({
    renderer: {
      html({ text }) {
        return escape(text);
      },
      code({ text, lang }) {
        return `<pre>${highlight(text.replace(/\n$/, ""), (lang ?? "").split(/\s/)[0])}</pre>\n`;
      },
      table(token) {
        const table = Renderer.prototype.table.call(this, token);
        if (token.header.length < 3) return table;
        const label = token.header
          .map(({ tokens }) => Parser.parseInline(tokens, { renderer: text }))
          .join(", ");
        return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escape(label)}">${table}</div>\n`;
      },
      heading(token) {
        const label = Parser.parseInline(token.tokens, { renderer: text });
        const base =
          label
            .toLowerCase()
            .replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "")
            .replaceAll(" ", "-") || "section";
        let id = base;
        for (let i = 1; ids.has(id); i++) id = `${base}-${i}`;
        ids.add(id);
        if (token.depth === 2) {
          outline.push(`<a href="#${escape(id)}">${escape(label)}</a>`);
        }
        return `<h${token.depth} id="${escape(id)}">${this.parser.parseInline(token.tokens)}</h${token.depth}>`;
      },
      link(token) {
        const href = token.href.trim();
        let target = "#";
        if (href.startsWith("#") || /^(https?:\/\/|mailto:)/i.test(href)) {
          target = href;
        } else if (!href.startsWith("/") && !/^[a-z][\w+.-]*:/i.test(href)) {
          const [path, anchor] = href.split("#");
          const resolved = posix.join(posix.dirname(file), path);
          target =
            (bySource.get(resolved) ?? `${repo}/blob/${sha}/${resolved}`) +
            (anchor ? `#${anchor}` : "");
        }
        return `<a href="${escape(target)}">${this.parser.parseInline(token.tokens)}</a>`;
      },
    },
  });
  const body = markdownRenderer.parse(markdown);
  return { body, outline: outline.join("") };
}

const install =
  '<div class="command"><code>brew install matt-riley/tools/panda</code><button data-copy aria-label="Copy" hidden>Copy</button><span role="status"></span></div>';
const notes = {
  "getting-started":
    "Install Panda with Homebrew, connect a model and ask your first question from a project directory.",
  sessions:
    "Search for a phrase you remember with <code>:resume</code>. To reopen your latest session straight away, run <code>panda --continue</code>.",
  "model-providers":
    "Choose a provider, sign in and decide which model handles each request.",
  workspaces:
    "Switch between projects, recover a checkpoint or keep replies in your terminal scrollback.",
  "workspace-resources":
    "Check what a repository can load before you trust its instructions, packages or tool servers.",
  codemode:
    "See how Panda combines file searches, reads and edits in a single JavaScript call.",
  scripting:
    "Pipe a diff into Panda for a one-off review, or drive a conversation from another program.",
  configuration:
    "Check which settings Panda loaded, reload them and diagnose problems offline.",
};
function layout(title, content, current = "") {
  const home = current === "/";
  const nav = guides
    .map(
      ({ href, title, page }) =>
        `<li><a href="${href}"${current === href ? ' aria-current="page"' : ""}><span>0${page}</span> ${escape(title)}</a></li>`,
    )
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${home ? "Panda · Coding in the macOS terminal" : escape(title) + " · Panda Docs"}</title>
<meta name="description" content="${home ? "Use Panda to track down bugs, edit code and run tests in your Mac’s terminal. Resume saved conversations in your project." : escape(title) + " — Panda documentation for the macOS terminal."}">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body class="${home ? "home" : "guide"}">
<a class="skip" href="#main">Skip to content</a>
<header class="mast"><div class="wrap">
<a class="brand" href="/">Panda</a>
<nav aria-label="Main">${players.has("/") ? '<a href="/#demo">Demo</a>' : ""}<a href="/#guides">Guides</a><a href="${repo}/tree/${sha}">GitHub</a></nav>
</div></header>
<div class="shell">
${home ? "" : `<nav class="toc" aria-label="Guides"><a href="/#guides">All guides</a><ul>${nav}</ul></nav>`}
<main id="main">${content}</main>
</div>
<script src="/assets/site.js" defer></script>
</body></html>`;
}

const manifest = JSON.parse(readFileSync("video/manifest.json", "utf8"));
if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
  throw new Error("video/manifest.json must be an object keyed by page URL");
}
const players = new Map();
const captions = new Map();
const pages = new Set(["/", ...guides.map(({ href }) => href)]);
function mediaUrl(value, field, page) {
  const url = typeof value === "string" ? URL.parse(value) : null;
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      `${page}: ${field} must be a public HTTPS URL without a query or fragment`,
    );
  }
  return escape(url.href);
}
for (const [page, entry] of Object.entries(manifest)) {
  if (!pages.has(page)) throw new Error(`unknown video page: ${page}`);
  if (!entry || typeof entry !== "object" || Array.isArray(entry))
    throw new Error(`${page}: expected a video entry`);
  const remoteMP4 = mediaUrl(entry.mp4, "mp4", page);
  const preview = process.env.PANDA_LOCAL_MEDIA === "1" && page === "/";
  const mp4 = preview ? "/assets/video/panda-demo.mp4" : remoteMP4;
  const webm =
    entry.webm === undefined ? "" : mediaUrl(entry.webm, "webm", page);
  const remotePoster =
    entry.poster === undefined ? "" : mediaUrl(entry.poster, "poster", page);
  const poster = preview ? "/assets/video/poster.jpg" : remotePoster;
  if (
    typeof entry.captions !== "string" ||
    !/^[a-z0-9][a-z0-9._-]*\.vtt$/i.test(entry.captions)
  ) {
    throw new Error(
      `${page}: captions must name a .vtt file in video/captions/`,
    );
  }
  const file = entry.captions;
  let vtt;
  try {
    vtt = readFileSync(join("video/captions", file), "utf8");
  } catch (error) {
    throw new Error(`${page}: caption file not found: ${file}`, {
      cause: error,
    });
  }
  if (!/^\uFEFF?WEBVTT(?:[ \t][^\r\n]*)?\r?\n/.test(vtt))
    throw new Error(`${page}: ${file} is not WebVTT`);
  captions.set(`assets/video/${file}`, vtt);
  const transcript = vtt
    .split(/\r?\n\r?\n/)
    .slice(1)
    .map((cue) => cue.split(/\r?\n/).slice(1).join(" "))
    .join(" ");
  players.set(
    page,
    `<div class="film"><video controls preload="none" playsinline${page === "/" ? ' aria-labelledby="film-title"' : ""}${poster ? ` poster="${poster}"` : ""}>
    ${webm ? `<source src="${webm}" type="video/webm">` : ""}
    <source src="${mp4}" type="video/mp4">
    <track kind="captions" src="/assets/video/${file}" srclang="en" label="English">
    <a href="${mp4}">Open the MP4 video</a>
  </video>
  ${
    page === "/"
      ? `<div class="chapters" aria-label="Video chapters">
    ${[
      [0, "The bug"],
      [8.76, "Plan"],
      [28.32, "Edit"],
      [39.24, "Test"],
      [45.16, "Resume"],
    ]
      .map(
        ([time, label]) =>
          `<button data-time="${time}" hidden>${label}</button>`,
      )
      .join("")}
  </div>`
      : ""
  }
  <details><summary>Read the transcript</summary><p>${escape(transcript)}</p></details></div>`,
  );
}

const landing = `<section class="cover"><div class="wrap">
  <div class="portrait">
    <img src="/assets/panda.webp" width="1280" height="1280" fetchpriority="high" alt="Panda, a black-and-white cat with a moustache, at the keyboard.">
    <button class="nose" aria-label="Boop Panda’s nose" hidden></button>
    <span role="status"></span>
  </div>
  <div class="intro">
    <h1>Pick up <span>where you</span> <em>left off.</em></h1>
    <p>Ask Panda to track down a bug, edit your code and run the tests from your Mac’s terminal. Come back tomorrow and carry on in the same conversation.</p>
    ${install}
    <a href="/getting-started/">Set up your first session</a>
  </div>
</div></section>
<div class="wrap">
${
  players.has("/")
    ? `<section id="demo">
  <div><h2 id="film-title">The empty basket bug</h2>
  <p>An empty basket gets free delivery. Add a £60 book and the shop charges £3.99 for postage.</p>
  <p>Watch Panda read <code>pricing.rb</code>, edit one line and run four tests. Then reopen the conversation with <code>:resume</code>.</p>
  <p><small>Recorded in Panda with a scripted local model and a sample checkout.</small></p>
  <a href="/sessions/">Find a saved conversation</a></div>
  ${players.get("/")}
</section>`
    : ""
}
<section id="guides">
  <div><h2>Guides</h2><div class="scene books"></div></div>
  <ol>${guides.map((page) => `<li><a href="${page.href}"><span>0${page.page}</span>${page.title}</a><p>${notes[page.slug]}</p></li>`).join("")}</ol>
</section></div>`;

const outputs = new Map([
  ["index.html", layout("Panda", landing, "/")],
  [
    "404.html",
    layout(
      "Page not found",
      `<div class="not-found"><div class="scene sink" role="img" aria-label="Panda sitting in the kitchen sink"></div><h1>Page not found</h1><p>We found Panda in the sink. Still looking for that page.</p><p><a href="/">Back to Panda documentation</a></p></div>`,
    ),
  ],
  ...captions,
]);
for (const [i, page] of guides.entries()) {
  const markdown = page.sections
    ? page.sections.map(section).join("\n\n")
    : fromPanda(page.source).replace(/^# [^\n]+\r?\n+/, "");
  const file = page.source ?? "README.md";
  const link = `${repo}/blob/${sha}/${file}`;
  const prev = guides[i - 1];
  const next = guides[i + 1];
  const turn = [
    prev
      ? `<a class="turn-prev" href="${prev.href}"><span aria-hidden="true">←</span> p${prev.page}. ${escape(prev.title)}</a>`
      : "",
    next
      ? `<a class="turn-next" href="${next.href}">Next · p${next.page}. ${escape(next.title)} <span aria-hidden="true">→</span></a>`
      : "",
  ].join("");
  const { body, outline } = render(markdown, file);
  const illustration = [
    "books",
    "search",
    "cables",
    "books",
    "search",
    "cables",
    "books",
    "search",
  ][i];
  const content = `<article>
    <header class="page-cover">
      <div class="scene ${illustration}"></div>
      <small>GUIDE 0${page.page} / 08</small>
      <h1>${escape(page.title)}</h1>
      <p>${notes[page.slug]}</p>
      ${
        page.slug === "getting-started"
          ? `${install}
      <ol class="first-run">
        <li>Check the install with <code>panda --version</code>.</li>
        <li>Choose a <a href="/model-providers/">model provider</a> and set its API key in your shell. Panda uses DeepSeek by default.</li>
        <li>Open your project directory and run <code>panda</code>. Your prompts go to the selected provider. Panda saves the conversation on your Mac.</li>
        <li>Press <kbd>Esc</kbd>, type <code>:plan</code> and press <kbd>Enter</kbd>. Press <kbd>i</kbd> and ask “How do I run the tests in this project?”</li>
      </ol>`
          : ""
      }
      ${page.slug === "sessions" && players.has("/") ? `<p>In <a href="/#demo">the checkout demo</a>, the words <strong>empty basket</strong> bring back the original question, the change to <code>pricing.rb</code> and four passing tests.</p>` : ""}
    </header>
    ${players.get(page.href) ?? ""}
    ${outline ? `<details class="outline"><summary>On this page</summary>${outline}</details>` : ""}
    ${body}
    <footer>
      <nav class="turn" aria-label="Pages">${turn}</nav>
      <p><a href="${link}">View source at <code>${sha.slice(0, 7)}</code></a></p>
    </footer>
  </article>`;
  outputs.set(
    `${page.slug}/index.html`,
    layout(page.title, content, page.href),
  );
}

rmSync("dist", { force: true, recursive: true });
for (const [path, content] of outputs) {
  const dest = join("dist", path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
cpSync(new URL("assets/", import.meta.url), "dist/assets", { recursive: true });
if (process.env.PANDA_LOCAL_MEDIA === "1" && players.has("/")) {
  for (const name of ["poster.jpg", "panda-demo.mp4"])
    copyFileSync("video/demo/" + name, "dist/assets/video/" + name);
}
copyFileSync(new URL("site.css", import.meta.url), "dist/assets/site.css");
copyFileSync(new URL("site.js", import.meta.url), "dist/assets/site.js");
console.log(
  `Built ${guides.length + 1} Panda documentation pages from ${sha.slice(0, 7)}.`,
);
