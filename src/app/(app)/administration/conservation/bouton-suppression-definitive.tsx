'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { EtatSuppression } from '../suppressions-actions'
import { actionSupprimerDefinitivementDeclaration } from '../suppressions-actions'

const ETAT: EtatSuppression = {}

export function BoutonSuppressionDefinitive({
  dossierId,
  reference,
  bloque,
}: {
  dossierId: string
  reference: string
  bloque: boolean
}) {
  const [etat, envoyer, enCours] = useActionState(
    actionSupprimerDefinitivementDeclaration,
    ETAT,
  )
  const [confirmer, setConfirmer] = useState(false)
  const [saisie, setSaisie] = useState('')
  const router = useRouter()

  useEffect(() => {
    if (etat.succes) router.refresh()
  }, [etat, router])

  if (bloque) {
    return (
      <span className="text-xs font-medium text-destructive">
        Contentieux actif — purge interdite
      </span>
    )
  }

  return (
    <div className="flex max-w-full flex-col items-end gap-2">
      {!confirmer ? (
        <Button
          type="button"
          size="sm"
          variant="destructive"
          onClick={() => {
            setSaisie('')
            setConfirmer(true)
          }}
        >
          Supprimer définitivement
        </Button>
      ) : (
        <form action={envoyer} className="flex w-full min-w-56 max-w-sm flex-col items-end gap-2">
          <input type="hidden" name="id" value={dossierId} />
          <label htmlFor={`confirmer-purge-${dossierId}`} className="text-right text-xs text-secondary-700">
            Saisissez <span className="font-semibold">{reference}</span> pour confirmer
          </label>
          <Input
            id={`confirmer-purge-${dossierId}`}
            name="reference"
            autoComplete="off"
            value={saisie}
            onChange={(event) => setSaisie(event.target.value)}
            disabled={enCours}
            aria-label={`Référence de confirmation pour ${reference}`}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="submit"
              size="sm"
              variant="destructive"
              disabled={enCours || saisie.trim() !== reference}
            >
              {enCours ? 'Suppression…' : 'Confirmer la suppression'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={enCours}
              onClick={() => {
                setConfirmer(false)
                setSaisie('')
              }}
            >
              Annuler
            </Button>
          </div>
        </form>
      )}
      {etat.erreur && <span role="alert" className="max-w-sm text-right text-xs text-destructive">{etat.erreur}</span>}
      {etat.succes && <span role="status" className="max-w-sm text-right text-xs text-green-700">{etat.succes}</span>}
    </div>
  )
}
