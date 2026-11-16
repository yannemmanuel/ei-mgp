'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const VUE_PAR_ANCRE: Record<string, string> = {
  description: 'ensemble', rattachement: 'ensemble', identite: 'ensemble',
  investigations: 'traitement', 'actions-correctives': 'traitement',
  'pieces-jointes': 'documents', messagerie: 'echanges', historique: 'historique',
}

export function NavigationDossier({ vue, documents, echanges, peutVoirEchanges, planActionsAccessible = false }: {
  vue: string; documents: number; echanges: number; peutVoirEchanges: boolean; planActionsAccessible?: boolean
}) {
  const router = useRouter()
  const params = useSearchParams()
  const pathname = usePathname()
  // Les liens déjà diffusés vers #investigations, #messagerie, etc. restent fonctionnels.
  useEffect(() => {
    const synchroniser = () => {
      const ancre = window.location.hash.slice(1)
      const cible = VUE_PAR_ANCRE[ancre] ?? (/^(action|investigation)-/.test(ancre) ? 'traitement' : undefined)
      if (!cible || (cible === 'echanges' && !peutVoirEchanges)) return
      if (cible === vue) {
        document.getElementById(ancre)?.scrollIntoView?.({ block: 'start' })
        return
      }
      const query = new URLSearchParams(window.location.search)
      query.set('vue', cible)
      router.replace(`${pathname}?${query}#${ancre}`, { scroll: false })
    }
    synchroniser()
    window.addEventListener('hashchange', synchroniser)
    return () => window.removeEventListener('hashchange', synchroniser)
  }, [pathname, peutVoirEchanges, router, vue])

  const onglets = [
    ['ensemble', 'Vue d’ensemble'], ['traitement', 'Traitement'],
    ['documents', `Documents (${documents})`],
    ...(peutVoirEchanges ? [['echanges', `Échanges (${echanges})`]] : []),
    ['historique', 'Historique'],
  ]
  return <nav aria-label="Vues du dossier" className="overflow-x-auto rounded-xl border bg-card p-1">
    <ul className="flex min-w-max gap-1">{onglets.map(([cle, libelle]) => {
      const query = new URLSearchParams(params.toString())
      query.set('vue', cle)
      return <li key={cle}><Link href={`${pathname}?${query}`} prefetch={false} aria-current={vue === cle ? 'page' : undefined}
        className={cn('block min-h-10 rounded-lg px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', vue === cle ? 'bg-primary-50 text-primary-800' : 'text-secondary-600 hover:bg-muted')}>{libelle}</Link></li>
    })}
      {planActionsAccessible && <li><Link href="/plan-actions" className="block min-h-10 rounded-lg border border-primary-200 px-4 py-2.5 text-sm font-semibold text-primary-800 hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Plan d’actions</Link></li>}
    </ul>
  </nav>
}
