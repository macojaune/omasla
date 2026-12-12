import { paginationOptsValidator } from "convex/server"
import { v } from "convex/values"

import type { MutationCtx } from "./_generated/server"
import { internal } from "./_generated/api"
import { internalAction, mutation, query } from "./_generated/server"
import { ensureAccount, fail, findAccount, requireAdmin } from "./lib/security"

// The private inbox is the source of truth. Email never contains the message,
// the reply address or a user's account identifier.
async function alertPublisher(ctx: MutationCtx) {
  if (
    process.env.CONTACT_BREVO_API_KEY &&
    process.env.CONTACT_FROM &&
    process.env.CONTACT_TO
  )
    await ctx.scheduler.runAfter(0, internal.contact.notify, {})
}

export const notify = internalAction({
  args: {},
  handler: async () => {
    const key = process.env.CONTACT_BREVO_API_KEY
    const from = process.env.CONTACT_FROM
    const to = process.env.CONTACT_TO
    const site = process.env.AUTH_ISSUER_URL
    if (!key || !from || !to || !site)
      throw new Error("CONTACT_CONFIGURATION_MISSING")
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { name: "Omasla", email: from },
        to: [{ email: to }],
        subject: "Nouvelle demande sur Omasla",
        textContent: `Une demande attend ton attention dans la console privée Omasla.\n\n${site}/admin#demandes`,
      }),
    })
    if (!response.ok) throw new Error("CONTACT_ALERT_UNAVAILABLE")
  },
})

export const send = mutation({
  args: { email: v.string(), message: v.string() },
  handler: async (ctx, input) => {
    const email = input.email.trim().toLowerCase()
    const message = input.message.trim()
    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email) ||
      !message ||
      message.length > 3000
    )
      return fail("INVALID_INPUT")
    // Bound anonymous traffic without collecting IP addresses. A retry of the
    // same request gets the same response even if the first response was lost.
    const now = Date.now()
    const recent = await ctx.db
      .query("contactRequests")
      .withIndex("by_email", (q) =>
        q.eq("content.email", email).gt("_creationTime", now - 60_000),
      )
      .first()
    if (recent?.content.kind === "contact") {
      if (recent.content.message === message) return { received: true }
      return fail("CONTACT_THROTTLED")
    }
    const traffic = await ctx.db
      .query("contactRequests")
      .withIndex("by_kind", (q) =>
        q.eq("content.kind", "contact").gt("_creationTime", now - 3_600_000),
      )
      .take(60)
    if (traffic.length >= 60) return fail("CONTACT_THROTTLED")
    await ctx.db.insert("contactRequests", {
      content: { kind: "contact", email, message },
    })
    await alertPublisher(ctx)
    return { received: true }
  },
})

export const requestDeletion = mutation({
  args: { confirmed: v.literal(true), expectedSubject: v.string() },
  handler: async (ctx, { expectedSubject }) => {
    const { account } = await ensureAccount(ctx)
    if (account.subject !== expectedSubject) return fail("ACCOUNT_CHANGED")
    const previous = await ctx.db
      .query("contactRequests")
      .withIndex("by_account", (q) => q.eq("content.accountId", account._id))
      .unique()
    if (!previous) {
      await ctx.db.insert("contactRequests", {
        content: { kind: "deletion", accountId: account._id },
      })
      await alertPublisher(ctx)
    }
    return { received: true }
  },
})

export const deletionPending = query({
  args: {},
  handler: async (ctx) => {
    const { account } = await findAccount(ctx)
    if (!account) return false
    return !!(await ctx.db
      .query("contactRequests")
      .withIndex("by_account", (q) => q.eq("content.accountId", account._id))
      .unique())
  },
})

export const inbox = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, { paginationOpts }) => {
    await requireAdmin(ctx)
    const requests = await ctx.db
      .query("contactRequests")
      .order("asc")
      .paginate(paginationOpts)
    const page = await Promise.all(
      requests.page.map(async ({ _id, _creationTime, content }) => ({
        id: _id,
        createdAt: _creationTime,
        content,
        identity:
          content.kind === "deletion"
            ? ((await ctx.db.get(content.accountId))?.subject ?? null)
            : null,
      })),
    )
    return { ...requests, page }
  },
})

// Clearing the inbox removes the correspondence, never the associated account.
// A deletion request stays visible until identity removal has been verified.
export const close = mutation({
  args: { id: v.id("contactRequests") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx)
    const request = await ctx.db.get(id)
    if (!request) return
    if (
      request.content.kind === "deletion" &&
      (await ctx.db.get(request.content.accountId))
    )
      return fail("ACCOUNT_STILL_PRESENT")
    await ctx.db.delete(id)
  },
})
