import { beforeEach, describe, expect, it, vi } from 'vitest'
const doubles = vi.hoisted(() => ({ compter: vi.fn(), lire: vi.fn(), roles: vi.fn() }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  users: { count: doubles.compter, findMany: doubles.lire },
  model_has_roles: { findMany: doubles.roles },
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { paginerUtilisateurs } from '../utilisateurs'
import { diagnostiquerRole } from '../diagnostic-role'

beforeEach(() => {
  vi.resetAllMocks()
  doubles.lire.mockResolvedValue([])
  doubles.roles.mockResolvedValue([{ model_id: 7n }])
})

describe('Pagination serveur des comptes', () => {
  it('combine recherche, état, rôle et rattachement avant de paginer et borner la page', async () => {
    doubles.compter.mockResolvedValueOnce(45).mockResolvedValueOnce(30)
    const resultat = await paginerUtilisateurs({ q: 'MAT001', role: 'charge_securite', etat: 'actif', siteId: '4' }, 99)
    expect(resultat).toMatchObject({ total: 45, actifs: 30, desactives: 15, page: 3, pages: 3 })
    const where = doubles.compter.mock.calls[0][0].where
    expect(where.AND).toContainEqual({ actif: true })
    expect(where.AND).toContainEqual({ id: { in: [7n] } })
    expect(where.AND[0].OR).toContainEqual({ matricule: { contains: 'MAT001', mode: 'insensitive' } })
    expect(where.AND).toContainEqual({ OR: [{ site_id: 4n }, { site_id: null, directions: { site_id: 4n } }] })
    expect(doubles.lire).toHaveBeenCalledWith(expect.objectContaining({ skip: 40, take: 20, where: { AND: [where, {}] } }))
  })
  it('ramène une page invalide à la première page et garde un résultat vide cohérent', async () => {
    doubles.compter.mockResolvedValue(0)
    expect(await paginerUtilisateurs({}, NaN)).toMatchObject({ page: 1, pages: 1, total: 0, comptes: [] })
    expect(doubles.lire).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 20 }))
  })
})

describe('Diagnostic informatif d’un rôle', () => {
  const base = { actif: true, permissions: ['dossiers.view'], comportements: {}, parcours: [], etapes: [] }
  it('signale les droits de lecture sans type ouvert', () => {
    expect(diagnostiquerRole(base)).toEqual([expect.stringContaining('aucun type')])
  })
  it('ne signale pas ce cas pour les déclarations personnelles ni pour un rôle inactif', () => {
    expect(diagnostiquerRole({ ...base, comportements: { voit_seulement_ses_declarations: true } })).toEqual([])
    expect(diagnostiquerRole({ ...base, actif: false })).toEqual([])
  })
  it('signale les étapes qui n’autorisent aucune transition sur les types ouverts', () => {
    const alertes = diagnostiquerRole({ ...base, permissions: ['dossiers.view', 'dossiers.status.update'], parcours: [{ code: 'ei_employe' }], etapes: [{ parcours: 'grief_employe', statut: 'recu' }] })
    expect(alertes).toHaveLength(2)
  })
})
