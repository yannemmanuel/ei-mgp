import { beforeEach, describe, expect, it, vi } from 'vitest'
const lire = vi.hoisted(() => vi.fn(async () => []))
vi.mock('@/lib/prisma', () => ({ prisma: {
  investigations: { findMany: lire, count: async () => 0 },
  actions_correctives: { findMany: lire, count: async () => 0 },
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { listerInvestigations, perimetreInvestigations } from '../liste'
import { listerActions, perimetreActions } from '../../action-corrective/liste'
import { utilisateurAvecRoles } from '@/server/authz/__tests__/aide'

beforeEach(() => { lire.mockClear() })

describe('Vues rapides des registres de traitement', () => {
  const utilisateur = utilisateurAvecRoles('charge_securite')
  it('combine la référence, les enquêtes personnelles et les dossiers en cours sans élargir le périmètre', async () => {
    await listerInvestigations(utilisateur, { recherche: ' EI-123 ', vue: 'en_cours', miennes: true })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: { AND: [
      perimetreInvestigations(utilisateur),
      { enqueteur_id: utilisateur.id, dossiers: { reference: { contains: 'EI-123', mode: 'insensitive' }, statuts_dossier: { code: { in: ['en_investigation', 'en_attente_information'] } } } },
    ] } }))
  })
  it('préserve les investigations des autres étapes dans l’historique', async () => {
    await listerInvestigations(utilisateur, { vue: 'historique' })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: { AND: [perimetreInvestigations(utilisateur), { dossiers: { statuts_dossier: { code: { notIn: ['en_investigation', 'en_attente_information'] } } } }] } }))
  })
  it('détecte le retard à partir de l’échéance sans attendre le statut en_retard', async () => {
    await listerActions(utilisateur, { vue: 'en_retard' })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: { AND: [perimetreActions(utilisateur), { date_cloture: null, AND: [{ statut: { not: 'realisee' } }, { echeance: { lt: expect.any(Date) } }] }] } }))
  })
  it('réserve la vérification aux actions réalisées, non évaluées et non clôturées', async () => {
    await listerActions(utilisateur, { vue: 'a_verifier' })
    expect(lire).toHaveBeenCalledWith(expect.objectContaining({ where: { AND: [perimetreActions(utilisateur), { date_cloture: null, verification_efficacite: null, AND: [{ statut: 'realisee' }] }] } }))
  })
})
