import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, posix, resolve } from "node:path";
import { Marked, Parser, TextRenderer, lexer } from "marked";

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
  { slug: "getting-started", title: "Getting started", sections: ["Run on macOS", "Offline session transfer on Linux"] },
  { slug: "sessions", title: "Sessions and tools", sections: ["Use a session", "Prompt, tools and sessions"] },
  { slug: "model-providers", title: "Model providers and routing", source: "docs/native-providers.md" },
  { slug: "workspaces", title: "Workspaces and terminal", source: "docs/terminal-workspaces.md" },
  { slug: "workspace-resources", title: "Workspace trust, packages and MCP", source: "docs/workspace-resources.md" },
  { slug: "codemode", title: "Codemode", sections: ["Codemode"] },
  { slug: "scripting", title: "Scripting and RPC", sections: ["Scripting"] },
  { slug: "configuration", title: "Configuration and diagnostics", sections: ["Settings and Markdown resources", "Offline diagnostics"] },
].map((page) => ({ ...page, href: `/${page.slug}/` }));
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

function render(markdown, file) {
  const ids = new Set(["main"]);
  const text = new TextRenderer();
  const markdownRenderer = new Marked({ renderer: {
    html({ text }) { return escape(text); },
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

function layout(title, content, current = "") {
  const nav = guides.map(({ href, title }) =>
    `<li><a href="${href}"${current === href ? ' aria-current="page"' : ""}>${escape(title)}</a></li>`).join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title === "Panda" ? "Panda · Docs" : escape(title) + " · Panda Docs"}</title>
<meta name="description" content="Documentation for Panda, a Rust coding harness with a macOS terminal host.">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header"><div>
  <a class="brand" href="/"><span aria-hidden="true">P</span> Panda <small>Docs</small></a>
  <a class="source" href="${repo}/tree/${sha}">Panda on GitHub</a>
</div></header>
<div class="shell">
  <nav aria-label="Documentation"><p>Documentation</p><ul>${nav}</ul></nav>
  <main id="main">${content}</main>
</div>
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

const landing = `<div class="hero">
<p class="eyebrow">Local sessions · macOS terminal</p>
<h1>Panda documentation</h1>
<p class="lede">Panda is a coding harness written in Rust. Run it in a macOS terminal to work with models, use workspace tools under Seatbelt, and pick up conversations saved on your machine.</p>
<a class="button" href="/getting-started/">Get started <span aria-hidden="true">→</span></a>
</div>
<div class="terminal"><div aria-hidden="true">TERMINAL · INSTALL</div><pre><code>brew install matt-riley/tools/panda
panda --version</code></pre></div>
${players.get("/") ?? ""}
<h2>Find your workflow</h2>
<ul class="cards">
  <li><a href="/sessions/"><strong>Work in a session</strong><span>Plan a change, run tools, and resume where you left off.</span></a></li>
  <li><a href="/model-providers/"><strong>Connect a model</strong><span>Choose a provider or configure model routing.</span></a></li>
  <li><a href="/workspace-resources/"><strong>Set up a workspace</strong><span>Manage trust, Markdown packages, and MCP servers.</span></a></li>
</ul>`;

const outputs = new Map([
  ["index.html", layout("Panda", landing, "/")],
  ["404.html", layout("Page not found", '<h1>Page not found</h1><p><a href="/">Back to Panda documentation</a></p>')],
  ...captions,
]);
for (const page of guides) {
  const markdown = page.sections
    ? page.sections.map(section).join("\n\n")
    : fromPanda(page.source).replace(/^# [^\n]+\r?\n+/, "");
  const file = page.source ?? "README.md";
  const link = `${repo}/blob/${sha}/${file}`;
  const content = `<article><h1>${escape(page.title)}</h1>${players.get(page.href) ?? ""}${render(markdown, file)}
    <footer><a href="${link}">View source at <code>${sha.slice(0, 7)}</code></a></footer></article>`;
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
console.log(`Built ${guides.length + 1} Panda documentation pages from ${sha.slice(0, 7)}.`);
