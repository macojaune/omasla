import type { FormEvent } from "react"
import { useState } from "react"
import { ConvexHttpClient } from "convex/browser"
import { useConvexAuth, useQuery } from "convex/react"

import { api } from "@omasla/convex"
import { Button } from "@omasla/ui/button"

import { useBrowserAuth } from "~/auth/browser"
import { env } from "~/env"

const field =
  "mt-2 block w-full rounded-lg border border-input bg-background px-3 py-3 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
const action =
  "h-auto whitespace-normal rounded-lg bg-violet-700 px-5 py-3 text-white hover:bg-violet-800"

export function ContactForm() {
  const [busy, setBusy] = useState(false)
  const [received, setReceived] = useState(false)
  const [error, setError] = useState("")
  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const email = data.get("email")
    const message = data.get("message")
    if (
      typeof email !== "string" ||
      typeof message !== "string" ||
      !message.trim()
    )
      return setError("Écris ton message avant de l’envoyer.")
    setBusy(true)
    setError("")
    try {
      const client = new ConvexHttpClient(env.NEXT_PUBLIC_CONVEX_URL)
      await client.mutation(api.contact.send, { email, message })
      setReceived(true)
    } catch (failure) {
      const detail = failure instanceof Error ? failure.message : ""
      setError(
        detail.includes("CONTACT_THROTTLED")
          ? "Trop de messages rapprochés. Patiente un peu avant de réessayer."
          : detail.includes("INVALID_INPUT")
            ? "Vérifie ton adresse e-mail et ton message."
            : "Envoi non confirmé. Vérifie ta connexion puis réessaie.",
      )
    } finally {
      setBusy(false)
    }
  }
  if (received)
    return (
      <p
        role="status"
        className="mt-8 border-l-4 border-violet-600 pl-4 font-medium"
      >
        Message reçu. L’équipe pourra te répondre à l’adresse indiquée.
      </p>
    )
  return (
    <form className="mt-8 space-y-5" onSubmit={(event) => void send(event)}>
      <label className="block font-medium">
        Ton adresse e-mail
        <input
          required
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          className={field}
          disabled={busy}
        />
      </label>
      <label className="block font-medium">
        Ton message
        <textarea
          required
          name="message"
          rows={6}
          maxLength={3000}
          className={field}
          disabled={busy}
          aria-describedby="message-note"
        />
      </label>
      <p className="text-muted-foreground text-sm" id="message-note">
        N’envoie ni code de connexion ni pièce d’identité. Ces deux champs sont
        nécessaires pour traiter ta demande et te répondre.
      </p>
      {error && (
        <p role="alert" className="font-medium">
          {error}
        </p>
      )}
      <Button type="submit" className={action} disabled={busy}>
        {busy ? "Envoi en cours…" : "Envoyer mon message"}
      </Button>
    </form>
  )
}

export function DeletionForm() {
  const { status, accessToken } = useBrowserAuth()
  const { isAuthenticated } = useConvexAuth()
  const account = useQuery(api.accounts.me, isAuthenticated ? {} : "skip")
  const pending = useQuery(
    api.contact.deletionPending,
    isAuthenticated ? {} : "skip",
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !isAuthenticated || pending !== false || account === undefined)
      return
    setBusy(true)
    setError("")
    try {
      const token = await accessToken({ forceRefreshToken: true })
      if (!token) throw new Error("AUTH_REQUIRED")
      const client = new ConvexHttpClient(env.NEXT_PUBLIC_CONVEX_URL)
      client.setAuth(token)
      const current = await client.query(api.accounts.me, {})
      if (current?.id !== account?.id) throw new Error("ACCOUNT_CHANGED")
      await client.mutation(api.contact.requestDeletion, { confirmed: true })
    } catch {
      setError(
        "Demande non confirmée. Vérifie ta connexion et ton compte, puis réessaie.",
      )
    } finally {
      setBusy(false)
    }
  }
  if (status !== "authenticated")
    return (
      <Button asChild className={action + " mt-8"}>
        <a href="/login?callbackUrl=/suppression-de-compte">
          Me connecter pour confirmer
        </a>
      </Button>
    )
  if (!isAuthenticated || pending === undefined || account === undefined)
    return (
      <p role="status" className="mt-6">
        Vérification de ta connexion…
      </p>
    )
  if (pending)
    return (
      <p role="status" className="mt-6 font-semibold">
        Demande reçue. Ton compte reste actif jusqu’à sa suppression par
        MarvinL.com.
      </p>
    )
  return (
    <form
      key={account?.id ?? "new"}
      className="mt-8 space-y-5"
      onSubmit={(event) => void confirm(event)}
    >
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          required
          className="mt-1 size-4 shrink-0"
          disabled={busy}
        />
        Je demande la suppression définitive du compte Omasla actuellement
        connecté et de ses données personnelles.
      </label>
      {error && <p role="alert">{error}</p>}
      <Button
        type="submit"
        variant="destructive"
        className="h-auto px-5 py-3 whitespace-normal"
        disabled={busy}
      >
        {busy ? "Envoi en cours…" : "Confirmer la demande de suppression"}
      </Button>
    </form>
  )
}
