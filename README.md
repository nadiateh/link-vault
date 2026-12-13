# Link Vault

![E2E](https://github.com/nadiateh/link-vault/actions/workflows/e2e.yml/badge.svg)

A tiny link shortener running on Cloudflare Workers with Workers KV storage, written in TypeScript.

## Run locally

```powershell
npm install
# create .dev.vars containing: ADMIN_TOKEN=some-long-random-value
npx wrangler dev
```

## Deploy

```powershell
npx wrangler kv namespace create LINKS   # put the id in wrangler.jsonc
npx wrangler secret put ADMIN_TOKEN
npx wrangler deploy
```

## Tests

End-to-end tests with Playwright run against a local copy of the Worker:

```powershell
npm run test:e2e
```

## Notes

- Input is validated: slug format, absolute http(s) URLs only
- The admin token is stored as a Cloudflare secret, never in the code
- KV is eventually consistent: a new link can take up to about a minute to appear worldwide
