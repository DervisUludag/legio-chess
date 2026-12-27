// Node loader for scripts that import app modules written in TypeScript with extensionless relative imports
// ("./battles"): tries the path as given, then with .ts. Use: node --import ./scripts/ts-register.mjs script.mjs
export async function resolve(spec, ctx, next) {
  try {
    return await next(spec, ctx);
  } catch (e) {
    if (spec.startsWith(".") && !spec.endsWith(".ts")) return next(`${spec}.ts`, ctx);
    throw e;
  }
}
