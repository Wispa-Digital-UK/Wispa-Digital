import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const src = new URL("../../src/", import.meta.url);
const stub = new URL("./server-only.mjs", import.meta.url);
const endings = [".ts", ".tsx", "/index.ts"];

/**
 * Resolves imports the way the bundler does: "@/lib/dates" → src/lib/dates.ts, extensionless relative imports the
 * same way, packages without an exports map ("next/navigation") by their .js file, and "server-only" to nothing.
 */
export async function resolve(specifier, context, next) {
  if (specifier === "server-only") return { url: stub.href, shortCircuit: true };
  const aliased = specifier.startsWith("@/") ? new URL(specifier.slice(2), src).href : specifier;
  const local = aliased.startsWith("file:") || aliased.startsWith(".");
  if (local && !/\.[cm]?[jt]sx?$/.test(aliased)) {
    const base = new URL(aliased, context.parentURL).href;
    const found = endings.map((ending) => base + ending).find((candidate) => existsSync(new URL(candidate)));
    if (found) return next(found, context);
  }
  try {
    return await next(aliased, context);
  } catch (error) {
    if (local || error?.code !== "ERR_MODULE_NOT_FOUND" || /\.[cm]?js$/.test(aliased)) throw error;
    return next(`${aliased}.js`, context);
  }
}

/** Node runs TypeScript but not JSX, so components are compiled here. */
export async function load(url, context, next) {
  if (!url.startsWith("file:") || !new URL(url).pathname.endsWith(".tsx")) return next(url, context);
  const file = fileURLToPath(new URL(url));
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, inlineSourceMap: true },
  });
  return { format: "module", source: outputText, shortCircuit: true };
}
