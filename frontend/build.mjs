import { mkdir, rm, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(root, "src");
const distDir = path.join(root, "dist");

async function main() {
  if (existsSync(distDir)) {
    await rm(distDir, { recursive: true, force: true });
  }
  await mkdir(distDir, { recursive: true });
  await copyFile(path.join(srcDir, "index.html"), path.join(distDir, "index.html"));
  await copyFile(path.join(srcDir, "style.css"), path.join(distDir, "style.css"));
  await copyFile(path.join(srcDir, "app.js"), path.join(distDir, "app.js"));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

