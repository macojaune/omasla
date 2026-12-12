import { convexTest } from "convex-test"
import { afterEach, describe, expect, it, vi } from "vitest"

import { api, internal } from "../convex/_generated/api"
import schema from "../convex/schema"

const firstPage = { paginationOpts: { numItems: 50, cursor: null } }
const modules = import.meta.glob("../convex/**/!(*.test|auth.config)*.ts")
const claims = (name: string, hex: string) => ({
  subject: name,
  issuer: "https://om.test",
  tokenIdentifier: `https://om.test|${name}`,
  sid: hex.repeat(64),
  sessionExpiresAt: Date.now() + 60_000,
})
const deletion = { confirmed: true, expectedSubject: "User" } as const
const sample = { email: "contact@example.invalid", message: "Demande fictive" }

async function setup() {
  const t = convexTest(schema, modules)
  const admin = t.withIdentity(claims("Admin", "a"))
  const user = t.withIdentity(claims("User", "b"))
  const mod = t.withIdentity(claims("Mod", "c"))
  const id = await admin.mutation(api.accounts.ensure, {})
  const mid = await mod.mutation(api.accounts.ensure, {})
  await t.run(async (ctx) => {
    await ctx.db.patch(id, { role: "admin" })
    await ctx.db.patch(mid, { role: "moderator" })
  })
  return { t, admin, user, mod }
}
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe("Demandes privées", () => {
  it("enregistre une seule fois les messages, puis permet à un administrateur de les effacer", async () => {
    const { t, admin, user, mod } = await setup()
    await t.mutation(api.contact.send, {
      ...sample,
      email: " CONTACT@example.invalid ",
    })
    await t.mutation(api.contact.send, sample)
    const requests = (await admin.query(api.contact.inbox, firstPage)).page
    expect(requests).toHaveLength(1)
    expect(requests[0]?.content).toEqual({ kind: "contact", ...sample })
    const request = requests[0]
    if (!request) throw new Error("Missing message")
    await user.mutation(api.accounts.ensure, {})
    for (const actor of [t, mod, user]) {
      await expect(actor.query(api.contact.inbox, firstPage)).rejects.toThrow(
        /AUTH_REQUIRED|FORBIDDEN/,
      )
      await expect(
        actor.mutation(api.contact.close, { id: request.id }),
      ).rejects.toThrow(/AUTH_REQUIRED|FORBIDDEN/)
    }
    await admin.mutation(api.contact.close, { id: request.id })
    expect((await admin.query(api.contact.inbox, firstPage)).page).toEqual([])
  })
  it("réserve la page suivante à l’administrateur, même avec un curseur valide", async () => {
    const { t, admin, user, mod } = await setup()
    const ids = await t.run(async (ctx) => {
      const rows = []
      for (let i = 0; i < 50; i++)
        rows.push(
          await ctx.db.insert("contactRequests", {
            content: {
              kind: "contact",
              ...sample,
              message: `Demande fictive ${i}`,
            },
          }),
        )
      return rows
    })
    await user.mutation(api.contact.requestDeletion, deletion)
    const first = await admin.query(api.contact.inbox, firstPage)
    expect(first.page.map(({ id }) => id)).toEqual(ids)
    expect(first.isDone).toBe(false)
    const nextPage = {
      paginationOpts: { numItems: 50, cursor: first.continueCursor },
    }
    for (const actor of [t, mod, user])
      await expect(actor.query(api.contact.inbox, nextPage)).rejects.toThrow(
        /AUTH_REQUIRED|FORBIDDEN/,
      )
    const next = await admin.query(api.contact.inbox, nextPage)
    expect(next.isDone).toBe(true)
    expect(next.page).toMatchObject([
      { content: { kind: "deletion" }, identity: "User" },
    ])
  })
  it("refuse une confirmation pour une autre identité avant de créer le compte", async () => {
    const { user, admin } = await setup()
    expect(await user.query(api.accounts.me, {})).toBeNull()
    await expect(
      user.mutation(api.contact.requestDeletion, {
        confirmed: true,
        expectedSubject: "Other",
      }),
    ).rejects.toThrow("ACCOUNT_CHANGED")
    expect(await user.query(api.accounts.me, {})).toBeNull()
    expect((await admin.query(api.contact.inbox, firstPage)).page).toEqual([])
  })
  it("refuse les messages invalides et limite les envois même sans compte", async () => {
    const { t } = await setup()
    for (const input of [
      { ...sample, email: "oops" },
      { ...sample, message: "  " },
      { ...sample, message: "x".repeat(3001) },
    ])
      await expect(t.mutation(api.contact.send, input)).rejects.toThrow(
        "INVALID_INPUT",
      )
    await t.mutation(api.contact.send, sample)
    await expect(
      t.mutation(api.contact.send, { ...sample, message: "autre" }),
    ).rejects.toThrow("CONTACT_THROTTLED")
  })
  it("le quota anonyme ne bloque pas la suppression authentifiée", async () => {
    const { t, user } = await setup()
    await t.run(async (ctx) => {
      for (let i = 0; i < 60; i++)
        await ctx.db.insert("contactRequests", {
          content: {
            kind: "contact",
            email: "fictif" + i + "@example.invalid",
            message: "test",
          },
        })
    })
    await expect(t.mutation(api.contact.send, sample)).rejects.toThrow(
      "CONTACT_THROTTLED",
    )
    await expect(
      user.mutation(api.contact.requestDeletion, deletion),
    ).resolves.toEqual({ received: true })
  })
  it("isole la demande du titulaire et empêche la clôture avant effacement", async () => {
    const { t, user, admin, mod } = await setup()
    await expect(
      t.mutation(api.contact.requestDeletion, deletion),
    ).rejects.toThrow("AUTH_REQUIRED")
    expect(await user.query(api.contact.deletionPending, {})).toBe(false)
    await user.mutation(api.contact.requestDeletion, deletion)
    await user.mutation(api.contact.requestDeletion, deletion)
    expect(await user.query(api.contact.deletionPending, {})).toBe(true)
    expect(await mod.query(api.contact.deletionPending, {})).toBe(false)
    const requests = (await admin.query(api.contact.inbox, firstPage)).page
    expect(requests).toHaveLength(1)
    const entry = requests[0]
    if (!entry || entry.content.kind !== "deletion")
      throw new Error("Missing request")
    expect(entry.identity).toBe("User")
    expect(entry.content.accountId).toBe(
      (await user.query(api.accounts.me, {}))?.id,
    )
    await expect(
      admin.mutation(api.contact.close, { id: entry.id }),
    ).rejects.toThrow("ACCOUNT_STILL_PRESENT")
    await user.mutation(api.authSessions.revokeCurrentSession, {})
    await expect(
      user.mutation(api.contact.requestDeletion, deletion),
    ).rejects.toThrow("AUTH_REVOKED")
  })
  it("le courriel est un avis sans contenu privé, même quand le fournisseur est en erreur", async () => {
    const { t, admin } = await setup()
    await t.mutation(api.contact.send, sample)
    vi.stubEnv("CONTACT_FROM", "from@example.invalid")
    vi.stubEnv("CONTACT_TO", "to@example.invalid")
    vi.stubEnv("CONTACT_BREVO_API_KEY", "fake-test")
    vi.stubEnv("AUTH_ISSUER_URL", "https://om.test")
    const send = vi.fn((_url: string, _options: RequestInit) =>
      Promise.resolve(new Response("", { status: 503 })),
    )
    vi.stubGlobal("fetch", send)
    await expect(t.action(internal.contact.notify, {})).rejects.toThrow(
      "CONTACT_ALERT_UNAVAILABLE",
    )
    const body = send.mock.calls[0]?.[1].body
    expect(body).toContain("https://om.test/admin#demandes")
    expect(body).not.toContain(sample.email)
    expect(body).not.toContain(sample.message)
    expect((await admin.query(api.contact.inbox, firstPage)).page).toHaveLength(
      1,
    )
  })
})
