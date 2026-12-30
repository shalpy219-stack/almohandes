import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { dirname, resolve } from "node:path";

const source = resolve(".next/server/middleware.js");
const destination = resolve(".next/standalone/.next/server/middleware.js");
const cssSourceDir = resolve(".next/static/css");
const cssDestination = resolve("public/site.css");

if (existsSync(source) && !existsSync(destination)) {
  mkdirSync(dirname(destination), { recursive: true });
  copyFileSync(source, destination);
}

if (existsSync(cssSourceDir)) {
  const cssFiles = readdirSync(cssSourceDir)
    .filter((file) => file.endsWith(".css"))
    .sort();

  if (cssFiles.length > 0) {
    mkdirSync(dirname(cssDestination), { recursive: true });
    const compiledCss = cssFiles
      .map((file) => readFileSync(resolve(cssSourceDir, file), "utf8"))
      .join("\n");
    writeFileSync(cssDestination, compiledCss);
  }
}
