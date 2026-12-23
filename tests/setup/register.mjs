import { register } from "node:module";

// Lets `node --test` run the app's TypeScript: resolves "@/..." to src/ and stubs "server-only".
register("./resolve-hooks.mjs", import.meta.url);
