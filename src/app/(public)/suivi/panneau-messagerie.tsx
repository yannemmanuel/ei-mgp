'use client'

import { useActionState, useEffect, useState } from 'react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useRetourEnToast } from '@/lib/retour-operation'
import { Button } from '@/components/ui/button'
import {
  chargerConversationDeclarant,
  envoyerMessageDeclarant,
  type EtatConversation,
  type MessageVue,
} from './messagerie-actions'
import { formaterDateMetier } from '@/lib/date-metier'

/**
 * Messagerie du déclarant (EX-NOT-07).
 *
 * Ce composant ne connaît pas l'identifiant du dossier — volontairement. Il appelle des actions
 * serveur qui relisent elles-mêmes la session de suivi signée : rien de ce qui transite par le
 * navigateur ne désigne un dossier.
 */
const ETAT: EtatConversation = {}

const heureFr = (iso: string) =>
  formaterDateMetier(iso, { dateStyle: 'short', timeStyle: 'short' })

export function PanneauMessagerie() {
  const [brouillon, setBrouillon] = useState('')
  const [etat, envoyer, enCours] = useActionState(async (precedent: EtatConversation, donnees: FormData) => {
    try {
      const resultat = await envoyerMessageDeclarant(precedent, donnees)
      if (!resultat.erreur && resultat.messages) setBrouillon('')
      return resultat
    } catch {
      return { erreur: 'L’envoi n’a pas pu être confirmé. Votre texte est conservé ; vérifiez la conversation avant de réessayer.' }
    }
  }, ETAT)
  const [initial, setInitial] = useState<EtatConversation | null>(null)
  const [tentative, setTentative] = useState(0)

  // Chargement initial : la conversation dépend d'un cookie, donc d'une requête — elle ne peut
  // pas être rendue avec le résultat de la recherche, qui est déjà affiché.
  useEffect(() => {
    let vivant = true

    chargerConversationDeclarant().then((resultat) => {
      if (vivant) setInitial(resultat)
    }).catch(() => {
      if (vivant) setInitial({ erreur: 'Impossible de charger la messagerie. Vérifiez votre connexion puis réessayez.' })
    })

    return () => {
      vivant = false
    }
  }, [tentative])

  // Après un envoi, l'état de l'action fait autorité ; avant, c'est le chargement initial.

  /*
   * Deux échecs de nature différente, deux traitements.
   *
   * L'échec d'un ENVOI est le retour d'une opération : il part en notification, comme partout
   * ailleurs. Celui du CHARGEMENT initial reste dans le panneau — il explique pourquoi la
   * conversation est vide, et une notification qui s'efface laisserait un panneau muet sans
   * jamais dire pourquoi.
   */
  useRetourEnToast(etat)
  const erreurDeChargement = etat.messages ? undefined : initial?.erreur
  // Un refus d'envoi sans nouvelle conversation ne doit pas effacer celle déjà chargée.
  const messages = etat.messages ?? initial?.messages ?? []
  const derniereReponse = messages.filter((message) => message.cote === 'agent').at(-1)

  return (
    <div id="echanges-suivi" className="scroll-mt-6 rounded-2xl border border-border/80 bg-card p-5 shadow-[0_8px_28px_rgba(18,33,59,0.05)] sm:p-6">
      <h2 className="text-h3 text-secondary-900">Messagerie sécurisée</h2>
      {derniereReponse && <div className="mt-3 rounded-xl border border-primary-200 bg-primary-50/50 p-3">
        <p className="text-xs font-semibold text-primary-800">Dernière réponse de l’équipe · {heureFr(derniereReponse.envoyeLe)}</p>
        <p className="mt-1 line-clamp-2 whitespace-pre-wrap break-words text-sm text-secondary-800">{derniereReponse.corps}</p>
        <p className="mt-2 text-xs text-muted-foreground">Consultez le message complet ci-dessous. Si l’équipe vous demande des précisions, répondez dans cette messagerie.</p>
      </div>}
      <p className="mt-1 text-caption text-muted-foreground">
        Échangez avec le service en charge de votre dossier. Votre anonymat est préservé.
      </p>

      <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
        {initial === null && !etat.messages && (
          <p className="text-sm text-muted-foreground">Chargement…</p>
        )}

        {(initial !== null || etat.messages) && !erreurDeChargement && messages.length === 0 && (
          <p className="text-sm text-muted-foreground">Aucun message pour ce dossier.</p>
        )}

        {messages.map((m) => (
          <Bulle key={m.id} message={m} />
        ))}
      </div>

      {erreurDeChargement && (
        <Alert variant="destructive" role="alert" className="mt-4">
          <AlertDescription>
            {erreurDeChargement}
            <button type="button" className="mt-2 block min-h-10 rounded-lg border px-3 py-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => { setInitial(null); setTentative((valeur) => valeur + 1) }}>
              Réessayer le chargement
            </button>
          </AlertDescription>
        </Alert>
      )}

      <form action={envoyer} className="mt-4 space-y-2 border-t border-border pt-4">
        <label htmlFor="corps" className="sr-only">
          Votre message
        </label>
        <textarea
          id="corps"
          name="corps"
          value={brouillon}
          onChange={(e) => setBrouillon(e.target.value)}
          readOnly={enCours}
          rows={3}
          required
          minLength={2}
          maxLength={2000}
          placeholder="Écrire un message…"
          className="block w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
        <Button type="submit" disabled={enCours}>
          {enCours ? 'Envoi…' : 'Envoyer'}
        </Button>
      </form>
    </div>
  )
}

function Bulle({ message }: { message: MessageVue }) {
  const estAgent = message.cote === 'agent'

  return (
    <div className={`flex ${estAgent ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`min-w-0 max-w-[90%] rounded-lg px-3 py-2 text-sm sm:max-w-[80%] ${
          estAgent ? 'bg-muted text-secondary-800' : 'bg-secondary-900 text-white'
        }`}
      >
        <p className="whitespace-pre-line break-words">{message.corps}</p>
        <p className={`mt-1 break-words text-caption ${estAgent ? 'text-muted-foreground' : 'text-white/70'}`}>
          {message.auteur} — {heureFr(message.envoyeLe)}
        </p>
      </div>
    </div>
  )
}
