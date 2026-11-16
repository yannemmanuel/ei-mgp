import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Prisma } from '@prisma/client'

const requete = vi.hoisted(() => vi.fn())
vi.mock('@/lib/prisma', () => ({ prisma: {
  $queryRaw: requete,
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { tendancesMensuelles } from '../indicateurs'

beforeEach(() => { requete.mockReset() })

describe('Tendances mensuelles depuis les dossiers', () => {
  it('inclut le mois demandé, comble les mois vides et pondère la résolution par les volumes', async () => {
    requete.mockResolvedValue([{ periode: new Date('2026-11-01T00:00:00Z'), total: 4n, cloturees: 1n, resolues: 2n, delai: 3.125 }])
    const lignes = await tendancesMensuelles({ periodeFin: new Date('2026-11-13T00:00:00Z') })
    expect(lignes).toHaveLength(12)
    expect(lignes[0]).toMatchObject({ periode: '2025-12-01', total: 0, tauxResolution: null })
    expect(lignes[11]).toEqual({ periode: '2026-11-01', total: 4, cloturees: 1, tauxResolution: 50, delaiMoyen: 3.13 })
  })

  it('applique le plafond du CSST et le parcours sans autoriser un autre CSST demandé', async () => {
    requete.mockResolvedValue([])
    await tendancesMensuelles({ siteDuLecteur: 8n, siteId: 99n, parcoursDuLecteur: ['ei_employe'] })
    const [texte, ...parametres] = requete.mock.calls[0]
    const sql = Prisma.sql(texte, ...parametres)
    expect(sql.values).toContain(8n)
    expect(sql.values).not.toContain(99n)
    expect(sql.values).toContain('ei_employe')
    expect(sql.text).toContain('AND site_id =')
  })

  it('renvoie un état vide sans statistiques archivées ni dossiers', async () => {
    requete.mockResolvedValue([])
    expect(await tendancesMensuelles({ parcoursDuLecteur: [] })).toEqual([])
    const [texte, ...parametres] = requete.mock.calls[0]
    expect(Prisma.sql(texte, ...parametres).text).toContain('AND FALSE')
  })
})
