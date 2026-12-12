import { v } from "convex/values"

import { internal } from "./_generated/api"
import { action, internalMutation, query } from "./_generated/server"

const hour = 60 * 60_000
const hourlyLimit = 60
const cooldown = 10 * 60_000

function positiveId(raw: string | undefined) {
  if (!raw || !/^[1-9]\d*$/.test(raw)) return
  const id = Number(raw)
  if (Number.isSafeInteger(id)) return id
}

function configuration() {
  const key = process.env.CONTACT_BREVO_API_KEY?.trim()
  const listId = positiveId(process.env.NEWSLETTER_LIST_ID)
  const templateId = positiveId(process.env.NEWSLETTER_TEMPLATE_ID)
  const site = process.env.AUTH_ISSUER_URL
  if (!key || !listId || !templateId || !site) return
  try {
    const url = new URL(site)
    if (url.protocol !== "https:" || url.origin !== site) return
  } catch {
    return
  }
  return {
    key,
    listId,
    templateId,
    redirectionUrl: site + "/#newsletter-confirmee",
  }
}

export const enabled = query({
  args: {},
  handler: () => Boolean(configuration()),
})

// Only a keyed digest reaches the database. Brevo owns the subscription list.
async function fingerprint(email: string, secret: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  return crypto.subtle.sign("HMAC", key, encoder.encode("newsletter:" + email))
}

export const expire = internalMutation({
  args: { id: v.id("newsletterAttempts") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id)
  },
})

// Reserve both quotas atomically before contacting Brevo, including on retries.
export const reserve = internalMutation({
  args: { fingerprint: v.bytes() },
  handler: async (ctx, args): Promise<boolean> => {
    const now = Date.now()
    const previous = await ctx.db
      .query("newsletterAttempts")
      .withIndex("by_fingerprint", (q) =>
        q
          .eq("fingerprint", args.fingerprint)
          .gt("_creationTime", now - cooldown),
      )
      .first()
    if (previous) return false
    const recent = await ctx.db
      .query("newsletterAttempts")
      .withIndex("by_creation_time", (q) => q.gt("_creationTime", now - hour))
      .take(hourlyLimit)
    if (recent.length >= hourlyLimit) return false
    const id = await ctx.db.insert("newsletterAttempts", args)
    await ctx.scheduler.runAfter(hour, internal.newsletter.expire, { id })
    return true
  },
})

interface Result {
  status: "requested" | "invalid" | "throttled" | "unavailable"
}

export const subscribe = action({
  args: { email: v.string(), consent: v.boolean() },
  handler: async (ctx, input): Promise<Result> => {
    const email = input.email.trim().toLowerCase()
    if (
      !input.consent ||
      email.length > 254 ||
      email.indexOf("@") > 64 ||
      !/^[^\s.@,;<>]+(?:\.[^\s.@,;<>]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(
        email,
      )
    )
      return { status: "invalid" }

    const config = configuration()
    if (!config) return { status: "unavailable" }
    const allowed = await ctx.runMutation(internal.newsletter.reserve, {
      fingerprint: await fingerprint(email, config.key),
    })
    if (!allowed) return { status: "throttled" }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 10_000)
    try {
      const response = await fetch(
        "https://api.brevo.com/v3/contacts/doubleOptinConfirmation",
        {
          method: "POST",
          headers: {
            "api-key": config.key,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          redirect: "error",
          body: JSON.stringify({
            email,
            includeListIds: [config.listId],
            templateId: config.templateId,
            redirectionUrl: config.redirectionUrl,
            contactPixelTrackingConsent: false,
          }),
        },
      )
      if (response.ok) return { status: "requested" }
      if (response.status === 429) return { status: "throttled" }
      if (response.status === 400) {
        const error: unknown = await response.json()
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === "duplicate_parameter"
        )
          return { status: "requested" }
      }
      return { status: "unavailable" }
    } catch {
      return { status: "unavailable" }
    } finally {
      clearTimeout(timer)
    }
  },
})
