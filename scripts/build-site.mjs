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

// Hand-sketched DIY zine tuxedo cat illustrations (graphite/marker ink feel)
const brandCatSvg = `<svg class="brand-mark" viewBox="0 0 46 46" aria-hidden="true">
  <path d="M9 18 L6 5 L18 11 C21 10 25 10 28 11 L40 5 L37 18 C40 22 40 28 37 33 C34 39 29 41 23 41 C16 41 11 38 8 33 C6 28 6 22 9 18 Z" fill="#141413" stroke="#141413" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M11 15 L10 9 L16 12.5 Z" fill="#fbf9f4"/>
  <path d="M35 15 L36 9 L30 12.5 Z" fill="#fbf9f4"/>
  <path d="M14 28 C14 23.5 18.5 22 23 20.5 C27.5 22 32 23.5 32 28 C32 34.5 28 39.5 23 39.5 C18 39.5 14 34.5 14 28 Z" fill="#fbf9f4"/>
  <circle cx="16" cy="22" r="3.6" fill="#fbf9f4" stroke="#141413" stroke-width="1.3"/>
  <circle cx="30" cy="21.5" r="3.9" fill="#fbf9f4" stroke="#141413" stroke-width="1.3"/>
  <circle cx="16.5" cy="22.2" r="1.9" fill="#141413"/>
  <circle cx="29.4" cy="21.3" r="2.1" fill="#141413"/>
  <path d="M20.5 27 L25.5 27 L23 29.6 Z" fill="#d96457"/>
  <path d="M23 29.6 C22.8 31.6 21 32.4 19.5 31.6 M23 29.6 C23.2 31.6 25 32.4 26.5 31.6" fill="none" stroke="#141413" stroke-width="1.4" stroke-linecap="round"/>
  <path d="M12 28 L3 26.5 M12 31 L4 32.5 M34 28 L43 26.5 M34 31 L42 32.5" stroke="#141413" stroke-width="1.3" stroke-linecap="round"/>
</svg>`;

