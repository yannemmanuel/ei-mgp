'use client'

import { useRef, useState } from 'react'
import { Label } from '@/components/ui/label'

const EXEMPLES: Record<string, string> = {
  reference: 'EI-2026-000123', parcours: 'Événement indésirable',
  statut: 'En cours de traitement', jours_restants: '3',
}

function illustrer(texte: string) {
  return texte.replace(/\{([a-zA-Z0-9_]+)\}/g, (jeton, cle: string) => EXEMPLES[cle] ?? jeton)
}

export function EditeurMessageNotification({ objetInitial, corpsInitial }: {
  objetInitial: string; corpsInitial: string
}) {
  const [objet, setObjet] = useState(objetInitial)
  const [corps, setCorps] = useState(corpsInitial)
  const zone = useRef<HTMLTextAreaElement>(null)
  const champActif = useRef<'objet' | 'corps'>('corps')
  const objetRef = useRef<HTMLInputElement>(null)
  const inconnus = [...new Set([...`${objet}\n${corps}`.matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map((match) => match[1]).filter((cle) => !(cle in EXEMPLES)))]
  function inserer(cle: string) {
    const cible = champActif.current === 'objet' ? objetRef.current : zone.current
    if (!cible) return
    const texte = champActif.current === 'objet' ? objet : corps
    const debut = cible.selectionStart ?? texte.length
    const fin = cible.selectionEnd ?? debut
    const jeton = `{${cle}}`
    const suivant = texte.slice(0, debut) + jeton + texte.slice(fin)
    if (suivant.length > (champActif.current === 'objet' ? 255 : 5000)) return
    if (champActif.current === 'objet') setObjet(suivant); else setCorps(suivant)
    requestAnimationFrame(() => { cible.focus(); cible.setSelectionRange(debut + jeton.length, debut + jeton.length) })
  }
  const css = 'mt-1 min-h-10 w-full rounded-lg border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
  return <div className="space-y-4 sm:col-span-2">
    <div className="rounded-xl border bg-muted/20 p-3">
      <p className="text-xs font-semibold">Insérer une variable dans le champ sélectionné</p>
      <div className="mt-2 flex flex-wrap gap-2">{Object.keys(EXEMPLES).map((cle) => <button key={cle} type="button" onClick={() => inserer(cle)} className="rounded-full border bg-card px-3 py-1.5 text-xs font-medium text-primary-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{`{${cle}}`}</button>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">Référence et type : informations du dossier. Statut : notification de changement de statut. Jours restants : relance d’échéance. N’utilisez une variable que pour un événement qui la fournit.</p>
    </div>
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <div className="space-y-3">
        <div><Label htmlFor="objet-notification">Objet *</Label><input ref={objetRef} id="objet-notification" name="objet" required maxLength={255} value={objet} onChange={(e) => setObjet(e.target.value)} onFocus={() => { champActif.current = 'objet' }} className={css} /></div>
        <div><Label htmlFor="corps-notification">Message *</Label><textarea ref={zone} id="corps-notification" name="corps" required maxLength={5000} value={corps} onChange={(e) => setCorps(e.target.value)} onFocus={() => { champActif.current = 'corps' }} rows={10} className={css} /></div>
        {inconnus.length > 0 && <p role="status" className="text-xs text-amber-800">Variables non reconnues par cet aperçu : {inconnus.map((cle) => `{${cle}}`).join(', ')}. Vérifiez qu’elles sont fournies par l’événement.</p>}
      </div>
      <section aria-label="Aperçu du contenu de la notification" className="min-w-0 overflow-hidden rounded-xl border bg-card">
        <div className="border-b bg-primary-50 px-4 py-3"><p className="text-xs font-bold text-primary-800">EI / MGP · Aperçu du contenu</p><p className="mt-1 text-xs text-muted-foreground">Données fictives. Aucun message n’est envoyé. La mise en page du courriel reçu peut différer.</p></div>
        <div className="space-y-4 p-4 [overflow-wrap:anywhere]"><p className="font-semibold">{illustrer(objet) || 'Objet du message'}</p><p className="whitespace-pre-wrap text-sm leading-6 text-secondary-700">{illustrer(corps) || 'Le contenu saisi apparaîtra ici.'}</p></div>
      </section>
    </div>
  </div>
}
