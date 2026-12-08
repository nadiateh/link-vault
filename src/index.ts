type Env = {
  LINKS: KVNamespace;
  ADMIN_TOKEN: string;
};

const SLUG_PATTERN = /^[a-z0-9-]{3,30}$/;

function json(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

async function createLink(request: Request, env: Env): Promise<Response> {
  if (request.headers.get("Authorization") !== `Bearer ${env.ADMIN_TOKEN}`) {
    return json({ error: "Unauthorized" }, 401);
  }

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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    const path = pathname.slice(1);

    if (request.method === "GET" && path === "") {
      return json({ status: "ok", app: "Hop" });
    }
    if (request.method === "POST" && path === "links") {
      return createLink(request, env);
    }
    if (request.method === "GET" && SLUG_PATTERN.test(path)) {
      const target = await env.LINKS.get(path);
      if (target === null) {
        return json({ error: "Not found" }, 404);
      }
      return Response.redirect(target, 302);
    }
    return json({ error: "Not found" }, 404);
  },
} satisfies ExportedHandler<Env>;