import type { Alert } from "react-native"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@omasla/convex"

import { requestAccountDeletion } from "./account-deletion"

const { alert, connect, mutation } = vi.hoisted(() => ({
  alert: vi.fn<typeof Alert.alert>(),
  connect: vi.fn(),
  mutation: vi.fn(),
}))
vi.mock("react-native", () => ({ Alert: { alert }, Platform: { OS: "ios" } }))
vi.mock("./write-api", () => ({ authenticatedClient: connect }))

beforeEach(() => {
  vi.resetAllMocks()
  connect.mockResolvedValue({ mutation })
  mutation.mockResolvedValue({ received: true })
})

function confirm() {
  const action = alert.mock.calls[0]?.[2]?.find(
    (button) => button.style === "destructive",
  )
  if (!action?.onPress) throw new Error("Missing confirmation action")
  action.onPress()
}

describe("account deletion request", () => {
  it("explains manual processing and retention before an explicit confirmation", async () => {
    const receipt = requestAccountDeletion("clerk:user_test", () => true)
    expect(alert.mock.calls[0]?.[1]).toMatch(
      /manuellement.*confirmera sous 7 jours.*actif.*sans lien avec ton compte/,
    )
    expect(connect).not.toHaveBeenCalled()
    confirm()
    await expect(receipt).resolves.toBe(true)
    expect(mutation).toHaveBeenCalledOnce()
    expect(mutation).toHaveBeenCalledWith(api.contact.requestDeletion, {
      confirmed: true,
      expectedSubject: "clerk:user_test",
    })
  })

  it("does not submit after cancellation or dismissal", async () => {
    const cancelled = requestAccountDeletion("clerk:user_test", () => true)
    alert.mock.calls[0]?.[2]
      ?.find((button) => button.style === "cancel")
      ?.onPress?.()
    await expect(cancelled).resolves.toBe(false)
    const dismissed = requestAccountDeletion("clerk:user_test", () => true)
    alert.mock.calls[1]?.[3]?.onDismiss?.()
    await expect(dismissed).resolves.toBe(false)
    expect(connect).not.toHaveBeenCalled()
    expect(mutation).not.toHaveBeenCalled()
  })

  it("does not reuse consent after the signed-in user changed", async () => {
    const receipt = requestAccountDeletion("clerk:user_test", () => false)
    confirm()
    await expect(receipt).resolves.toBe(false)
    expect(connect).not.toHaveBeenCalled()
  })

  it("also checks the identity after the token exchange", async () => {
    const current = vi.fn().mockReturnValueOnce(true).mockReturnValue(false)
    const receipt = requestAccountDeletion("clerk:user_test", current)
    confirm()
    await expect(receipt).resolves.toBe(false)
    expect(connect).toHaveBeenCalledOnce()
    expect(mutation).not.toHaveBeenCalled()
  })

  it("does not claim a request was received without a server receipt", async () => {
    mutation.mockResolvedValue({ received: false })
    const receipt = requestAccountDeletion("clerk:user_test", () => true)
    confirm()
    await expect(receipt).rejects.toThrow("Missing deletion request receipt")
  })

  it("never acknowledges a failed request", async () => {
    mutation.mockRejectedValue(new Error("network"))
    const receipt = requestAccountDeletion("clerk:user_test", () => true)
    confirm()
    await expect(receipt).rejects.toThrow("network")
  })
})
