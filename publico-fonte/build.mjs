/* Gera o site estático em public/ a partir de src/.
   Uso: bun build.mjs
   Precisa de react, react-dom, tailwindcss e bun-plugin-tailwind
   instalados nesta pasta (node_modules). Neste workspace, se ainda não
   houver node_modules aqui, reaproveita o do jogo original só durante
   o build e remove o atalho no fim — o site gerado não depende disso. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const localModules = join(root, "node_modules");
let linkedModules = false;

if (!existsSync(join(localModules, "react"))) {
  const originalModules = join(
    homedir(), "workspace", "ts-spaces", "jogo-2d-rpg", "node_modules",
  );
  if (existsSync(join(originalModules, "react"))) {
    rmSync(localModules, { recursive: true, force: true });
    symlinkSync(originalModules, localModules, "dir");
    linkedModules = true;
    /* O resolvedor do Bun enxerga o node_modules que existia ao abrir o
       processo; reexecuta o build já com o atalho no lugar. */
    if (!process.env.VALE_BUILD_CHILD) {
      const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], {
        stdio: "inherit",
        env: { ...process.env, VALE_BUILD_CHILD: "1" },
      });
      rmSync(localModules, { force: true });
      process.exit(child.status ?? 1);
    }
  } else {
    throw new Error(
      "Faltam as dependências do build. Rode nesta pasta: " +
      "bun add react react-dom tailwindcss bun-plugin-tailwind",
    );
  }
}

try {
  const tailwind = (await import("bun-plugin-tailwind")).default;

  const assetsDir = join(root, "public", "assets");
  rmSync(assetsDir, { recursive: true, force: true });
  mkdirSync(assetsDir, { recursive: true });

  const result = await Bun.build({
    entrypoints: [join(root, "src", "main.tsx")],
    outdir: assetsDir,
    target: "browser",
    format: "esm",
    minify: true,
    sourcemap: "none",
    publicPath: "./assets/",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    naming: {
      entry: "game-[hash].[ext]",
      chunk: "game-chunk-[hash].[ext]",
      asset: "[name]-[hash].[ext]",
    },
    plugins: [tailwind],
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    throw new Error("Build falhou.");
  }

  let jsName = null;
  let cssName = null;
  for (const output of result.outputs) {
    const name = output.path.split("/").pop();
    if (output.kind === "entry-point" && name.endsWith(".js")) jsName = name;
    if (name.endsWith(".css")) cssName = name;
    console.log(`${name}  ${(output.size / 1024).toFixed(1)} KB`);
  }
  if (!jsName || !cssName) {
    throw new Error(`Saída inesperada do build: js=${jsName} css=${cssName}`);
  }

  /* CSS com nome estável de jogo: game-<hash>.css */
  if (!cssName.startsWith("game-")) {
    const renamed = cssName.replace(/^[^.-]+/, "game");
    renameSync(join(assetsDir, cssName), join(assetsDir, renamed));
    cssName = renamed;
  }

  const indexPath = join(root, "public", "index.html");
  const index = readFileSync(indexPath, "utf8")
    .replace(/\.\/assets\/game(?:-[a-z0-9]+)?\.css/i, `./assets/${cssName}`)
    .replace(/\.\/assets\/game(?:-[a-z0-9]+)?\.js/i, `./assets/${jsName}`);
  writeFileSync(indexPath, index);
  console.log(`public/index.html -> assets/${jsName} + assets/${cssName}`);
} finally {
  if (linkedModules) rmSync(localModules, { force: true });
}
