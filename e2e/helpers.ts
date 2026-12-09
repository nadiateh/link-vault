import { readFileSync } from "node:fs";

export function adminToken(): string {
  if (process.env.ADMIN_TOKEN) return process.env.ADMIN_TOKEN;
  const text = readFileSync(".dev.vars", "utf8");
  const line = text.split(/\r?\n/).find((l) => l.startsWith("ADMIN_TOKEN="));
  if (!line) throw new Error("ADMIN_TOKEN not found in .dev.vars");
  return line.slice("ADMIN_TOKEN=".length).trim();
}

export function uniqueSlug(): string {
  return "e2e-" + Date.now().toString(36);
}