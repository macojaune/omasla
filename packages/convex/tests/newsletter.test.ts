import { convexTest } from "convex-test"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "../convex/_generated/api"
import schema from "../convex/schema"

const modules = import.meta.glob("../convex/**/!(*.test|auth.config)*.ts")
const request = { email: "  FIctif+mas@example.invalid  ", consent: true }
const send = vi.fn<(_url: string, _options: RequestInit) => Promise<Response>>()

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv("CONTACT_BREVO_API_KEY", "fake-test")
  vi.stubEnv("AUTH_ISSUER_URL", "https://om.test")
  vi.stubEnv("NEWSLETTER_LIST_ID", "34")
  vi.stubEnv("NEWSLETTER_TEMPLATE_ID", "5")
  send
    .mockReset()
    .mockImplementation(() =>
      Promise.resolve(new Response(null, { status: 201 })),
    )
  vi.stubGlobal("fetch", send)
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe("Inscription aux nouvelles de l’appli", () => {
  it("demande seulement la confirmation Brevo pour la liste du site", async () => {
    const t = convexTest(schema, modules)
    expect(await t.query(api.newsletter.enabled, {})).toBe(true)
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "requested",
    })
    expect(send).toHaveBeenCalledTimes(1)
    const [url, options] = send.mock.calls[0] ?? []
    expect(url).toBe(
      "https://api.brevo.com/v3/contacts/doubleOptinConfirmation",
    )
    expect(options).toMatchObject({
      method: "POST",
      headers: { "api-key": "fake-test", "Content-Type": "application/json" },
      redirect: "error",
    })
    if (typeof options?.body !== "string") throw new Error("Missing JSON body")
    expect(JSON.parse(options.body)).toEqual({
      email: "fictif+mas@example.invalid",
      includeListIds: [34],
      templateId: 5,
      redirectionUrl: "https://om.test/#newsletter-confirmee",
      contactPixelTrackingConsent: false,
    })
  })

  it.each([
    ["CONTACT_BREVO_API_KEY", ""],
    ["NEWSLETTER_LIST_ID", undefined],
    ["NEWSLETTER_LIST_ID", "0"],
    ["NEWSLETTER_TEMPLATE_ID", "5.5"],
    ["NEWSLETTER_TEMPLATE_ID", "5a"],
    ["AUTH_ISSUER_URL", "not a URL"],
    ["AUTH_ISSUER_URL", "https://om.test?redirect=foo"],
  ])("désactive les inscriptions si %s vaut %s", async (name, value) => {
    vi.stubEnv(name, value)
    const t = convexTest(schema, modules)
    expect(await t.query(api.newsletter.enabled, {})).toBe(false)
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "unavailable",
    })
    expect(send).not.toHaveBeenCalled()
  })

  it("refuse les adresses incorrectes et l’absence de consentement avant de réserver un envoi", async () => {
    const t = convexTest(schema, modules)
    for (const email of [
      "",
      "@example.invalid",
      "test",
      "a@invalid",
      "a@invalid..test",
      "a\nb@om.test",
      "a".repeat(255) + "@om.test",
    ]) {
      expect(
        await t.action(api.newsletter.subscribe, { ...request, email }),
      ).toEqual({ status: "invalid" })
    }
    expect(
      await t.action(api.newsletter.subscribe, { ...request, consent: false }),
    ).toEqual({ status: "invalid" })
    expect(send).not.toHaveBeenCalled()
    expect(
      await t.run((ctx) => ctx.db.query("newsletterAttempts").first()),
    ).toBeNull()
  })

  it("limite les appels concurrents pour une même adresse et efface les empreintes", async () => {
    const t = convexTest(schema, modules)
    const subscriptions = await Promise.all([
      t.action(api.newsletter.subscribe, request),
      t.action(api.newsletter.subscribe, {
        ...request,
        email: request.email.toLowerCase().trim(),
      }),
    ])
    expect(subscriptions.map((s) => s.status).sort()).toEqual([
      "requested",
      "throttled",
    ])
    expect(send).toHaveBeenCalledTimes(1)
    const attempt = await t.run((ctx) =>
      ctx.db.query("newsletterAttempts").first(),
    )
    expect(attempt?.fingerprint.byteLength).toBe(32)
    expect(Object.keys(attempt ?? {}).sort()).toEqual([
      "_creationTime",
      "_id",
      "fingerprint",
    ])
    vi.advanceTimersByTime(600_001)
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "requested",
    })
    expect(send).toHaveBeenCalledTimes(2)
    await t.finishAllScheduledFunctions(vi.runAllTimers)
    expect(
      await t.run((ctx) => ctx.db.query("newsletterAttempts").first()),
    ).toBeNull()
  })

  it("limite aussi le volume global pendant une heure", async () => {
    const t = convexTest(schema, modules)
    await t.run(async (ctx) => {
      for (let i = 0; i < 60; i++)
        await ctx.db.insert("newsletterAttempts", {
          fingerprint: Uint8Array.of(i).buffer,
        })
    })
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "throttled",
    })
    expect(send).not.toHaveBeenCalled()
    vi.advanceTimersByTime(3_600_001)
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "requested",
    })
  })

  it.each([
    [400, "duplicate_parameter", "requested"],
    [400, "invalid_parameter", "unavailable"],
    [401, "unauthorized", "unavailable"],
    [429, "too_many_requests", "throttled"],
    [503, "internal_error", "unavailable"],
  ])(
    "ne divulgue pas la réponse de Brevo (%s, %s)",
    async (status, code, expected) => {
      const t = convexTest(schema, modules)
      send.mockResolvedValueOnce(
        Response.json({ code, message: request.email }, { status }),
      )
      expect(await t.action(api.newsletter.subscribe, request)).toEqual({
        status: expected,
      })
    },
  )

  it("compte la tentative même si le réseau échoue", async () => {
    const t = convexTest(schema, modules)
    send.mockRejectedValueOnce(new Error(request.email))
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "unavailable",
    })
    expect(await t.action(api.newsletter.subscribe, request)).toEqual({
      status: "throttled",
    })
    expect(send).toHaveBeenCalledTimes(1)
  })
})
