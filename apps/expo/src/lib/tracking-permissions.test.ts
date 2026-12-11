import type { Alert } from "react-native"
import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  prepareLocationPermissions,
  TrackingPermissionError,
  trackingPermissionProblem,
} from "./tracking-permissions"

const { platform, alert, location } = vi.hoisted(() => ({
  platform: { OS: "ios" },
  alert: vi.fn<typeof Alert.alert>(),
  location: {
    hasServicesEnabledAsync: vi.fn<() => Promise<boolean>>(),
    requestForegroundPermissionsAsync:
      vi.fn<() => Promise<{ granted: boolean }>>(),
    requestBackgroundPermissionsAsync:
      vi.fn<() => Promise<{ granted: boolean }>>(),
    getForegroundPermissionsAsync: vi.fn<() => Promise<{ granted: boolean }>>(),
    getBackgroundPermissionsAsync: vi.fn<() => Promise<{ granted: boolean }>>(),
  },
}))
vi.mock("react-native", () => ({ Alert: { alert }, Platform: platform }))
vi.mock("expo-location", () => location)

beforeEach(() => {
  vi.resetAllMocks()
  platform.OS = "ios"
  location.hasServicesEnabledAsync.mockResolvedValue(true)
  location.requestForegroundPermissionsAsync.mockResolvedValue({
    granted: true,
  })
  location.requestBackgroundPermissionsAsync.mockResolvedValue({
    granted: true,
  })
  location.getForegroundPermissionsAsync.mockResolvedValue({ granted: true })
  location.getBackgroundPermissionsAsync.mockResolvedValue({ granted: true })
})

function confirm() {
  const result = prepareLocationPermissions()
  const accept = alert.mock.calls[0]?.[2]?.find(
    (button) => button.text === "J’accepte",
  )
  if (!accept?.onPress) throw new Error("Missing consent action")
  accept.onPress()
  return result
}

describe("broadcast location consent", () => {
  it("explains public background sharing before either OS request", async () => {
    const result = prepareLocationPermissions()
    const dialog = alert.mock.calls[0]
    expect(dialog?.[1]).toMatch(
      /localisation.*position.*carte publique.*arrière-plan.*arrêter/,
    )
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled()
    dialog?.[2]?.find((button) => button.style === "cancel")?.onPress?.()
    await expect(result).resolves.toBe(false)
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it("treats dismissing the Android dialog as cancellation", async () => {
    platform.OS = "android"
    const result = prepareLocationPermissions()
    alert.mock.calls[0]?.[3]?.onDismiss?.()
    await expect(result).resolves.toBe(false)
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it("does not ask for background access when the foreground request fails", async () => {
    location.requestForegroundPermissionsAsync.mockResolvedValue({
      granted: false,
    })
    await expect(confirm()).rejects.toBeInstanceOf(TrackingPermissionError)
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it("explains how to recover from Allow Once, including a silent iOS refusal", async () => {
    location.requestBackgroundPermissionsAsync.mockResolvedValue({
      granted: false,
    })
    await expect(confirm()).rejects.toThrow(
      /Toujours.*réglages.*Une seule fois/,
    )
  })

  it("cannot proceed if the user withdrew foreground access while in Android settings", async () => {
    platform.OS = "android"
    location.getForegroundPermissionsAsync.mockResolvedValue({ granted: false })
    await expect(confirm()).rejects.toThrow(/localisation/)
    expect(location.requestBackgroundPermissionsAsync).toHaveBeenCalledOnce()
  })

  it("proceeds only with both permissions and enabled services", async () => {
    await expect(confirm()).resolves.toBe(true)
    expect(location.requestForegroundPermissionsAsync).toHaveBeenCalledBefore(
      location.requestBackgroundPermissionsAsync,
    )
    expect(location.getBackgroundPermissionsAsync).toHaveBeenCalledOnce()
  })

  it("rechecks Settings without prompting or implicitly starting a session", async () => {
    platform.OS = "android"
    location.hasServicesEnabledAsync.mockResolvedValueOnce(false)
    location.getBackgroundPermissionsAsync.mockResolvedValueOnce({
      granted: false,
    })
    expect((await trackingPermissionProblem())?.message).toMatch(
      /Active la localisation/,
    )
    expect((await trackingPermissionProblem())?.message).toMatch(
      /Toujours autoriser/,
    )
    await expect(trackingPermissionProblem()).resolves.toBeNull()
    expect(alert).not.toHaveBeenCalled()
    expect(location.requestForegroundPermissionsAsync).not.toHaveBeenCalled()
    expect(location.requestBackgroundPermissionsAsync).not.toHaveBeenCalled()
  })

  it("does not prompt on web", async () => {
    platform.OS = "web"
    await expect(prepareLocationPermissions()).rejects.toThrow(/iOS ou Android/)
    expect(alert).not.toHaveBeenCalled()
  })
})
