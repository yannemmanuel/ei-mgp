'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'

/**
 * Filtres du journal d'audit.
 *
 * L'état vit dans l'URL : une recherche d'audit est souvent partagée dans un échange
 * (« regarde ces lignes »), et doit rester reproductible à l'identique.
 */
export function FiltresAudit({
  actions,
  valeurs,
}: {
  actions: { readonly valeur: string; readonly libelle: string }[]
  valeurs: { action?: string; dateDebut?: string; dateFin?: string; acteur?: string; reference?: string }
}) {
  const router = useRouter()
  const params = useSearchParams()

  function appliquer(cle: string, valeur: string) {
    const suivants = new URLSearchParams(params.toString())

    if (valeur === '') suivants.delete(cle)
    else suivants.set(cle, valeur)

    // Tout changement de filtre ramène en première page.
    suivants.delete('page')

    router.push(`/audit?${suivants.toString()}`)
  }

  const champ = 'mt-1 w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm'

  return (
    <Card className="p-4">
      <form key={`${valeurs.acteur ?? ''}/${valeurs.reference ?? ''}`} action="/audit" method="get" className="mb-4 grid items-end gap-3 border-b pb-4 sm:grid-cols-[1fr_1fr_auto]">
        <input type="hidden" name="action" value={valeurs.action ?? ''} />
        <input type="hidden" name="dateDebut" value={valeurs.dateDebut ?? ''} />
        <input type="hidden" name="dateFin" value={valeurs.dateFin ?? ''} />
        <div><Label htmlFor="audit-reference">Référence du dossier</Label><input id="audit-reference" name="reference" defaultValue={valeurs.reference} placeholder="Rechercher une référence…" className={champ} /></div>
        <div><Label htmlFor="audit-acteur">Acteur</Label><input id="audit-acteur" name="acteur" defaultValue={valeurs.acteur} placeholder="Nom de la personne…" className={champ} /></div>
        <Button type="submit" size="sm">Rechercher</Button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="audit-action" className="text-caption text-muted-foreground">Action</Label>
          <select
            id="audit-action"
            className={champ}
            value={valeurs.action ?? ''}
            onChange={(e) => appliquer('action', e.target.value)}
          >
            <option value="">Toutes</option>
            {actions.map((action) => (
              <option key={action.valeur} value={action.valeur}>
                {action.libelle}
              </option>
            ))}
          </select>
        </div>

        <div>
          <Label htmlFor="audit-debut" className="text-caption text-muted-foreground">À partir du</Label>
          <input
            id="audit-debut"
            type="date"
            className={champ}
            value={valeurs.dateDebut ?? ''}
            onChange={(e) => appliquer('dateDebut', e.target.value)}
          />
        </div>

        <div>
          <Label htmlFor="audit-fin" className="text-caption text-muted-foreground">Jusqu’au</Label>
          <input
            id="audit-fin"
            type="date"
            className={champ}
            value={valeurs.dateFin ?? ''}
            onChange={(e) => appliquer('dateFin', e.target.value)}
          />
        </div>

        <div className="flex items-end">
          <Button variant="outline" size="sm" onClick={() => router.push('/audit')}>
            Réinitialiser
          </Button>
        </div>
      </div>
    </Card>
  )
}
