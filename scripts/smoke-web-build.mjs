import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { setTimeout } from "node:timers/promises"
import { fileURLToPath } from "node:url"

const existingOrigin = process.argv[2]
const smokeIssuer = "https://omasla-smoke.invalid"
const port = process.env.SMOKE_WEB_PORT ?? "3185"
const origin = existingOrigin ?? `http://127.0.0.1:${port}`
const webDirectory = fileURLToPath(new URL("../apps/web/", import.meta.url))
const server = existingOrigin
  ? undefined
  : spawn(
      process.execPath,
      ["--env-file=../../.env", ".output/server/index.mjs"],
      {
        cwd: webDirectory,
        env: {
          ...process.env,
          NODE_ENV: "production",
          HOST: "127.0.0.1",
          PORT: port,
          // Keep HTTPS issuer validation active in the production bundle on loopback.
          AUTH_URL: smokeIssuer,
          AUTH_ISSUER_URL: smokeIssuer,
        },
        stdio: "inherit",
      },
    )

async function request(path, expectedStatus, init) {
  const response = await fetch(new URL(path, origin), {
    ...init,
    redirect: "manual",
    signal: AbortSignal.timeout(5_000),
  })
  assert.equal(response.status, expectedStatus, path)
  console.log(`${response.status} ${path}`)
  return response
}

function checkBrand(body) {
  assert.match(body, /aria-label="Omasla, accueil"/)
  for (const logo of ["carre", "bascule"]) {
    for (const part of ["o", "mas", "la"]) {
      assert.ok(body.includes('href="/mas/' + logo + ".svg#" + part + '"'))
    }
  }
  assert.match(body, /href="\/mas\/bascule\.svg#encre"/)
}

try {
  for (let attempt = 0; server && attempt < 20; attempt++) {
    try {
      const response = await fetch(origin, {
        signal: AbortSignal.timeout(1_000),
      })
      await response.body?.cancel()
      break
    } catch (error) {
      if (server.exitCode !== null || attempt === 19) throw error
      await setTimeout(250)
    }
  }

  for (const path of [
    "/",
    "/map",
    "/map?groupe=inconnu",
    "/map?declaration=1",
    "/login",
    "/contact",
    "/suppression-de-compte",
    "/mentions-legales",
    "/politique-de-confidentialite",
  ]) {
    const page = await request(path, 200)
    assert.match(page.headers.get("content-type") ?? "", /^text\/html/, path)
    if (path === "/") {
      const body = await page.text()
      assert.match(body, /aria-label="Chercher un groupe"/)
      assert.match(body, /action="\/map"/)
      assert.match(body, /href="\/contact"/)
      checkBrand(body)
      assert.match(body, /href="\/mas\/icone\.svg"/)
      assert.match(body, /href="\/mas\/apple-touch-icon\.png"/)
      assert.match(body, /id="appli-exemple"/)
      assert.match(body, /class="demo-credit">© OpenStreetMap/)
      assert.doesNotMatch(body, /Plan © OpenStreetMap/)
      assert.match(body, /id="newsletter-confirmee"/)
      assert.match(body, /Tambouriné avec ❤️ par/)
      assert.match(body, /src="\/mas\/carnaval-2023-mco03907.webp"/)
      assert.doesNotMatch(body, /lucide-arrow-up-right/)
      assert.match(body, /aria-label="Navigation dans la démo"/)
      assert.equal(body.match(/aria-controls="appli-exemple"/g)?.length, 10)
      assert.match(body, /href="\/map\?declaration=1"/)
      assert.match(body, /iPhone &amp; Android/)
      assert.doesNotMatch(body, /6740550162/)
    } else if (path.startsWith("/map")) {
      const body = await page.text()
      checkBrand(body)
      assert.match(body, /aria-label="Filtrer les groupes"/)
      assert.match(body, /aria-label="Ajouter une position"/)
      assert.match(body, /aria-label="Carte des groupes"/)
    } else if (
      path === "/contact" ||
      path === "/suppression-de-compte" ||
      path === "/politique-de-confidentialite" ||
      path === "/mentions-legales"
    ) {
      const body = await page.text()
      checkBrand(body)
      assert.doesNotMatch(
        body,
        /shopify|mailto:|@marvinl\.com|@omasla\.fr|INSÉRER/i,
      )
      if (path === "/contact") assert.match(body, /Envoyer mon message/)
      if (path === "/suppression-de-compte")
        assert.match(body, /Me connecter pour confirmer/)
      if (path === "/politique-de-confidentialite")
        assert.match(body, /arrière-plan/)
    } else await page.body?.cancel()
  }
  for (const asset of [
    "mas-en-mouvement.webp",
    "pointe-a-pitre.svg",
    "carnaval-2023-mco03907.webp",
    "carnaval-2023-mco03907-768.webp",
    "carre.svg",
    "bascule.svg",
    "icone.svg",
    "apple-touch-icon.png",
    "partage.png",
    "dm-sans.woff2",
    "yellowtail.woff2",
  ]) {
    const file = await request("/mas/" + asset, 200)
    assert.match(file.headers.get("content-type") ?? "", /^(image|font)\//)
    if (asset === "carre.svg" || asset === "bascule.svg") {
      const logo = await file.text()
      for (const part of ["o", "mas", "la"]) {
        assert.ok(logo.includes('id="' + part + '"'), asset + "#" + part)
      }
      if (asset === "bascule.svg") assert.match(logo, /id="encre"/)
    } else await file.body?.cancel()
  }
  await request("/page-introuvable-qa", 404)

  // Use the web client's sign-in link to check the server's auth mode independently.
  const admin = await request("/admin", 200)
  assert.match(admin.headers.get("content-type") ?? "", /^text\/html/)
  const html = await admin.text()
  assert.match(html, /Connexion requise/)
  const clerk = html.includes('href="/login?callbackUrl=/admin"')
  const authJs = html.includes('href="/api/auth/signin?callbackUrl=/admin"')
  assert.notEqual(clerk, authJs, "Expected exactly one sign-in link on /admin")

  if (clerk) {
    await request("/api/auth/providers", 410)
    await request("/api/auth/session", 410)
  } else {
    const providers = await request("/api/auth/providers", 200)
    assert.equal(
      providers.headers.get("content-type")?.split(";")[0],
      "application/json",
    )
    await request("/api/auth/session", 200)
  }
  const jwks = await request("/api/auth/jwks", 200)
  assert.ok((await jwks.json()).keys.length > 0)

  const jsonPost = {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  }
  await request("/api/auth/convex-token", clerk ? 401 : 403, jsonPost)
  await request("/api/auth/convex-token", 401, {
    ...jsonPost,
    headers: {
      ...jsonPost.headers,
      Origin: existingOrigin ? new URL(origin).origin : smokeIssuer,
    },
  })
  await request("/api/auth/native/exchange", clerk ? 410 : 400, jsonPost)
  await request("/api/auth/native/logout", 401, jsonPost)
  await request("/api/trpc/auth.getSession", 200)
  await request("/api/trpc/auth.getSecretMessage", 401)
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const exited = once(server, "exit")
    server.kill()
    // An SSR Convex client can keep the Node process alive after Nitro closes.
    const deadline = globalThis.setTimeout(() => server.kill("SIGKILL"), 7_000)
    try {
      await exited
    } finally {
      clearTimeout(deadline)
    }
  }
}
