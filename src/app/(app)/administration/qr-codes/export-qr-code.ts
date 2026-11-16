export type FormatQrCode = 'png' | 'jpeg' | 'pdf' | 'svg'

export function nomFichierQrCode(nom: string, id: string, format: FormatQrCode) {
  const nettoyer = (valeur: string) => valeur.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `qr-declaration-${nettoyer(nom).slice(0, 60) || 'support'}-${nettoyer(id).slice(0, 40) || 'qr'}.${format}`
}

/** Même QR et même destination que le SVG affiché, sans recalculer le jeton. */
export async function imageQrCode(svg: string, format: 'png' | 'jpeg'): Promise<string> {
  const image = new window.Image()
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve()
    image.onerror = () => reject(new Error('Le QR code n’a pas pu être chargé. Réessayez le téléchargement.'))
    image.src = svg
  })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1200
  const contexte = canvas.getContext('2d')
  if (!contexte) throw new Error('Votre navigateur ne permet pas cet export image. Essayez le format SVG ou un autre navigateur.')
  // Un fond blanc évite un QR illisible sur fond sombre, notamment en JPEG.
  contexte.fillStyle = '#FFFFFF'
  contexte.fillRect(0, 0, 1200, 1200)
  contexte.imageSmoothingEnabled = false
  contexte.drawImage(image, 0, 0, 1200, 1200)
  const resultat = canvas.toDataURL(`image/${format}`, 0.98)
  if (!resultat.startsWith(`data:image/${format}`)) throw new Error('Ce format d’image n’est pas pris en charge par votre navigateur.')
  return resultat
}

export async function telechargerQrCode(svg: string, nom: string, id: string, format: FormatQrCode) {
  let url: string
  let temporaire = false
  if (format === 'svg') url = svg
  else if (format === 'pdf') {
    const reponse = await fetch(`/api/exports/qr-codes/${encodeURIComponent(id)}`, { cache: 'no-store', credentials: 'same-origin' })
    if (reponse.status === 403) throw new Error('Vous n’êtes pas autorisé à télécharger ce QR code.')
    if (reponse.status === 404) throw new Error('Ce QR code n’existe plus. Actualisez la page.')
    if (reponse.status === 401 || reponse.redirected) throw new Error('Votre session a expiré. Reconnectez-vous puis réessayez.')
    if (!reponse.ok) throw new Error('Le PDF n’a pas pu être généré. Réessayez le téléchargement.')
    if (!reponse.headers.get('content-type')?.startsWith('application/pdf')) throw new Error('Le serveur n’a pas renvoyé de PDF. Actualisez la page puis réessayez.')
    url = URL.createObjectURL(await reponse.blob())
    temporaire = true
  } else url = await imageQrCode(svg, format)

  const lien = document.createElement('a')
  lien.href = url
  lien.download = nomFichierQrCode(nom, id, format)
  document.body.appendChild(lien)
  try { lien.click() } finally {
    lien.remove()
    // Laisser au navigateur le temps de prendre en charge le fichier (Safari/mobile compris).
    if (temporaire) setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
}
