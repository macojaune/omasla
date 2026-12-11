import { v } from "convex/values"

import type { Doc, Id } from "./_generated/dataModel"
import { internalMutation } from "./_generated/server"
import { fail } from "./lib/security"

// Shared by all erased accounts, never a valid issuer or login. Only required
// references (e.g. the creator of a policy) need this non-personal identity.
const erased = {
  issuer: "urn:omasla:erased",
  subject: "erased",
  role: "spectator" as const,
}
export const ERASED_TOKEN = `${erased.issuer}|${erased.subject}`

// Not all reverse references are indexed. Reject oversized datasets instead
// of erasing a prefix. Never scan legacyArchive*, users or groups.
async function bounded<T>(
  query: { take(n: number): Promise<T[]> },
  limit = 750,
) {
  const rows = await query.take(limit + 1)
  if (rows.length > limit) return fail("ERASURE_VOLUME_EXCEEDED")
  return rows
}

function isClerkAccount(account: Doc<"accounts">, issuer: string) {
  return (
    account.issuer === issuer &&
    /^clerk:user_[a-zA-Z0-9]+$/.test(account.subject) &&
    account.tokenIdentifier === `${issuer}|${account.subject}`
  )
}

// A handoff keeps the same session but changes the emitter. An explicit
// author always needs to agree with the known first or current generation.
// Never infer that all positions in a shared session have the same author.
function ownsPosition(
  point: Doc<"positions">,
  accountId: Id<"accounts">,
  sessions: Map<Id<"liveSessions">, Doc<"liveSessions">>,
  involved: Set<Id<"liveSessions">>,
) {
  const mine = point.accountId === accountId
  if (!point.sessionId || (!mine && !involved.has(point.sessionId))) return mine
  const session = sessions.get(point.sessionId)
  if (
    !session ||
    !involved.has(point.sessionId) ||
    point.group !== session.groupId ||
    point.source !== "referent" ||
    (point.generation !== undefined &&
      (!Number.isSafeInteger(point.generation) ||
        point.generation < 1 ||
        point.generation > session.generation))
  )
    return fail("ERASURE_AMBIGUOUS_POSITION")
  const author =
    point.generation === session.generation || session.generation === 1
      ? session.emitterAccountId
      : point.generation === 1
        ? session.startedBy
        : undefined
  if (
    (!author && !point.accountId) ||
    (author &&
      point.accountId &&
      author !== point.accountId &&
      (mine || author === accountId))
  )
    return fail("ERASURE_AMBIGUOUS_POSITION")
  return (point.accountId ?? author) === accountId
}

/**
 * Run a preflight before deleting the Clerk identity. After Clerk deletion
 * and expiry of the last issued access token the operator must attest both.
 * This transaction never contacts Clerk. The admin closes the inbox request
 * separately after checking the result.
 */
