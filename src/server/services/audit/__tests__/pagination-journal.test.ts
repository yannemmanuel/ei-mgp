import { beforeEach, describe, expect, it, vi } from 'vitest'

const { compter, lire } = vi.hoisted(() => ({
  compter: vi.fn(async () => 26),
  lire: vi.fn(async () => []),
}))
vi.mock('@/lib/prisma', () => ({ prisma: {
  audit_logs: { count: compter, findMany: lire, findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
  notifications: { findMany: async () => [] },
} }))
import { consulterJournal } from '../consultation'

beforeEach(() => { vi.clearAllMocks(); compter.mockResolvedValue(26) })

describe('Pagination du journal après filtrage', () => {
  it('revient à la dernière page disponible en conservant le filtre et la confidentialité', async () => {
    const resultat = await consulterJournal({ action: 'connexion' }, 99, false)
    expect(resultat.page).toBe(2)
    expect(resultat.pages).toBe(2)
    expect(lire).toHaveBeenLastCalledWith(expect.objectContaining({
      skip: 25,
      where: { action: { contains: 'connexion', mode: 'insensitive' } },
      select: expect.objectContaining({ ip_address: false, user_agent: false }),
    }))
  })
  it('revient à la première page quand il ne reste aucun résultat', async () => {
    compter.mockResolvedValue(0)
    const resultat = await consulterJournal({}, 8)
    expect(resultat).toMatchObject({ page: 1, pages: 1, total: 0, lignes: [] })
    expect(lire).toHaveBeenLastCalledWith(expect.objectContaining({ skip: 0 }))
  })
  it('ne relance pas les requêtes pour une page valide', async () => {
    await consulterJournal({}, 2)
    expect(compter).toHaveBeenCalledTimes(1)
    expect(lire).toHaveBeenCalledTimes(1)
  })
})
