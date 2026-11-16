import { describe, expect, it, vi } from 'vitest'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { champsModifies } from '../changements'

describe('Comparatif des événements du journal', () => {
  it('conserve les anciennes valeurs lors d’une suppression', () => {
    expect(champsModifies({ nom: 'Ancien compte', actif: true }, null)).toEqual(['nom', 'actif'])
  })
  it('omet les champs inchangés et retient ajouts et retraits', () => {
    expect(champsModifies({ nom: 'A', roles: ['lecture'], retire: true }, { nom: 'A', roles: ['traitement'], ajoute: true }))
      .toEqual(['roles', 'retire', 'ajoute'])
  })
})
