import { beforeEach, describe, expect, it, vi } from 'vitest'

const { utilisateur, permission, lire } = vi.hoisted(() => ({
  utilisateur: vi.fn<() => Promise<{ id: bigint } | null>>(),
  permission: vi.fn(() => true),
  lire: vi.fn<() => Promise<{ token: string } | null>>(),
}))
vi.mock('@/server/auth', () => ({ utilisateurCourant: utilisateur }))
vi.mock('@/server/authz', () => ({ aPermission: permission }))
vi.mock('@/server/origine-publique', () => ({ originePublique: () => 'https://exemple.test' }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  qr_codes: { findUnique: lire },
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { GET } from './route'

const requete = () => GET(new Request('https://exemple.test/api/exports/qr-codes/code42'), { params: Promise.resolve({ id: 'code42' }) })
beforeEach(() => {
  vi.clearAllMocks()
  utilisateur.mockResolvedValue({ id: 1n })
  permission.mockReturnValue(true)
  lire.mockResolvedValue({ token: 'tokenLocal' })
})

describe('Téléchargement PDF QR code côté serveur', () => {
  it('renvoie un vrai PDF téléchargeable, privé et sans cache', async () => {
    const reponse = await requete()
    expect(reponse.status).toBe(200)
    expect(reponse.headers.get('content-type')).toBe('application/pdf')
    expect(reponse.headers.get('content-disposition')).toContain('attachment; filename="qr-declaration-code42.pdf"')
    expect(reponse.headers.get('cache-control')).toBe('private, no-store')
    expect(Buffer.from(await reponse.arrayBuffer()).subarray(0, 5).toString()).toBe('%PDF-')
    expect(lire).toHaveBeenCalledWith({ where: { id: 'code42' }, select: { token: true } })
  })
  it('refuse un visiteur non connecté avant de lire la base', async () => {
    utilisateur.mockResolvedValue(null)
    expect((await requete()).status).toBe(401)
    expect(lire).not.toHaveBeenCalled()
  })
  it('refuse un compte sans permission QR codes', async () => {
    permission.mockReturnValue(false)
    expect((await requete()).status).toBe(403)
    expect(lire).not.toHaveBeenCalled()
  })
  it('explique un QR code supprimé', async () => {
    lire.mockResolvedValue(null)
    expect((await requete()).status).toBe(404)
  })
})
