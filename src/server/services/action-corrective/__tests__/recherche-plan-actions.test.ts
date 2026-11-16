import { describe, expect, it, vi } from 'vitest'
const lire = vi.hoisted(() => vi.fn(async () => []))
vi.mock('@/lib/prisma', () => ({ prisma: {
  actions_correctives: { findMany: lire, count: async () => 0 },
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { listerActions, perimetreActions } from '../liste'
import { utilisateurAvecRoles } from '@/server/authz/__tests__/aide'

describe('Recherche dans le Plan d’actions', () => {
  it('cherche référence ou intitulé tout en conservant le périmètre et les filtres', async () => {
    const utilisateur = utilisateurAvecRoles('charge_securite')
    await listerActions(utilisateur, { recherche: ' vanne ', siteId: '42', statut: 'en_cours' })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: { AND: [
      perimetreActions(utilisateur),
      {
        OR: [
          { intitule: { contains: 'vanne', mode: 'insensitive' } },
          { dossiers: { reference: { contains: 'vanne', mode: 'insensitive' } } },
        ],
        dossiers: { site_id: 42n },
        statut: 'en_cours',
      },
    ] } }))
  })
})