export const processDeletion = internalMutation({
  args: {
    requestId: v.id("contactRequests"),
    expectedSubject: v.string(),
    dryRun: v.boolean(),
    clerkDeleted: v.optional(v.boolean()),
    tokensExpired: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    if (!args.dryRun && (!args.clerkDeleted || !args.tokensExpired))
      return fail("ERASURE_CONFIRMATION_REQUIRED")
    const request = await ctx.db.get(args.requestId)
    if (request?.content.kind !== "deletion")
      return fail("DELETION_REQUEST_REQUIRED")
    const accountId = request.content.accountId
    const account = await ctx.db.get(accountId)
    if (!account) return { status: "account_missing" as const, changed: false }
    const issuer = process.env.AUTH_ISSUER_URL
    if (
      !issuer ||
      !isClerkAccount(account, issuer) ||
      account.subject !== args.expectedSubject
    )
      return fail("ERASURE_IDENTITY_MISMATCH")

    const requests = await ctx.db
      .query("contactRequests")
      .withIndex("by_account", (q) => q.eq("content.accountId", accountId))
      .take(2)
    const accounts = await bounded(ctx.db.query("accounts"))
    if (
      requests.length !== 1 ||
      accounts.some(
        (a) =>
          a._id !== accountId &&
          (a.tokenIdentifier === account.tokenIdentifier ||
            a.subject === account.subject),
      )
    )
      return fail("ERASURE_AMBIGUOUS_IDENTITY")
    if (
      account.role === "admin" &&
      !accounts.some(
        (a) =>
          a._id !== accountId &&
          a.role === "admin" &&
          isClerkAccount(a, issuer),
      )
    )
      return fail("ERASURE_LAST_ADMIN")

    const neutral = accounts.filter((a) => a.tokenIdentifier === ERASED_TOKEN)
    const placeholder = neutral[0]
    if (
      neutral.length > 1 ||
      (placeholder &&
        (placeholder.issuer !== erased.issuer ||
          placeholder.subject !== erased.subject ||
          placeholder.role !== "spectator" ||
          placeholder.displayName !== undefined))
    )
      return fail("ERASURE_INVALID_PLACEHOLDER")

    const auth = await bounded(ctx.db.query("authSessions"))
    const mine = auth.filter(
      (a) => a.issuer === issuer && a.subject === account.subject,
    )
    const sessionKeys = new Set(mine.map((s) => s.sid))
    if (
      sessionKeys.size !== mine.length ||
      auth.some(
        (a) =>
          sessionKeys.has(a.sid) &&
          (a.issuer !== issuer || a.subject !== account.subject),
      )
    )
      return fail("ERASURE_AMBIGUOUS_IDENTITY")

    const sessions = await bounded(ctx.db.query("liveSessions"))
    const byId = new Map(sessions.map((s) => [s._id, s]))
    const involved = new Set<Id<"liveSessions">>()
    for (const session of sessions) {
      const emitter = session.emitterAccountId === accountId
      if (emitter && session.status === "active")
        return fail("ERASURE_ACTIVE_BROADCAST")
      if (!emitter && sessionKeys.has(session.emitterAuthSessionId))
        return fail("ERASURE_AMBIGUOUS_IDENTITY")
      if (emitter || session.startedBy === accountId) involved.add(session._id)
    }
    const events = (await bounded(ctx.db.query("operationEvents"))).filter(
      (e) => e.actorId === accountId,
    )
    for (const e of events) if (e.type === "handoff") involved.add(e.sessionId)

    const detached = new Set<Id<"positions">>()
    const points = (await bounded(ctx.db.query("positions"), 8_000)).filter(
      (p) => {
        const own = ownsPosition(p, accountId, byId, involved)
        if (!own && p.withdrawnBy !== accountId) return false
        if (p.owner !== undefined || !p.source)
          return fail("ERASURE_LEGACY_POSITION")
        if (own) detached.add(p._id)
        return true
      },
    )
    const affected = sessions.filter(
      (s) =>
        s.startedBy === accountId ||
        s.emitterAccountId === accountId ||
        s.endedBy === accountId ||
        s.handoffToAccountId === accountId ||
        (s.lastPositionId && detached.has(s.lastPositionId)),
    )
    if (
      affected.some(
        (s) =>
          s.status === "active" &&
          s.lastPositionId &&
          detached.has(s.lastPositionId),
      )
    )
      return fail("ERASURE_ACTIVE_BROADCAST")

    const allGrants = await bounded(ctx.db.query("groupReferents"))
    if (
      placeholder &&
      allGrants.some(
        (g) => g.accountId === placeholder._id && g.revokedAt === undefined,
      )
    )
      return fail("ERASURE_INVALID_PLACEHOLDER")
    const grants = allGrants.filter(
      (g) =>
        g.accountId === accountId ||
        g.grantedBy === accountId ||
        g.revokedBy === accountId,
    )
    const history = (
      await bounded(ctx.db.query("administrativeEvents"))
    ).filter((e) => e.accountId === accountId || e.actorId === accountId)
    const policies = (await bounded(ctx.db.query("trackingPolicies"))).filter(
      (p) => p.createdBy === accountId,
    )
    const counts = {
      positions: points.length,
      authorizations: grants.length,
      sessions: affected.length,
      revokedTokens: mine.length,
      operationEvents: events.length,
      administrativeEvents: history.length,
      policies: policies.length,
    }
    if (Object.values(counts).reduce((sum, count) => sum + count, 0) > 3_000)
      return fail("ERASURE_VOLUME_EXCEEDED")
    if (args.dryRun) return { status: "ready" as const, changed: false, counts }

    let neutralId = placeholder?._id
    async function neutralAccount() {
      neutralId ??= await ctx.db.insert("accounts", {
        ...erased,
        tokenIdentifier: ERASED_TOKEN,
      })
      return neutralId
    }
    for (const p of points)
      await ctx.db.patch(p._id, {
        ...(detached.has(p._id)
          ? {
              accountId: undefined,
              sessionId: undefined,
              generation: undefined,
              requestId: undefined,
              sampleId: undefined,
            }
          : {}),
        ...(p.withdrawnBy === accountId ? { withdrawnBy: undefined } : {}),
      })
    for (const s of affected) {
      const redacted = `erased:${s._id}`
      await ctx.db.patch(s._id, {
        ...(s.startedBy === accountId
          ? {
              startedBy: await neutralAccount(),
              startRequestId: redacted,
            }
          : {}),
        ...(s.emitterAccountId === accountId
          ? {
              emitterAccountId: await neutralAccount(),
              deviceId: redacted,
              emitterAuthSessionId: redacted,
            }
          : {}),
        ...(s.lastPositionId && detached.has(s.lastPositionId)
          ? { lastPositionId: undefined }
          : {}),
        ...(s.endedBy === accountId ? { endedBy: undefined } : {}),
        ...(s.handoffToAccountId === accountId
          ? { handoffToAccountId: undefined }
          : {}),
      })
    }
    for (const grant of grants) {
      if (grant.accountId === accountId) await ctx.db.delete(grant._id)
      else
        await ctx.db.patch(grant._id, {
          ...(grant.grantedBy === accountId
            ? { grantedBy: await neutralAccount() }
            : {}),
          ...(grant.revokedBy === accountId ? { revokedBy: undefined } : {}),
        })
    }
    for (const p of policies)
      await ctx.db.patch(p._id, { createdBy: await neutralAccount() })
    for (const e of history)
      await ctx.db.patch(e._id, {
        ...(e.actorId === accountId ? { actorId: await neutralAccount() } : {}),
        ...(e.accountId === accountId ? { accountId: undefined } : {}),
      })
    for (const e of events) await ctx.db.patch(e._id, { actorId: undefined })
    for (const s of mine) await ctx.db.delete(s._id)
    await ctx.db.delete(accountId)
    return { status: "erased" as const, changed: true, counts }
  },
})
