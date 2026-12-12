import { mutation, query } from "./_generated/server"
import { authenticate, ensureAccount, findAccount } from "./lib/security"

// Even a first visit without an account row has an authenticated subject.
export const currentSubject = query({
  args: {},
  handler: async (ctx) => (await authenticate(ctx)).identity.subject,
})
export const ensure = mutation({
  args: {},
  handler: async (ctx) => (await ensureAccount(ctx)).account._id,
})
export const me = query({
  args: {},
  handler: async (ctx) => {
    if (!(await ctx.auth.getUserIdentity())) return null
    const { account } = await findAccount(ctx)
    return account ? { id: account._id, role: account.role } : null
  },
})