// Raw hand-drawn charcoal-hatched Panda portrait (inspired by ref2's sketchy animal cover)
const pandaSketchSvg = `<svg viewBox="0 0 240 210" aria-hidden="true">
  <!-- Rough scribbled charcoal backdrop hatching (ref2 aesthetic) -->
  <g stroke="#1b1b19" stroke-linecap="round" opacity="0.88">
    <path d="M26 164 L30 72 M33 166 L36 60 M40 165 L44 48 M47 166 L52 38 M55 166 L59 32 M63 165 L66 24 M71 166 L74 28 M79 165 L82 22 M87 166 L90 18 M95 166 L98 16 M103 165 L106 14 M111 166 L114 12 M119 166 L122 14 M127 165 L130 16 M135 166 L138 20 M143 165 L146 22 M151 166 L155 28 M159 165 L163 34 M167 166 L171 42 M175 165 L179 52 M183 166 L187 64 M191 165 L195 76 M199 166 L203 86 M207 165 L210 98" stroke-width="5.2"/>
    <path d="M22 162 L214 162 M18 167 L220 166 M24 156 L210 158" stroke-width="3.2"/>
    <path d="M38 118 L43 52 M68 122 L72 26 M114 110 L118 10 M162 124 L167 36 M194 134 L199 78" stroke-width="2.6"/>
  </g>
  <!-- Hand-drawn silhouette of Panda sitting daftly -->
  <path d="M68 78 L58 34 L94 52 C108 47 132 47 146 52 L182 32 L172 78 C184 96 186 124 178 148 L186 178 L54 178 L62 148 C54 124 56 96 68 78 Z" fill="#141413" stroke="#111110" stroke-width="3" stroke-linejoin="round"/>
  <!-- Rough sketchy double-stroke outline -->
  <path d="M66 79 L56 32 L95 50 C109 45 131 45 145 50 L184 30 L174 79" fill="none" stroke="#fbf9f4" stroke-width="1.6" stroke-dasharray="9 4" opacity="0.55"/>
  <!-- Inner ears -->
  <path d="M70 68 L65 44 L87 55 Z" fill="#f3c6be" stroke="#111110" stroke-width="1.8" stroke-linejoin="round"/>
  <path d="M170 68 L175 43 L153 55 Z" fill="#f3c6be" stroke="#111110" stroke-width="1.8" stroke-linejoin="round"/>
  <!-- White tuxedo face blaze, muzzle & chest bib -->
  <path d="M84 120 C84 98 103 92 120 79 C137 92 156 98 156 120 C156 142 152 162 156 178 L84 178 C88 162 84 142 84 120 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.4"/>
  <!-- Sketchy fur hatch marks on white chest -->
  <path d="M104 146 L102 156 M111 148 L110 158 M132 145 L134 155 M126 154 L127 164" stroke="#141413" stroke-width="1.8" stroke-linecap="round"/>
  <!-- Asymmetrical tuxedo chin smudge -->
  <path d="M126 128 C132 126 138 130 135 135 C131 138 124 134 126 128 Z" fill="#141413"/>
  <!-- Goofy uneven wide-set eyes -->
  <circle cx="93" cy="96" r="14" fill="#fbf9f4" stroke="#111110" stroke-width="2.6"/>
  <circle cx="147" cy="94" r="15.5" fill="#fbf9f4" stroke="#111110" stroke-width="2.6"/>
  <g class="panda-pupil">
    <circle cx="96" cy="97" r="6.8" fill="#111110"/>
    <circle cx="144" cy="93.5" r="7.2" fill="#111110"/>
    <circle cx="98.2" cy="94.5" r="2.2" fill="#fbf9f4"/>
    <circle cx="146.5" cy="91" r="2.4" fill="#fbf9f4"/>
  </g>
  <!-- Boopable terracotta-pink nose -->
  <path d="M111 108 Q120 105 129 108 L120 118 Z" fill="#d96457" stroke="#111110" stroke-width="1.8" stroke-linejoin="round"/>
  <!-- Daft crooked cat smile -->
  <path d="M120 118 C119 124 113 126 108 123 M120 118 C121 124 127 126 132 123" fill="none" stroke="#111110" stroke-width="2.3" stroke-linecap="round"/>
  <!-- Scruffy hand-drawn whiskers -->
  <g stroke="#111110" stroke-width="2" stroke-linecap="round">
    <path d="M77 108 L30 100 M75 115 L26 117 M79 122 L34 131"/>
    <path d="M163 108 L210 100 M165 115 L214 118 M161 122 L206 132"/>
  </g>
  <!-- Sketched white tuxedo paws resting on the bottom line -->
  <path d="M64 176 C64 162 94 162 94 176 L94 188 L64 188 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M74 177 L74 187 M84 177 L84 187" stroke="#111110" stroke-width="2" stroke-linecap="round"/>
  <path d="M146 176 C146 162 176 162 176 176 L176 188 L146 188 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.5" stroke-linejoin="round"/>
  <path d="M156 177 L156 187 M166 177 L166 187" stroke="#111110" stroke-width="2" stroke-linecap="round"/>
  <!-- Rough hand-drawn ground line & pebble dots (ref2 bottom border nod) -->
  <path d="M12 189 L228 187" stroke="#111110" stroke-width="2.6" stroke-linecap="round"/>
  <circle cx="32" cy="199" r="3.2" fill="none" stroke="#111110" stroke-width="1.6"/>
  <circle cx="56" cy="201" r="2.6" fill="none" stroke="#111110" stroke-width="1.6"/>
  <circle cx="192" cy="198" r="3" fill="none" stroke="#111110" stroke-width="1.6"/>
  <circle cx="212" cy="201" r="2.4" fill="none" stroke="#111110" stroke-width="1.6"/>
</svg>`;

const mugSvg = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M44 25 H51 C55 25 57.5 28.5 57.5 33.5 C57.5 38.5 55 42 50.5 42 H44" fill="none" stroke="#111110" stroke-width="2.8" stroke-linecap="round"/>
  <path d="M14 21 L45 19 L44 56 L15 56 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M15 32 L44.5 31 L44.3 41 L15 41.5 Z" fill="#f3c6be" stroke="#111110" stroke-width="2"/>
  <path d="M22 14 C21 9 26 9 25 5 M32 14 C31 9 36 9 35 6" fill="none" stroke="#111110" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const plantSvg = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M32 34 C23 31 17 22 20 14 C27 16 32 23 32 34 Z" fill="#141413" stroke="#111110" stroke-width="2"/>
  <path d="M32 34 C41 31 47 22 44 14 C37 16 32 23 32 34 Z" fill="#2b2a28" stroke="#111110" stroke-width="2"/>
  <path d="M32 34 C28 21 31 10 33 7 C36 12 37 22 32 34 Z" fill="#141413" stroke="#111110" stroke-width="2"/>
  <path d="M17 34 L47 33 L42 56 L21 56 Z" fill="#d96457" stroke="#111110" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M14 31 L50 30 L49 36 L15 37 Z" fill="#d96457" stroke="#111110" stroke-width="2.4" stroke-linejoin="round"/>
