// Copies the bundled catalog into dist/ so the published package works standalone.
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(join(root, "dist", "data"), { recursive: true });
copyFileSync(join(root, "data", "catalog.json"), join(root, "dist", "data", "catalog.json"));
