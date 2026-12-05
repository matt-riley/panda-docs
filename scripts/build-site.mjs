import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import { Marked, Parser, Renderer, TextRenderer, lexer } from "marked";
import * as art from "./art.mjs";

// highlight.js colours only shell builtins, so also mark each command word and its options.
hljs.registerLanguage("bash", (api) => {
  const language = bash(api);
  language.contains.push(
    {
      scope: "title.function",
      match: /(?<=^[ \t]*|[|&;][ \t]*)(?!(?:if|then|else|elif|fi|for|while|until|do|done|case|esac|function)\b)[A-Za-z_.\/][\w.\/+-]*(?![\w.\/+-]*=)/,
    },
    { scope: "params", match: /(?<=\s)--?[A-Za-z][\w-]*/ },
  );
  return language;
});
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);

const sha = readFileSync("content.lock", "utf8").trim();
if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error("content.lock must contain a 40-character commit SHA");
const source = resolve(process.env.PANDA_SOURCE ?? "../panda");
const repo = "https://github.com/matt-riley/panda";
function fromPanda(file) {
  try {
    return execFileSync("git", ["-C", source, "show", `${sha}:${file}`], { encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    throw new Error(`Cannot read ${file} at Panda commit ${sha} in ${source}. Fetch that commit or set PANDA_SOURCE.`, { cause: error });
  }
}

const guides = [
  { slug: "getting-started", title: "Getting started", note: "macOS setup and offline transfers on Linux", sections: ["Run on macOS", "Offline session transfer on Linux"] },
  { slug: "sessions", title: "Sessions and tools", note: "resume a local session", sections: ["Use a session", "Prompt, tools and sessions"] },
  { slug: "model-providers", title: "Model providers and routing", note: "connect your model", source: "docs/native-providers.md" },
  { slug: "workspaces", title: "Workspaces and terminal", note: "terminal scrollback", source: "docs/terminal-workspaces.md" },
  { slug: "workspace-resources", title: "Workspace trust, packages and MCP", note: "review a checkout before trusting it", source: "docs/workspace-resources.md" },
  { slug: "codemode", title: "Codemode", note: "combine tools in JavaScript", sections: ["Codemode"] },
  { slug: "scripting", title: "Scripting and RPC", note: "use --print in a pipeline", sections: ["Scripting"] },
  { slug: "configuration", title: "Configuration and diagnostics", note: "settings and offline diagnostics", sections: ["Settings and Markdown resources", "Offline diagnostics"] },
].map((page, i) => ({ ...page, page: i + 1, href: `/${page.slug}/` }));
const readme = lexer(fromPanda("README.md"));
const bySource = new Map(guides.filter((page) => page.source).map((page) => [page.source, page.href]));

function section(name) {
  const start = readme.findIndex((t) => t.type === "heading" && t.depth === 2 && t.text === name);
  if (start === -1) throw new Error(`Pinned Panda README is missing the section “${name}”`);
  const next = readme.findIndex((t, i) => i > start && t.type === "heading" && t.depth <= 2);
  return readme.slice(start, next === -1 ? undefined : next).map((t) => t.raw).join("").trim();
}

const escape = (value) => value.replace(/[&<>"']/g, (c) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[c]);

// Highlight at build time; untagged or unknown languages stay plain text.
function highlight(code, lang) {
  const language = hljs.getLanguage(lang) ? lang : "";
  const html = language ? hljs.highlight(code, { language }).value : escape(code);
  return `<code${language ? ` class="hljs language-${escape(language)}"` : ""}>${html}</code>`;
}

function render(markdown, file) {
  // Heading ids must not collide with ids the page shell and artwork already use.
  const ids = new Set(Array.from(layout("", "").matchAll(/\sid="([^"]+)"/g), ([, id]) => id));
  const text = new TextRenderer();
  const markdownRenderer = new Marked({ renderer: {
    html({ text }) { return escape(text); },
    code({ text, lang }) {
      return `<pre>${highlight(text.replace(/\n$/, ""), (lang ?? "").split(/\s/)[0])}</pre>\n`;
    },
    table(token) {
      const table = Renderer.prototype.table.call(this, token);
      if (token.header.length < 3) return table;
      const label = token.header.map(({ tokens }) => Parser.parseInline(tokens, { renderer: text })).join(", ");
      return `<div class="table-scroll" tabindex="0" role="region" aria-label="${escape(label)}">${table}</div>\n`;
    },
    heading(token) {
      const label = Parser.parseInline(token.tokens, { renderer: text });
      const base = label.toLowerCase().replace(/[^\p{L}\p{M}\p{N}_ -]/gu, "").replaceAll(" ", "-") || "section";
      let id = base;
      for (let i = 1; ids.has(id); i++) id = `${base}-${i}`;
      ids.add(id);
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
        target = (bySource.get(resolved) ?? `${repo}/blob/${sha}/${resolved}`) + (anchor ? `#${anchor}` : "");
      }
      return `<a href="${escape(target)}">${this.parser.parseInline(token.tokens)}</a>`;
    },
  } });
  return markdownRenderer.parse(markdown);
}

const strips = (text) => text.split(/\s+/).map((word) => `<span class="strip">${escape(word)}</span>`).join(" ");

function layout(title, content, current = "") {
  const nav = guides.map(({ href, title, page }) =>
    `<li><a href="${href}"${current === href ? ' aria-current="page"' : ""}><span class="pg">p${page}.</span> <span class="toc-title">${escape(title)}</span>${current === href ? '<span class="here" aria-hidden="true">← you are here</span>' : ""}</a></li>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title === "Panda" ? "Panda · Docs" : escape(title) + " · Panda Docs"}</title>
<meta name="description" content="Documentation for Panda, a Rust coding harness with a macOS terminal host.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Courier+Prime:wght@400;700&family=Libre+Baskerville:wght@400;700&family=Permanent+Marker&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
${art.sprite}
<a class="skip" href="#main">Skip to content</a>
<div class="zine-booklet">
  <span class="staple staple-a" aria-hidden="true"></span>
  <span class="staple staple-b" aria-hidden="true"></span>
  <header class="site-header"><div>
    <a class="brand" href="/">${art.brandCat}<span class="brand-text"><span class="brand-name">panda docs</span><span class="brand-vol">vol 1: a zine about a coding harness</span></span></a>
    <a class="source" href="${repo}/tree/${sha}">GitHub <span aria-hidden="true">↗</span></a>
  </div></header>
  <div class="shell">
    <nav class="toc" aria-label="Documentation">
      <div class="toc-head">
        <p class="toc-heading">Table of Contents</p>
        ${art.contentsTable}
        <span class="toc-doodles" aria-hidden="true">${art.doodle("star", "c-violet")}${art.doodle("sparkle")}${art.doodle("heart", "c-red")}${art.doodle("spiral", "c-blue")}</span>
      </div>
      <ul>${nav}</ul>
      <aside class="cloud-note" aria-label="Desk note">
        <p>Panda saves your local sessions on disk.</p>
      </aside>
    </nav>
    <main id="main">${content}</main>
  </div>
</div>
<script src="/assets/site.js" defer></script>
</body>
</html>
`;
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
  if (!url || url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new Error(`${page}: ${field} must be a public HTTPS URL without a query or fragment`);
  }
  return escape(url.href);
}
for (const [page, entry] of Object.entries(manifest)) {
  if (!pages.has(page)) throw new Error(`unknown video page: ${page}`);
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new Error(`${page}: expected a video entry`);
  const mp4 = mediaUrl(entry.mp4, "mp4", page);
  const webm = entry.webm === undefined ? "" : mediaUrl(entry.webm, "webm", page);
  const poster = entry.poster === undefined ? "" : mediaUrl(entry.poster, "poster", page);
  if (typeof entry.captions !== "string" || !/^[a-z0-9][a-z0-9._-]*\.vtt$/i.test(entry.captions)) {
    throw new Error(`${page}: captions must name a .vtt file in video/captions/`);
  }
  const file = entry.captions;
  let vtt;
  try {
    vtt = readFileSync(join("video/captions", file), "utf8");
  } catch (error) {
    throw new Error(`${page}: caption file not found: ${file}`, { cause: error });
  }
  if (!/^\uFEFF?WEBVTT(?:[ \t][^\r\n]*)?\r?\n/.test(vtt)) throw new Error(`${page}: ${file} is not WebVTT`);
  captions.set(`assets/video/${file}`, vtt);
  players.set(page, `<video controls preload="none"${poster ? ` poster="${poster}"` : ""}>
    ${webm ? `<source src="${webm}" type="video/webm">` : ""}
    <source src="${mp4}" type="video/mp4">
    <track kind="captions" src="/assets/video/${file}" srclang="en" label="English">
    <a href="${mp4}">Open the MP4 video</a>
  </video>`);
}

const pageOf = (slug) => guides.find((page) => page.slug === slug).page;
const landing = `<section class="cover-spread">
  <div class="cover-xerox">
    ${art.xeroxCables}
    <h1 class="ransom">${strips("Panda Docs")}</h1>
    <p class="strip strip-issue">Issue #1</p>
    <p class="strip strip-sub">A Cat Stuck in Your Terminal</p>
    <p class="cover-lede">A Rust coding harness for the macOS terminal. Work with models, run workspace tools under Seatbelt, and resume local sessions.</p>
    <p class="cover-cta"><a class="button" href="/getting-started/">Get started <span aria-hidden="true">→</span></a></p>
    <p class="strip strip-by">By Panda (the cat)</p>
  </div>
  <figure class="cover-sketch" data-panda-hero>
    <figcaption class="sketch-title"><span class="sketch-name">panda docs</span><span class="sketch-vol">vol 1: things I noticed while knocking stuff off the desk</span></figcaption>
    <div class="sketch-art">
      ${art.crayonPanda}
      <button class="boop-nose" type="button" data-boop-nose aria-label="Boop Panda's nose"></button>
      <span class="boop-toast" data-boop-toast role="status" aria-live="polite"></span>
    </div>
    <p class="sketch-byline" aria-hidden="true">a zine<br>by<br>panda</p>
    <p class="boop-hint" aria-hidden="true">boop the nose! ${art.doodle("arrow")}</p>
  </figure>
</section>
<div class="desk-shelf" data-panda-desk>
  <div class="desk-ledge">
    ${art.pandaPaw}
    <button class="desk-item" type="button" data-desk-item="mug" data-knocked="false" aria-pressed="false" aria-label="Coffee mug on desk">${art.mug}</button>
    <button class="desk-item" type="button" data-desk-item="plant" data-knocked="false" aria-pressed="false" aria-label="Potted succulent on desk">${art.plant}</button>
    <button class="desk-item" type="button" data-desk-item="pencil" data-knocked="false" aria-pressed="false" aria-label="Pen cup on desk">${art.pencilCup}</button>
  </div>
  <div class="desk-caption">
    <p data-desk-status aria-live="polite">Choose a desk item for Panda to knock over.</p>
    <button class="desk-reset" type="button" data-desk-reset hidden>Tidy the desk</button>
  </div>
</div>
<div class="install">
  <p class="scrawl scrawl-install" aria-hidden="true">copy this first ${art.doodle("arrow")}</p>
  <div class="terminal">
    <div class="terminal-bar">
      <span>Install with Homebrew</span>
      <button class="copy-btn" type="button" data-copy-install="brew install matt-riley/tools/panda">Copy</button>
    </div>
    <pre>${highlight("brew install matt-riley/tools/panda\npanda --version", "bash")}</pre>
  </div>
</div>
${players.get("/") ?? ""}
<h2>Guides by task</h2>
<ul class="cards">
  <li class="card-lined"><a href="/sessions/"><span class="card-page">see p${pageOf("sessions")}</span><strong>Work in a session</strong><span>Plan a change, run tools, and resume the session later.</span></a></li>
  <li class="card-pink"><a href="/model-providers/"><span class="card-page">see p${pageOf("model-providers")}</span><strong>Connect a model</strong><span>Choose a provider or configure model routing.</span></a></li>
  <li class="card-graph"><a href="/workspace-resources/"><span class="card-page">see p${pageOf("workspace-resources")}</span><strong>Set up a workspace</strong><span>Manage trust, Markdown packages, and MCP servers.</span></a></li>
</ul>
<aside class="hey-box" aria-label="Thanks">
  <p><strong>thanks</strong> for picking up Panda</p>
  <span class="hey-doodles" aria-hidden="true">${art.doodle("star", "c-yellow")}${art.doodle("sparkle", "c-blue")}${art.doodle("star", "c-green")}</span>
</aside>`;

const outputs = new Map([
  ["index.html", layout("Panda", landing, "/")],
  ["404.html", layout("Page not found", `<div class="not-found">${art.notFoundCat}<h1>Page not found</h1><p>Panda may have swatted this page off the desk.</p><p><a href="/">Back to Panda documentation</a></p></div>`)],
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
    prev ? `<a class="turn-prev" href="${prev.href}"><span aria-hidden="true">←</span> p${prev.page}. ${escape(prev.title)}</a>` : "",
    next ? `<a class="turn-next" href="${next.href}">turn the page: p${next.page}. ${escape(next.title)} <span aria-hidden="true">→</span></a>` : "",
  ].join("");
  const content = `<article>
    <header class="page-cover">
      ${art.xeroxCables}
      <p class="page-tag">p${page.page}</p>
      <h1>${strips(page.title)}</h1>
      <p class="page-note" aria-hidden="true">${escape(page.note)}</p>
    </header>
    ${players.get(page.href) ?? ""}${render(markdown, file)}
    <footer>
      <nav class="turn" aria-label="Pages">${turn}</nav>
      <p class="colophon"><a href="${link}">View source at <code>${sha.slice(0, 7)}</code></a>${art.pawPrint}</p>
      <span class="page-star" aria-hidden="true">${art.doodle("star")}<span>${page.page}</span></span>
    </footer>
  </article>`;
  outputs.set(`${page.slug}/index.html`, layout(page.title, content, page.href));
}

rmSync("dist", { force: true, recursive: true });
for (const [path, content] of outputs) {
  const dest = join("dist", path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
mkdirSync("dist/assets", { recursive: true });
copyFileSync(new URL("site.css", import.meta.url), "dist/assets/site.css");
copyFileSync(new URL("site.js", import.meta.url), "dist/assets/site.js");
console.log(`Built ${guides.length + 1} Panda documentation pages from ${sha.slice(0, 7)}.`);