</svg>`;

const pencilCupSvg = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M23 30 L17 10 L23 8 L28 30" fill="#f3c6be" stroke="#111110" stroke-width="2.1" stroke-linejoin="round"/>
  <path d="M34 30 L40 7 L45 10 L39 30" fill="#d96457" stroke="#111110" stroke-width="2.1" stroke-linejoin="round"/>
  <path d="M29 12 L34 12 L34 30 L29 30 Z" fill="#141413" stroke="#111110" stroke-width="1.8"/>
  <path d="M18 29 L46 28 L45 56 L19 56 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.6" stroke-linejoin="round"/>
  <path d="M18 39 L45.5 38" stroke="#111110" stroke-width="2.2"/>
</svg>`;

const pandaPawSvg = `<svg class="panda-paw" data-panda-paw viewBox="0 0 56 76" aria-hidden="true">
  <rect x="14" y="0" width="28" height="44" fill="#141413"/>
  <path d="M12 38 C12 28 44 28 44 38 L44 56 C44 66 36 72 28 72 C20 72 12 66 12 56 Z" fill="#fbf9f4" stroke="#111110" stroke-width="2.6"/>
  <ellipse cx="28" cy="58" rx="7" ry="5.5" fill="#d96457"/>
  <circle cx="19" cy="48" r="3.4" fill="#d96457"/>
  <circle cx="28" cy="44.5" r="3.4" fill="#d96457"/>
  <circle cx="37" cy="48" r="3.4" fill="#d96457"/>
</svg>`;

const pawSvg = `<svg class="colophon-paw" viewBox="0 0 28 28" aria-hidden="true">
  <ellipse cx="14" cy="18.5" rx="5.5" ry="4.5" fill="currentColor"/>
  <circle cx="7.5" cy="12" r="2.6" fill="currentColor"/>
  <circle cx="12" cy="8.5" r="2.6" fill="currentColor"/>
  <circle cx="16.8" cy="8.5" r="2.6" fill="currentColor"/>
  <circle cx="21" cy="12" r="2.6" fill="currentColor"/>
</svg>`;

const notFoundCatSvg = `<svg class="not-found-cat" viewBox="0 0 120 90" aria-hidden="true">
  <rect x="74" y="48" width="34" height="24" transform="rotate(14 91 60)" fill="#eae4d7" stroke="#111110" stroke-width="2.2"/>
  <line x1="82" y1="56" x2="100" y2="60" stroke="#55514a" stroke-width="1.8"/>
  <line x1="80" y1="62" x2="96" y2="66" stroke="#55514a" stroke-width="1.8"/>
  <path d="M20 42 L15 12 L42 26 C50 23 66 23 74 26 L100 12 L94 42 C100 54 98 74 88 82 L26 82 C16 74 14 54 20 42 Z" fill="#141413"/>
  <path d="M23 36 L20 20 L36 28 Z" fill="#f3c6be"/>
  <path d="M90 36 L93 20 L78 28 Z" fill="#f3c6be"/>
  <path d="M36 62 C36 52 48 48 57 44 C66 48 78 52 78 62 L80 82 L34 82 Z" fill="#fbf9f4"/>
  <circle cx="42" cy="48" r="8" fill="#fbf9f4"/>
  <circle cx="72" cy="48" r="8" fill="#fbf9f4"/>
  <circle cx="44" cy="49" r="4" fill="#111110"/>
  <circle cx="74" cy="49" r="4" fill="#111110"/>
  <path d="M52 57 L62 57 L57 62 Z" fill="#d96457"/>
</svg>`;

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
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:wght@400;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<div class="zine-booklet">
  <header class="site-header"><div>
    <a class="brand" href="/">${brandCatSvg}<span class="brand-cutout">PANDA</span> <small>docs zine</small></a>
    <a class="source" href="${repo}/tree/${sha}">GitHub <span aria-hidden="true">↗</span></a>
  </div></header>
  <div class="shell">
    <nav class="sidebar" aria-label="Documentation">
      <p class="sidebar-heading">Contents</p>
      <ul>${nav}</ul>
      <aside class="desk-note" aria-label="Desk note">
        <p><strong>Desk note:</strong> If Panda walks across your keyboard, your local sessions are still saved safely on disk.</p>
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

