/**
 * Cloudflare Workers env store using AsyncLocalStorage.
 * The Worker fetch handler (server.ts) runs every request inside runWithEnv(),
 * so server route handlers can call getCfEnv() to access D1 bindings.
 */
import { AsyncLocalStorage } from "node:async_hooks";

const store = new AsyncLocalStorage<Env>();

export function runWithEnv<T>(env: Env, fn: () => T): T {
  return store.run(env, fn);
}

export function getCfEnv(): Env {
  const env = store.getStore();
  if (!env) throw new Error("Cloudflare env not available outside a Worker request context");
  return env;
}
