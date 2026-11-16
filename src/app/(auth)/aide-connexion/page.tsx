import type { Metadata } from 'next'
import Link from 'next/link'
import { MarqueSodeci } from '@/components/ui/marque-sodeci'

export const metadata: Metadata = { title: 'Retrouver mes accès — EI / MGP' }

export default function PageAideConnexion() {
  return <main id="contenu-principal" className="mx-auto min-h-screen max-w-xl space-y-6 px-4 py-12 sm:py-20">
    <MarqueSodeci tailleLogo="h-10" />
    <div className="space-y-5 rounded-2xl border bg-card p-5 sm:p-7">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-primary-700">Assistance de connexion</p><h1 className="mt-2 text-2xl font-semibold">Retrouver mes accès</h1></div>
      <p className="text-sm leading-6 text-secondary-700">La récupération des accès est gérée par l’administrateur de la plateforme. Cette page ne déclenche pas d’envoi automatique de courriel.</p>
      <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-secondary-700">
        <li>Contactez votre administrateur ou le référent qui vous a transmis votre compte.</li>
        <li>Indiquez votre nom et l’adresse e-mail professionnelle utilisée pour vous connecter. Ne communiquez jamais votre mot de passe ni le code d’accès d’une déclaration.</li>
        <li>Après vérification de votre identité, l’administrateur pourra vous remettre de nouveaux accès. Suivez les instructions reçues pour définir votre mot de passe.</li>
      </ol>
      <p className="rounded-xl bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">Vous cherchez à suivre une déclaration ? Utilisez sa référence et son code d’accès dans le suivi public. Un compte interne n’est pas nécessaire.</p>
      <div className="flex flex-wrap gap-3"><Link href="/login" className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground">Retour à la connexion</Link><Link href="/suivi" className="rounded-lg border px-4 py-2.5 text-sm font-medium hover:bg-muted">Suivre une déclaration</Link></div>
    </div>
  </main>
}
