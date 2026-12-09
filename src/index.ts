type Env = {
  LINKS: KVNamespace;
  ADMIN_TOKEN: string;
};

const SLUG_PATTERN = /^[a-z0-9-]{3,30}$/;
const RESERVED_SLUGS = ["links", "health"];

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function isAdmin(request: Request, env: Env): boolean {
  return request.headers.get("Authorization") === `Bearer ${env.ADMIN_TOKEN}`;
}

async function createLink(request: Request, env: Env): Promise<Response> {
  let body: { slug?: unknown; url?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body must be valid JSON" }, 400);
  }

  const { slug, url } = body;
  if (typeof slug !== "string" || !SLUG_PATTERN.test(slug)) {
    return json({ error: "slug must be 3-30 characters: a-z, 0-9, dash" }, 422);
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return json({ error: "that slug is reserved" }, 422);
  }
  if (typeof url !== "string") {
    return json({ error: "url is required" }, 422);
  }
  let target: URL;
  try {
    target = new URL(url);
  } catch {
    return json({ error: "url is not a valid URL" }, 422);
  }
  if (target.protocol !== "https:" && target.protocol !== "http:") {
    return json({ error: "url must start with http:// or https://" }, 422);
  }

  if ((await env.LINKS.get(slug)) !== null) {
    return json({ error: "slug already exists" }, 409);
  }
  await env.LINKS.put(slug, target.toString());
  return json({ slug, url: target.toString() }, 201);
}

async function listLinks(env: Env): Promise<Response> {
  const { keys } = await env.LINKS.list({ limit: 100 });
  const links = await Promise.all(
    keys.map(async ({ name }) => ({ slug: name, url: await env.LINKS.get(name) })),
  );
  return json(links.filter((link) => link.url !== null));
}

async function deleteLink(slug: string, env: Env): Promise<Response> {
  if ((await env.LINKS.get(slug)) === null) {
    return json({ error: "Not found" }, 404);
  }
  await env.LINKS.delete(slug);
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { method } = request;
    const path = new URL(request.url).pathname.slice(1);

    if (method === "GET" && path === "health") {
      return json({ status: "ok", app: "Link Vault" });
    }

    // Everything under /links needs the admin token.
    if (path === "links" || path.startsWith("links/")) {
      if (!isAdmin(request, env)) {
        return json({ error: "Unauthorized" }, 401);
      }
      if (path === "links" && method === "POST") return createLink(request, env);
      if (path === "links" && method === "GET") return listLinks(env);
      if (path.startsWith("links/") && method === "DELETE") {
        const slug = path.slice("links/".length);
        if (!SLUG_PATTERN.test(slug)) return json({ error: "Not found" }, 404);
        return deleteLink(slug, env);
      }
      return json({ error: "Method not allowed" }, 405);
    }

    if (method === "GET" && SLUG_PATTERN.test(path)) {
      const target = await env.LINKS.get(path);
      if (target === null) {
        return json({ error: "Not found" }, 404);
      }
      return Response.redirect(target, 302);
    }
    return json({ error: "Not found" }, 404);
  },
} satisfies ExportedHandler<Env>;