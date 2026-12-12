import { convexTest } from "convex-test"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api, internal } from "../convex/_generated/api"
import { ERASED_TOKEN } from "../convex/erasure"
import schema from "../convex/schema"

const firstPage = { paginationOpts: { numItems: 50, cursor: null } }
const modules = import.meta.glob("../convex/**/!(*.test|auth.config)*.ts")
const now = Date.UTC(2026, 11, 11)
const issuer = "https://omasla.example.invalid"
const claims = (name: string, hex: string) => ({
  issuer,
  subject: `clerk:user_${name}`,
  tokenIdentifier: `${issuer}|clerk:user_${name}`,
  name,
  sid: hex.repeat(64),
  sessionExpiresAt: now + 3_600_000,
})
const subject = claims("Fictif", "a")
const other = claims("Autre", "b")
const erase = internal.erasure.processDeletion
const location = { latitude: 16.241, longitude: -61.53, observedAt: now }

async function setup() {
  const t = convexTest(schema, modules)
  const admin = t.withIdentity(claims("Admin", "c"))
  const user = t.withIdentity(subject)
  const peer = t.withIdentity(other)
  const adminId = await admin.mutation(api.accounts.ensure, {})
  const id = await user.mutation(api.accounts.ensure, {})
  const peerId = await peer.mutation(api.accounts.ensure, {})
  await t.run((ctx) => ctx.db.patch(adminId, { role: "admin" }))
  await user.mutation(api.contact.requestDeletion, {
    confirmed: true,
    expectedSubject: subject.subject,
  })
  const [request] = (await admin.query(api.contact.inbox, firstPage)).page
  if (!request) throw new Error("Missing test request")
  const input = {
    requestId: request.id,
    expectedSubject: subject.subject,
    dryRun: false,
    clerkDeleted: true,
    tokensExpired: true,
  }
  async function prepareLive() {
    const groupId = await admin.mutation(api.groups.create, {
      title: "Groupe fictif",
    })
    await admin.mutation(api.administration.setRole, {
      accountId: id,
      role: "moderator",
    })
    await admin.mutation(api.administration.grantReferent, {
      groupId,
      accountId: id,
    })
    await user.mutation(api.administration.grantReferent, {
      groupId,
      accountId: peerId,
    })
    const policyId = await user.mutation(api.administration.setPolicy, {
      policy: {
        freshForMs: 300_000,
        hideAfterMs: 1_200_000,
        maxDurationMs: 3_600_000,
        maxFutureSkewMs: 1000,
        maxSampleAgeMs: 120_000,
        maxAccuracyMeters: 50,
        zone: {
          latitude: 16.241,
          longitude: -61.53,
          radiusMeters: 1000,
          confirmationMs: 20_000,
        },
        speed: {
          thresholdMps: 10,
          persistenceMs: 10_000,
          warningMs: 10_000,
          maxGapMs: 15_000,
        },
      },
    })
    const start = async () => {
      const session = await user.mutation(api.sessions.start, {
        groupId,
        deviceId: "phone-a",
        requestId: "start-a",
      })
      const emitter = {
        sessionId: session.id,
        deviceId: session.deviceId,
        generation: session.generation,
      }
      await user.mutation(api.telemetry.ingest, {
        ...emitter,
        ...location,
        sampleId: "sample-a",
      })
      return emitter
    }
    return { groupId, policyId, start }
  }
  return { t, user, peer, admin, id, peerId, adminId, input, prepareLive }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
  vi.stubEnv("AUTH_ISSUER_URL", issuer)
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe("Effacement manuel d’un compte Clerk", () => {
  it("détache les points, neutralise les références obligatoires et préserve le catalogue et les archives", async () => {
    const { t, user, peer, admin, id, peerId, input, prepareLive } =
      await setup()
    const { groupId, policyId, start } = await prepareLive()
    const observation = await user.mutation(api.observations.create, {
      ...location,
      groupId,
      requestId: "observation-a",
    })
    const another = await peer.mutation(api.observations.create, {
      ...location,
      groupId,
      requestId: "observation-b",
    })
    await user.mutation(api.observations.retract, { positionId: another })
    const emitter = await start()
    await user.mutation(api.sessions.stop, { ...emitter, reason: "manual" })
    await user.mutation(api.authSessions.revokeCurrentSession, {})
    await peer.mutation(api.authSessions.revokeCurrentSession, {})
    const { archive, legacy, owner } = await t.run(async (ctx) => {
      const owner = await ctx.db.insert("users", {
        pushToken: "fictif",
        group: groupId,
      })
      const legacy = await ctx.db.insert("positions", {
        owner,
        group: groupId,
        latitude: 16,
        longitude: -61,
        fromApp: true,
      })
      const archive = await ctx.db.insert("legacyArchiveBatches", {
        sourceKey: "2026-fictif",
        tableName: "positions",
        batchIndex: 0,
        rows: [{ raw: "fictif", flags: [] }],
        sha256: "test",
      })
      return { archive, legacy, owner }
    })
    const snapshot = () =>
      t.run(async (ctx) => ({
        group: await ctx.db.get(groupId),
        legacy: await ctx.db.get(legacy),
        archive: await ctx.db.get(archive),
        owner: await ctx.db.get(owner),
        peer: await ctx.db.get(peerId),
      }))
    const before = await snapshot()
    const catalog = await t.query(api.catalog.list, {})
    const pointId = before.group?.lastPositionId
    if (!pointId) throw new Error("Missing live point")
    const preview = await t.mutation(erase, {
      requestId: input.requestId,
      expectedSubject: input.expectedSubject,
      dryRun: true,
    })
    expect(preview).toMatchObject({
      status: "ready",
      changed: false,
      counts: { positions: 3, revokedTokens: 1, sessions: 1 },
    })
    expect((await t.run((ctx) => ctx.db.get(pointId)))?.accountId).toBe(id)
    expect(
      await t.run((ctx) => ctx.db.query("accounts").collect()),
    ).toHaveLength(3)
    expect(await t.mutation(erase, input)).toMatchObject({
      status: "erased",
      changed: true,
    })
    expect(await snapshot()).toEqual(before)
    expect(await t.query(api.catalog.list, {})).toEqual(catalog)
    const result = await t.run(async (ctx) => ({
      old: await ctx.db.get(id),
      point: await ctx.db.get(pointId),
      author: await ctx.db.get(observation),
      other: await ctx.db.get(another),
      live: await ctx.db.get(emitter.sessionId),
      policy: await ctx.db.get(policyId),
      grants: await ctx.db.query("groupReferents").collect(),
      events: await ctx.db.query("operationEvents").collect(),
      history: await ctx.db.query("administrativeEvents").collect(),
      auth: await ctx.db.query("authSessions").collect(),
      accounts: await ctx.db.query("accounts").collect(),
    }))
    expect(result.old).toBeNull()
    expect(result.point).toMatchObject({
      ...location,
      group: groupId,
      source: "referent",
    })
    expect(result.author).toMatchObject({
      ...location,
      group: groupId,
      source: "community",
    })
    for (const key of [
      "accountId",
      "sessionId",
      "generation",
      "sampleId",
      "requestId",
    ]) {
      expect(result.point).not.toHaveProperty(key)
      expect(result.author).not.toHaveProperty(key)
    }
    expect(result.other).toMatchObject({
      accountId: peerId,
      requestId: "observation-b",
      withdrawnAt: now,
    })
    expect(result.other).not.toHaveProperty("withdrawnBy")
    const neutral = result.accounts.find(
      (a) => a.tokenIdentifier === ERASED_TOKEN,
    )
    if (!neutral) throw new Error("Missing neutral account")
    expect(result.live).toMatchObject({
      status: "ended",
      startedBy: neutral._id,
      emitterAccountId: neutral._id,
    })
    expect(result.live).not.toHaveProperty("lastPositionId")
    expect(result.policy?.createdBy).toBe(neutral._id)
    expect(result.grants).toMatchObject([
      { accountId: peerId, grantedBy: neutral._id },
    ])
    expect(result.auth).toMatchObject([
      { sid: other.sid, subject: other.subject },
    ])
    for (const personal of [
      id,
      subject.subject,
      subject.sid,
      "phone-a",
      "start-a",
      "sample-a",
      "observation-a",
    ])
      expect(JSON.stringify(result)).not.toContain(personal)
    expect(
      (
        await admin.query(api.administration.readAdminDirectory, {})
      ).accounts.map((a) => a.id),
    ).not.toContain(neutral._id)
    await expect(
      admin.mutation(api.administration.setRole, {
        accountId: neutral._id,
        role: "admin",
      }),
    ).rejects.toThrow("ACCOUNT_NOT_FOUND")
    await expect(
      admin.mutation(api.administration.grantReferent, {
        accountId: neutral._id,
        groupId,
      }),
    ).rejects.toThrow("NOT_FOUND")
    expect(await t.mutation(erase, input)).toEqual({
      status: "account_missing",
      changed: false,
    })
    expect(
      (await admin.query(api.contact.inbox, firstPage)).page,
    ).toMatchObject([{ identity: null }])
    await admin.mutation(api.contact.close, { id: input.requestId })
    expect((await admin.query(api.contact.inbox, firstPage)).page).toEqual([])
  })

  it("préserve le nouveau diffuseur et ses points après passation, annule une passation vers le compte supprimé", async () => {
    const { t, user, peer, id, peerId, input, prepareLive } = await setup()
    const { groupId, start } = await prepareLive()
    const emitter = await start()
    await user.mutation(api.sessions.offerHandoff, {
      ...emitter,
      targetAccountId: peerId,
    })
    const next = await peer.mutation(api.sessions.acceptHandoff, {
      ...emitter,
      deviceId: "phone-b",
    })
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_ACTIVE_BROADCAST",
    )
    vi.setSystemTime(now + 1000)
    const current = {
      sessionId: next.id,
      deviceId: next.deviceId,
      generation: next.generation,
    }
    await peer.mutation(api.telemetry.ingest, {
      ...current,
      ...location,
      observedAt: now + 1000,
      sampleId: "sample-b",
    })
    await peer.mutation(api.sessions.offerHandoff, {
      ...current,
      targetAccountId: id,
    })
    const group = await t.run((ctx) => ctx.db.get(groupId))
    if (!group?.lastPositionId) throw new Error("Missing test point")
    const peerPoint = group.lastPositionId
    const before = await t.run((ctx) => ctx.db.get(peerPoint))
    expect(await t.mutation(erase, input)).toMatchObject({ changed: true })
    expect(await t.run((ctx) => ctx.db.get(peerPoint))).toEqual(before)
    expect(await t.run((ctx) => ctx.db.get(groupId))).toEqual(group)
    const live = await t.run((ctx) => ctx.db.get(next.id))
    expect(live).toMatchObject({
      emitterAccountId: peerId,
      deviceId: "phone-b",
      emitterAuthSessionId: other.sid,
      status: "active",
      lastPositionId: peerPoint,
    })
    expect(live).not.toHaveProperty("handoffToAccountId")
    expect(live?.startedBy).not.toBe(id)
    vi.setSystemTime(now + 2000)
    expect(
      await peer.mutation(api.telemetry.ingest, {
        ...current,
        ...location,
        observedAt: now + 2000,
        sampleId: "sample-b2",
      }),
    ).toMatchObject({ accepted: true })
  })

  it("refuse un direct en cours même à blanc, et dissocie un point identifiable par sa seule session après l’arrêt", async () => {
    const { t, user, input, prepareLive } = await setup()
    const { start, groupId } = await prepareLive()
    const emitter = await start()
    await expect(t.mutation(erase, { ...input, dryRun: true })).rejects.toThrow(
      "ERASURE_ACTIVE_BROADCAST",
    )
    await user.mutation(api.sessions.stop, { ...emitter, reason: "manual" })
    const point = await t.run(async (ctx) => {
      const p = (await ctx.db.get(groupId))?.lastPositionId
      if (!p) throw new Error("Missing point")
      await ctx.db.patch(p, { accountId: undefined })
      return p
    })
    await t.mutation(erase, input)
    expect(await t.run((ctx) => ctx.db.get(point))).not.toHaveProperty(
      "sessionId",
    )
  })

  it("rejette les autres demandes, les erreurs de cible, les confirmations absentes et les autres émetteurs de jetons", async () => {
    const { t, input, id } = await setup()
    const contact = await t.run((ctx) =>
      ctx.db.insert("contactRequests", {
        content: {
          kind: "contact",
          email: "fictif@example.invalid",
          message: "test",
        },
      }),
    )
    await expect(
      t.mutation(erase, { ...input, requestId: contact }),
    ).rejects.toThrow("DELETION_REQUEST_REQUIRED")
    await expect(
      t.mutation(erase, { ...input, expectedSubject: other.subject }),
    ).rejects.toThrow("ERASURE_IDENTITY_MISMATCH")
    for (const patch of [
      { clerkDeleted: false },
      { tokensExpired: false },
      { tokensExpired: undefined },
    ]) {
      await expect(t.mutation(erase, { ...input, ...patch })).rejects.toThrow(
        "ERASURE_CONFIRMATION_REQUIRED",
      )
    }
    vi.stubEnv("AUTH_ISSUER_URL", "https://other.invalid")
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_IDENTITY_MISMATCH",
    )
    expect(await t.run((ctx) => ctx.db.get(id))).toMatchObject({
      subject: subject.subject,
    })
  })

  it("ne retire jamais le dernier administrateur", async () => {
    const { t, id, adminId, input } = await setup()
    await t.run(async (ctx) => {
      await ctx.db.patch(id, { role: "admin" })
      await ctx.db.patch(adminId, { role: "moderator" })
    })
    await expect(t.mutation(erase, input)).rejects.toThrow("ERASURE_LAST_ADMIN")
    expect((await t.run((ctx) => ctx.db.get(id)))?.role).toBe("admin")
  })

  it("refuse une identité, une demande ou une attribution de position ambiguë avant toute écriture", async () => {
    const { t, user, id, peerId, input, prepareLive } = await setup()
    const duplicate = await t.run((ctx) =>
      ctx.db.insert("contactRequests", {
        content: { kind: "deletion", accountId: id },
      }),
    )
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_AMBIGUOUS_IDENTITY",
    )
    await t.run((ctx) => ctx.db.delete(duplicate))
    const duplicateAccount = await t.run((ctx) =>
      ctx.db.insert("accounts", {
        issuer,
        subject: subject.subject,
        tokenIdentifier: subject.tokenIdentifier,
        role: "spectator",
      }),
    )
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_AMBIGUOUS_IDENTITY",
    )
    await t.run((ctx) => ctx.db.delete(duplicateAccount))
    const { start, groupId } = await prepareLive()
    const emitter = await start()
    await user.mutation(api.sessions.stop, { ...emitter, reason: "manual" })
    const point = await t.run(async (ctx) => {
      const p = (await ctx.db.get(groupId))?.lastPositionId
      if (!p) throw new Error("Missing point")
      await ctx.db.patch(p, { accountId: peerId })
      return p
    })
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_AMBIGUOUS_POSITION",
    )
    expect((await t.run((ctx) => ctx.db.get(point)))?.accountId).toBe(peerId)
    expect((await t.run((ctx) => ctx.db.get(id)))?.subject).toBe(
      subject.subject,
    )
  })

  it("refuse un point historique attribué à tort et une identité neutralisée dotée de droits", async () => {
    const { t, admin, id, input } = await setup()
    const group = await admin.mutation(api.groups.create, {
      title: "Historique fictif",
    })
    const legacy = await t.run((ctx) =>
      ctx.db.insert("positions", {
        group,
        fromApp: true,
        latitude: 16,
        longitude: -61,
        accountId: id,
      }),
    )
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_LEGACY_POSITION",
    )
    expect((await t.run((ctx) => ctx.db.get(legacy)))?.accountId).toBe(id)
    await t.run(async (ctx) => {
      await ctx.db.patch(legacy, { accountId: undefined })
      await ctx.db.insert("accounts", {
        subject: "erased",
        issuer: "urn:omasla:erased",
        tokenIdentifier: ERASED_TOKEN,
        role: "admin",
      })
    })
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_INVALID_PLACEHOLDER",
    )
    expect(await t.run((ctx) => ctx.db.get(id))).not.toBeNull()
  })

  it("refuse un volume non pris en charge sans traiter de sous-ensemble", async () => {
    const { t, id, input } = await setup()
    await t.run(async (ctx) => {
      for (let i = 0; i < 751; i++)
        await ctx.db.insert("authSessions", {
          subject: subject.subject,
          issuer,
          sid: String(i),
          expiresAt: now - 1,
        })
    })
    await expect(t.mutation(erase, input)).rejects.toThrow(
      "ERASURE_VOLUME_EXCEEDED",
    )
    expect(
      await t.run((ctx) => ctx.db.query("authSessions").collect()),
    ).toHaveLength(751)
    expect(await t.run((ctx) => ctx.db.get(id))).not.toBeNull()
  })
})
