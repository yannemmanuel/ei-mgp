import Link from 'next/link'
import { cn } from '@/lib/utils'

/** Recherche et vues rapides ; les autres critères restent dans l’URL. */
export function OutilsRegistre({ base, parametres, recherche, placeholder, vue, vues }: {
  base: string
  parametres: Record<string, string | string[] | undefined>
  recherche?: string
  placeholder: string
  vue: string
  vues: readonly { cle: string; libelle: string }[]
}) {
  const parametresSimples = Object.entries(parametres).filter((entree): entree is [string, string] => typeof entree[1] === 'string')
  const lienVue = (cle: string) => {
    const query = new URLSearchParams(parametresSimples)
    query.delete('page')
    query.delete('statut')
    query.delete('statutDossierId')
    if (cle === 'toutes') query.delete('vue'); else query.set('vue', cle)
    return `${base}?${query}`
  }
  const sansRecherche = new URLSearchParams(parametresSimples)
  sansRecherche.delete('recherche')
  sansRecherche.delete('page')
  return <section className="space-y-3" aria-label="Recherche et vues du registre">
    <form action={base} method="get" className="flex flex-wrap items-end gap-2 rounded-xl border bg-card p-3">
      {parametresSimples.filter(([cle]) => cle !== 'recherche' && cle !== 'page').map(([cle, valeur]) => <input key={cle} type="hidden" name={cle} value={valeur} />)}
      <div className="min-w-0 basis-full sm:basis-48 sm:flex-1">
        <label htmlFor="recherche-registre" className="text-xs font-semibold text-secondary-700">Recherche</label>
        <input key={recherche ?? ''} id="recherche-registre" type="search" name="recherche" defaultValue={recherche} placeholder={placeholder} className="mt-1 min-h-10 w-full rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      </div>
      <button type="submit" className="min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Rechercher</button>
      {recherche && <Link href={`${base}?${sansRecherche}`} className="min-h-10 rounded-lg border px-3 py-2 text-sm hover:bg-muted">Effacer la recherche</Link>}
    </form>
    <nav aria-label="Vues du registre" className="overflow-x-auto rounded-xl border bg-card p-1">
      <ul className="flex min-w-max gap-1">{vues.map(({ cle, libelle }) => <li key={cle}><Link href={lienVue(cle)} aria-current={vue === cle ? 'page' : undefined} className={cn('block min-h-10 rounded-lg px-3 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', vue === cle ? 'bg-primary-50 text-primary-800' : 'text-secondary-600 hover:bg-muted')}>{libelle}</Link></li>)}</ul>
    </nav>
  </section>
}