const landing = `<section class="zine-cover">
  <div class="cover-strips">
    <h1 class="ransom-h1"><span class="strip strip-a">PANDA</span><span class="strip strip-b">DOCS</span></h1>
    <p class="cover-lede">A Rust coding harness for the macOS terminal. Work with models, run workspace tools under Seatbelt, and resume local sessions.</p>
    <div><a class="button" href="/getting-started/">Get started <span aria-hidden="true">→</span></a></div>
    <p class="cover-meta">vol 1: local sessions on macOS</p>
  </div>
  <figure class="panda-sketch-frame" data-panda-hero>
    ${pandaSketchSvg}
    <button class="boop-nose" type="button" data-boop-nose aria-label="Boop Panda's nose"></button>
    <span class="boop-toast" data-boop-toast role="status" aria-live="polite"></span>
    <figcaption class="sketch-caption"><span>fig. 1: Panda</span><span>boop nose</span></figcaption>
  </figure>
</section>
<div class="desk-shelf" data-panda-desk>
  <div class="desk-ledge">
    ${pandaPawSvg}
    <button class="desk-item" type="button" data-desk-item="mug" data-knocked="false" aria-pressed="false" aria-label="Coffee mug on desk">${mugSvg}</button>
    <button class="desk-item" type="button" data-desk-item="plant" data-knocked="false" aria-pressed="false" aria-label="Potted succulent on desk">${plantSvg}</button>
    <button class="desk-item" type="button" data-desk-item="pencil" data-knocked="false" aria-pressed="false" aria-label="Pen cup on desk">${pencilCupSvg}</button>
  </div>
  <div class="desk-caption">
    <p data-desk-status aria-live="polite">Click an object on the desk shelf to see what Panda does.</p>
    <button class="desk-reset" type="button" data-desk-reset hidden>Tidy the desk</button>
  </div>
</div>
<div class="terminal">
  <div class="terminal-bar">
    <span>Install with Homebrew</span>
    <button class="copy-btn" type="button" data-copy-install="brew install matt-riley/tools/panda">Copy</button>
  </div>
  <pre><code>brew install matt-riley/tools/panda
panda --version</code></pre>
</div>
${players.get("/") ?? ""}
<h2>Find your workflow</h2>
<ul class="cards">
  <li><a href="/sessions/"><strong>Work in a session</strong><span>Plan a change, run tools, and resume where you left off.</span></a></li>
  <li><a href="/model-providers/"><strong>Connect a model</strong><span>Choose a provider or configure model routing.</span></a></li>
  <li><a href="/workspace-resources/"><strong>Set up a workspace</strong><span>Manage trust, Markdown packages, and MCP servers.</span></a></li>
</ul>`;

const outputs = new Map([
  ["index.html", layout("Panda", landing, "/")],
  ["404.html", layout("Page not found", `<div class="not-found">${notFoundCatSvg}<h1>Page not found</h1><p>Panda may have swatted this page off the desk.</p><p><a href="/">Back to Panda documentation</a></p></div>`)],
  ...captions,
]);
for (const page of guides) {
  const markdown = page.sections
    ? page.sections.map(section).join("\n\n")
    : fromPanda(page.source).replace(/^# [^\n]+\r?\n+/, "");
  const file = page.source ?? "README.md";
  const link = `${repo}/blob/${sha}/${file}`;
  const content = `<article><h1>${escape(page.title)}</h1>${players.get(page.href) ?? ""}${render(markdown, file)}
    <footer><a href="${link}">View source at <code>${sha.slice(0, 7)}</code></a>${pawSvg}</footer></article>`;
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
