import { writeFile, readFile } from "node:fs/promises";
import { crayonPanda, sprite } from "../../scripts/art.mjs";

const output = (file) => new URL(file, import.meta.url);
const css = await readFile(output("../../scripts/site.css"), "utf8");
const tokens = css.match(/:root\s*\{[^}]+\}/s)[0];
await writeFile(output("tokens.css"), tokens);
const defs = sprite.match(/<defs>.*?<\/defs>/s)[0];
const cat = crayonPanda.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ').replace("<defs>", defs + "<defs>");
await writeFile(output("panda.svg"), cat);
