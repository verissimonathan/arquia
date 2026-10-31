import { mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "node:http";
await mkdir(".superpowers/deploy", { recursive: true });
await writeFile(
  ".superpowers/deploy/tsconfig.node.json",
  JSON.stringify({
    extends: "../../tsconfig.json",
    compilerOptions: {
      module: "NodeNext",
      moduleResolution: "NodeNext",
      noEmit: false,
      noCheck: true,
      allowImportingTsExtensions: false,
      outDir: "../api-runtime",
      rootDir: "../..",
      types: ["node"],
    },
    include: ["../../api/**/*.ts"],
  }),
);
const compiled = spawnSync(
  process.execPath,
  [
    "node_modules/typescript/bin/tsc",
    "-p",
    ".superpowers/deploy/tsconfig.node.json",
  ],
  { stdio: "inherit" },
);
if (compiled.status !== 0) process.exit(compiled.status ?? 1);
process.env.SUPABASE_URL = "https://example.supabase.co";
process.env.SUPABASE_PUBLISHABLE_KEY = "public-test";
const { default: handler } = await import(
  pathToFileURL(resolve(".superpowers/api-runtime/api/[...path].js")).href
);
const server = createServer((req, res) => {
  void handler(req, res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
try {
  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/health`,
  );
  if (response.status !== 200)
    throw new Error("Compiled Node API health failed.");
  console.log(
    "PASS: compiled Node ESM API returns HTTP 200 without CJS-to-ESM require support.",
  );
} finally {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
}
