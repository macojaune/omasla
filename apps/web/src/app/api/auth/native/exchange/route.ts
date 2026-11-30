import { z } from "zod"

import { exchangeNativeGrant } from "@omasla/auth/native"

import { clerkEnabled } from "../../../../../auth/clerk.server"

export async function POST(req: Request) {
  if (clerkEnabled()) return new Response(null, { status: 410 })
  const body = z
    .object({ code: z.string(), verifier: z.string() })
    .strict()
    .safeParse(await req.json().catch(() => null))
  if (!body.success)
    return Response.json({ error: "invalid_request" }, { status: 400 })
  const result = await exchangeNativeGrant(body.data.code, body.data.verifier)
  return Response.json(result ?? { error: "invalid_grant" }, {
    status: result ? 200 : 401,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  })
}
