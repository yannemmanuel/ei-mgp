'use client'

import { useActionState, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertTriangle, LoaderCircle, ShieldAlert, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BoutonIconeAction } from '@/components/ui/bouton-icone-action'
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
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-900" title="Une procédure contentieuse empêche la purge définitive.">
        <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
        Contentieux actif — purge interdite
      </span>
    )
  }

  return (
    <div className="flex max-w-full flex-col items-end gap-2">
      {!confirmer ? (
        <BoutonIconeAction
          icone={Trash2}
          libelle={`Supprimer définitivement la déclaration ${reference}`}
          danger
          onClick={() => {
            setSaisie('')
            setConfirmer(true)
          }}
        />
      ) : (
        <form
          action={envoyer}
          aria-labelledby={`titre-purge-${dossierId}`}
          className="w-full min-w-64 max-w-sm rounded-xl border border-destructive/20 bg-destructive/[0.035] p-3 text-left shadow-sm sm:p-4"
        >
          <input type="hidden" name="id" value={dossierId} />
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <AlertTriangle className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p id={`titre-purge-${dossierId}`} className="text-sm font-semibold text-secondary-900">
                Suppression irréversible
              </p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                Le dossier et ses données liées seront effacés. Saisissez sa référence pour confirmer.
              </p>
            </div>
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              aria-label="Annuler la suppression"
              title="Annuler"
              disabled={enCours}
              onClick={() => {
                setConfirmer(false)
                setSaisie('')
              }}
            >
              <X aria-hidden />
            </Button>
          </div>
          <label htmlFor={`confirmer-purge-${dossierId}`} className="mt-3 block text-xs font-medium text-secondary-700">
            Référence à confirmer : <span className="font-mono font-semibold text-secondary-900">{reference}</span>
          </label>
          <Input
            id={`confirmer-purge-${dossierId}`}
            name="reference"
            autoComplete="off"
            value={saisie}
            onChange={(event) => setSaisie(event.target.value)}
            disabled={enCours}
            aria-label={`Référence de confirmation pour ${reference}`}
            className="mt-1.5 font-mono"
          />
          <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full sm:w-auto"
              disabled={enCours}
              onClick={() => {
                setConfirmer(false)
                setSaisie('')
              }}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              size="sm"
              variant="destructive"
              className="w-full sm:w-auto"
              disabled={enCours || saisie.trim() !== reference}
            >
              {enCours ? <LoaderCircle className="animate-spin" aria-hidden /> : <Trash2 aria-hidden />}
              {enCours ? 'Suppression…' : 'Confirmer la suppression'}
            </Button>
          </div>
          {etat.erreur && <p role="alert" className="mt-2 text-xs leading-5 text-destructive">{etat.erreur}</p>}
        </form>
      )}
      {etat.succes && <span role="status" className="max-w-sm text-right text-xs font-medium text-green-700">{etat.succes}</span>}
    </div>
  )
}
