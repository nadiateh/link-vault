import { readFileSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";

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

function authHeaders() {
  return { Authorization: `Bearer ${adminToken()}` };
}

export async function createLink(request: APIRequestContext, slug: string, url: string) {
  const response = await request.post("/links", {
    headers: authHeaders(),
    data: { slug, url },
  });
  if (response.status() !== 201) {
    throw new Error(`Could not create ${slug}: status ${response.status()}`);
  }
}

export async function removeLink(request: APIRequestContext, slug: string) {
  await request.delete(`/links/${slug}`, { headers: authHeaders() });
}