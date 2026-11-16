'use client'

import { useId, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { telechargerQrCode, type FormatQrCode } from './export-qr-code'

export function TelechargementQrCode({ svg, nom, id }: { svg: string; nom: string; id: string }) {
  const champId = useId()
  const [format, setFormat] = useState<FormatQrCode>('png')
  const [enCours, setEnCours] = useState(false)
  const [erreur, setErreur] = useState('')
  const verrou = useRef(false)

  async function telecharger() {
    if (verrou.current) return
    verrou.current = true
    setEnCours(true)
    setErreur('')
    try { await telechargerQrCode(svg, nom, id, format) }
    catch (cause) { setErreur(cause instanceof Error ? cause.message : 'Le téléchargement a échoué. Réessayez ou choisissez un autre format.') }
    finally { verrou.current = false; setEnCours(false) }
  }

  return <div className="min-w-0 max-w-full space-y-2">
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor={champId} className="sr-only">Format du téléchargement pour {nom}</label>
      <select id={champId} value={format} onChange={(e) => { setFormat(e.target.value as FormatQrCode); setErreur('') }} disabled={enCours} className="min-h-10 rounded-lg border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <option value="png">PNG · image</option>
        <option value="jpeg">JPEG · image</option>
        <option value="pdf">PDF · impression A4</option>
        <option value="svg">SVG · vectoriel</option>
      </select>
      <Button type="button" size="sm" variant="outline" disabled={enCours} onClick={telecharger}>
        <Download className="h-4 w-4" aria-hidden />
        {enCours ? 'Préparation…' : `Télécharger ${format.toUpperCase()}`}
      </Button>
    </div>
    {erreur && <p role="alert" className="max-w-sm text-sm text-destructive [overflow-wrap:anywhere]">{erreur}</p>}
  </div>
}
