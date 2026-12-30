import { access, cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const openNextDirectory = path.join(projectDirectory, ".open-next");
const wranglerBundleDirectory = path.join(projectDirectory, ".wrangler-bundle");
const hostingDirectory = path.join(projectDirectory, ".openai");
const distDirectory = path.join(projectDirectory, "dist");
const serverDirectory = path.join(distDirectory, "server");
const clientDirectory = path.join(distDirectory, "client");

if (path.dirname(distDirectory) !== projectDirectory) {
  throw new Error(`Unsafe dist directory: ${distDirectory}`);
}

await access(path.join(wranglerBundleDirectory, "worker.js"));
await access(path.join(openNextDirectory, "assets"));

await rm(distDirectory, { recursive: true, force: true });
await mkdir(serverDirectory, { recursive: true });
await mkdir(clientDirectory, { recursive: true });

await cp(
  path.join(wranglerBundleDirectory, "worker.js"),
  path.join(serverDirectory, "index.js"),
);
await cp(path.join(openNextDirectory, "assets"), clientDirectory, {
  recursive: true,
});
await cp(hostingDirectory, path.join(distDirectory, ".openai"), {
  recursive: true,
});

await access(path.join(serverDirectory, "index.js"));
await access(path.join(clientDirectory, "_next"));
await access(path.join(distDirectory, ".openai", "hosting.json"));

console.log("Sites build prepared in dist/.");
