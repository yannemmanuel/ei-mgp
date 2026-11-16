import { describe, expect, it, vi } from 'vitest'
const lire = vi.hoisted(() => vi.fn(async () => []))
vi.mock('@/lib/prisma', () => ({ prisma: {
  dossiers: { findMany: lire, count: async () => 0 },
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { listerDossiers, perimetreDossiers } from '../liste'
import { utilisateurAvecRoles } from '@/server/authz/__tests__/aide'

describe('Recherche de dossiers par référence', () => {
  it('ajoute la recherche au périmètre autorisé sans le remplacer', async () => {
    const utilisateur = utilisateurAvecRoles('charge_securite')
    await listerDossiers(utilisateur, { reference: ' EI-2026-123 ' })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: {
      AND: [perimetreDossiers(utilisateur), { reference: { contains: 'EI-2026-123', mode: 'insensitive' } }],
    } }))
  })
})
