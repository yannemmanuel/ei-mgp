// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { imageQrCode, nomFichierQrCode, telechargerQrCode } from '../export-qr-code'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers() })

function chargerImage() {
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    set src(_valeur: string) { queueMicrotask(() => this.onload?.()) }
  })
}

describe('Conversion du QR code pour téléchargement', () => {
  it.each(['png', 'jpeg'] as const)('produit une image %s haute définition sur fond blanc', async (format) => {
    chargerImage()
    const contexte = { fillStyle: '', fillRect: vi.fn(), drawImage: vi.fn(), imageSmoothingEnabled: true }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(contexte as unknown as CanvasRenderingContext2D)
    const encoder = vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue(`data:image/${format};base64,test`)
    await expect(imageQrCode('source-svg', format)).resolves.toContain(`data:image/${format}`)
    expect(contexte.fillStyle).toBe('#FFFFFF')
    expect(contexte.fillRect).toHaveBeenCalledWith(0, 0, 1200, 1200)
    expect(contexte.drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1200, 1200)
    expect(encoder).toHaveBeenCalledWith(`image/${format}`, 0.98)
  })
  it('explique l’indisponibilité du canvas', async () => {
    chargerImage()
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    await expect(imageQrCode('source', 'png')).rejects.toThrow('Votre navigateur')
  })
  it('assainit et distingue les noms des fichiers', () => {
    expect(nomFichierQrCode('Grief salarié / EI', 'code-42', 'pdf')).toBe('qr-declaration-grief-salarie-ei-code-42.pdf')
    expect(nomFichierQrCode('EI', '43', 'jpeg')).not.toBe(nomFichierQrCode('EI', '42', 'jpeg'))
  })
  it('télécharge le PDF du serveur sans canvas ni moteur PDF dans le navigateur', async () => {
    vi.useFakeTimers()
    const recevoir = vi.fn(async () => new Response('%PDF-test', { headers: { 'Content-Type': 'application/pdf' } }))
    vi.stubGlobal('fetch', recevoir)
    const creer = vi.fn(() => 'blob:test-pdf')
    const liberer = vi.fn()
    vi.stubGlobal('URL', { createObjectURL: creer, revokeObjectURL: liberer })
    const canvas = vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    await telechargerQrCode('source-inutilisee-en-pdf', 'EI', 'code42', 'pdf')
    expect(recevoir).toHaveBeenCalledWith('/api/exports/qr-codes/code42', { cache: 'no-store', credentials: 'same-origin' })
    expect(canvas).not.toHaveBeenCalled()
    expect(creer).toHaveBeenCalledTimes(1)
    expect(clic).toHaveBeenCalledTimes(1)
    vi.runAllTimers()
    expect(liberer).toHaveBeenCalledWith('blob:test-pdf')
  })
  it('ne télécharge pas une page HTML à la place du PDF', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>Connexion</html>', { headers: { 'Content-Type': 'text/html' } })))
    await expect(telechargerQrCode('source', 'EI', '42', 'pdf')).rejects.toThrow('n’a pas renvoyé de PDF')
  })
  it('signale une session expirée', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('Session expirée', { status: 401 })))
    await expect(telechargerQrCode('source', 'EI', '42', 'pdf')).rejects.toThrow('Reconnectez-vous')
  })
})
