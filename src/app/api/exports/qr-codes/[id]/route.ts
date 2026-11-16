import QRCode from 'qrcode'
import { prisma } from '@/lib/prisma'
import { utilisateurCourant } from '@/server/auth'
import { aPermission } from '@/server/authz'
import { originePublique } from '@/server/origine-publique'
import { creerPdfQrCode } from '@/server/services/administration/document-qr-code'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_requete: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  const utilisateur = await utilisateurCourant()
  if (!utilisateur) return new Response('Authentification requise.', { status: 401 })
  if (!aPermission(utilisateur, 'qrcodes.manage')) return new Response('Téléchargement non autorisé.', { status: 403 })

  const { id } = await params
  if (!/^[a-z0-9]{1,64}$/i.test(id)) return new Response('QR code introuvable.', { status: 404 })

  try {
    const code = await prisma.qr_codes.findUnique({ where: { id }, select: { token: true } })
    if (!code) return new Response('QR code introuvable.', { status: 404 })
    // Relire le jeton autorisé en base : aucune URL ni image transmise par le navigateur.
    const png = await QRCode.toDataURL(`${originePublique()}/q/${code.token}`, {
      width: 1200, margin: 4, errorCorrectionLevel: 'H',
      color: { dark: '#12213B', light: '#FFFFFF' },
    })
    const contenu = await creerPdfQrCode(png)
    return new Response(new Uint8Array(contenu), { headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="qr-declaration-${id}.pdf"`,
      'Content-Length': String(contenu.length),
      'Cache-Control': 'private, no-store',
    } })
  } catch (erreur) {
    console.error('Échec de génération du PDF QR code', erreur)
    return new Response('Le PDF n’a pas pu être généré.', { status: 500 })
  }
}
