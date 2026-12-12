import { createFileRoute, notFound } from "@tanstack/react-router"
import { createServerFn } from "@tanstack/react-start"
import matter from "gray-matter"
import { Map } from "lucide-react"
import { marked } from "marked"
import { z } from "zod"

import { MasBrand } from "~/app/_components/mas-brand"
import { MasFooter } from "~/app/_components/mas-footer"
import { ContactForm, DeletionForm } from "~/app/contact-forms"
import contact from "~/content/contact.md?raw"
import legal from "~/content/mentions-legales.md?raw"
import privacy from "~/content/politique-de-confidentialite.md?raw"
import deletion from "~/content/suppression-de-compte.md?raw"

const legalPages = {
  contact,
  "suppression-de-compte": deletion,
  "mentions-legales": legal,
  "politique-de-confidentialite": privacy,
}

const getPage = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    const source = Object.hasOwn(legalPages, slug)
      ? legalPages[slug as keyof typeof legalPages]
      : undefined
    if (!source) return null
    const { data, content } = matter(source)
    return {
      title: typeof data.title === "string" ? data.title : undefined,
      date: typeof data.date === "string" ? data.date : undefined,
      description:
        typeof data.description === "string" ? data.description : undefined,
      html: await marked(content),
    }
  })

export const Route = createFileRoute("/$slug")({
  loader: async ({ params }) => {
    const page = await getPage({ data: params.slug })
    // TanStack Router uses a structured object to trigger the route 404.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!page) throw notFound()
    return page
  },
  head: ({ loaderData }) => ({
    meta: [
      ...(loaderData?.title ? [{ title: loaderData.title + " · Omasla" }] : []),
      ...(loaderData?.description
        ? [{ name: "description", content: loaderData.description }]
        : []),
    ],
  }),
  component: LegalPage,
})

function LegalPage() {
  const { title, date, html } = Route.useLoaderData()
  const { slug } = Route.useParams()
  return (
    <div className="mas-site">
      <nav className="mas-nav" aria-label="Navigation principale">
        <MasBrand />
        <a href="/map" className="mas-link mas-map-link ml-auto">
          <Map size={19} aria-hidden="true" /> Voir la carte
        </a>
      </nav>
      <main className="mas-article">
        <h1>{title}</h1>
        {date && <p className="mb-8 text-sm">Mise à jour du {date}</p>}
        <article
          className="space-y-4 leading-7 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-9 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mb-3 [&_ul]:list-disc [&_ul]:pl-5"
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {slug === "contact" && <ContactForm />}
        {slug === "suppression-de-compte" && <DeletionForm />}
      </main>
      <MasFooter />
    </div>
  )
}
