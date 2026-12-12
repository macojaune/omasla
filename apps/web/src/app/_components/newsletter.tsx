import type { FormEvent } from "react"
import { useState } from "react"
import { useAction } from "convex/react"

import { api } from "@omasla/convex"

const errors = {
  invalid: "Vérifie ton adresse e-mail et coche la case pour t’inscrire.",
  throttled: "Trop de demandes rapprochées. Réessaie un peu plus tard.",
  unavailable:
    "Impossible de confirmer l’envoi. Réessaie dans quelques minutes.",
}

export function Newsletter() {
  const subscribe = useAction(api.newsletter.subscribe)
  const [status, setStatus] = useState<
    "idle" | "sending" | "requested" | keyof typeof errors
  >("idle")
  const sending = status === "sending"

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    const data = new FormData(event.currentTarget)
    const email = data.get("email")
    if (typeof email !== "string" || !email.trim() || !data.has("consent")) {
      setStatus("invalid")
      return
    }
    setStatus("sending")
    try {
      const result = await subscribe({ email: email.trim(), consent: true })
      setStatus(result.status)
    } catch {
      setStatus("unavailable")
    }
  }

  return (
    <section className="mas-newsletter" aria-labelledby="newsletter-titre">
      <div>
        <h2 id="newsletter-titre">
          L’appli{" "}
          <span>
            arrive&#8239;!
            <svg viewBox="0 0 240 19" fill="currentColor" aria-hidden="true">
              <path d="M3 11C56 1 173-4 232 6Q240 8 237 11C182 6 127 8 88 12L131 12Q136 13 130 15C89 15 42 17 7 19Q-2 17 3 11Z" />
            </svg>
          </span>
        </h2>
        <p>On t’envoie le lien dès qu’Omasla sort sur iPhone et Android.</p>
      </div>
      {status === "requested" ? (
        <div role="status">
          <h3>Regarde ta boîte mail</h3>
          <p>
            Pour terminer ton inscription, clique sur le lien de confirmation.
            Si tu es déjà inscrit, tu n’as rien à faire.
          </p>
        </div>
      ) : (
        <form
          method="post"
          onSubmit={(event) => void submit(event)}
          aria-busy={sending}
        >
          <div className="mas-subscribe">
            <label className="sr-only" htmlFor="newsletter-email">
              Ton adresse e-mail
            </label>
            <input
              id="newsletter-email"
              name="email"
              placeholder="Ton e-mail"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              disabled={sending}
            />
            <button type="submit" disabled={sending}>
              {sending ? "Envoi…" : "Je m’inscris"}
            </button>
          </div>
          <label className="mas-consent">
            <input name="consent" type="checkbox" required disabled={sending} />
            Je m’inscris à la newsletter pour recevoir la date de sortie et les
            nouveautés d’Omasla par e-mail.
          </label>
          <p className="mas-privacy">
            Désinscription à tout moment.{" "}
            <a href="/politique-de-confidentialite">Confidentialité</a>
          </p>
          {status !== "idle" && status !== "sending" && (
            <p role="alert">{errors[status]}</p>
          )}
        </form>
      )}
    </section>
  )
}
