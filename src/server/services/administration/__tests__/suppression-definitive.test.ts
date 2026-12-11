import { beforeEach, describe, expect, it, vi } from 'vitest'

const doubles = vi.hoisted(() => ({
  dossier: vi.fn(),
  auditRetrait: vi.fn(),
  pieces: vi.fn(),
  transaction: vi.fn(),
  journaliser: vi.fn(),
  magasinNomme: vi.fn(),
  supprimerFichier: vi.fn(),
  txDossier: vi.fn(),
  supprimerActions: vi.fn(),
  supprimerInvestigations: vi.fn(),
  supprimerHistorique: vi.fn(),
  supprimerAffectations: vi.fn(),
  supprimerIdentite: vi.fn(),
  supprimerMessages: vi.fn(),
  supprimerPieces: vi.fn(),
  supprimerNotifications: vi.fn(),
  supprimerDossier: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    dossiers: { findUnique: doubles.dossier },
    audit_logs: {
      findFirst: doubles.auditRetrait,
      deleteMany: async () => ({ count: 0 }),
    },
    pieces_jointes: { findMany: doubles.pieces },
    notifications: { findMany: async () => [] },
    $transaction: doubles.transaction,
  },
}))
vi.mock('../../audit/journal', () => ({ journaliser: doubles.journaliser }))
vi.mock('../../stockage/magasin', () => ({
  magasinNomme: doubles.magasinNomme,
}))

import { supprimerDefinitivementDeclaration } from '../suppression-definitive'

const dossierRetire = {
  id: '01JTESTDOSSIER0000000000000',
  reference: 'TEST-2026-000001',
  archive_le: new Date('2026-12-01T10:00:00Z'),
  anonymise_le: new Date('2026-12-01T10:00:01Z'),
  contentieux: false,
}

beforeEach(() => {
  vi.resetAllMocks()
  doubles.dossier.mockResolvedValue(dossierRetire)
  doubles.auditRetrait.mockResolvedValue({ id: 10n })
  doubles.pieces.mockResolvedValue([])
  doubles.journaliser.mockResolvedValue(undefined)
  doubles.magasinNomme.mockReturnValue({ supprimer: doubles.supprimerFichier })
  doubles.txDossier.mockResolvedValue({
    reference: dossierRetire.reference,
    archive_le: dossierRetire.archive_le,
    anonymise_le: dossierRetire.anonymise_le,
    contentieux: false,
  })
  for (const fn of [
    doubles.supprimerActions,
    doubles.supprimerInvestigations,
    doubles.supprimerHistorique,
    doubles.supprimerAffectations,
    doubles.supprimerIdentite,
    doubles.supprimerMessages,
    doubles.supprimerPieces,
    doubles.supprimerNotifications,
    doubles.supprimerDossier,
    doubles.supprimerFichier,
  ]) fn.mockResolvedValue({ count: 1 })
  doubles.transaction.mockImplementation(async (operation) =>
    operation({
      dossiers: { findUnique: doubles.txDossier, delete: doubles.supprimerDossier },
      actions_correctives: { deleteMany: doubles.supprimerActions },
      investigations: { deleteMany: doubles.supprimerInvestigations },
      historique_statuts: { deleteMany: doubles.supprimerHistorique },
      dossier_affectations: { deleteMany: doubles.supprimerAffectations },
      declaration_identites: { deleteMany: doubles.supprimerIdentite },
      messages: { deleteMany: doubles.supprimerMessages },
      pieces_jointes: { deleteMany: doubles.supprimerPieces },
      notifications: { deleteMany: doubles.supprimerNotifications },
    } as never),
  )
})

describe('Purge définitive d’une déclaration retirée', () => {
  it('exige la référence exacte avant toute suppression', async () => {
    await expect(
      supprimerDefinitivementDeclaration({ id: 2n }, dossierRetire.id, 'AUTRE-REF'),
    ).rejects.toThrow('La référence saisie ne correspond pas')
    expect(doubles.transaction).not.toHaveBeenCalled()
    expect(doubles.journaliser).not.toHaveBeenCalled()
  })

  it.each([
    ['active', { ...dossierRetire, archive_le: null }],
    ['non anonymisée', { ...dossierRetire, anonymise_le: null }],
    ['sous contentieux', { ...dossierRetire, contentieux: true }],
  ])('refuse une déclaration %s', async (_cas, dossier) => {
    doubles.dossier.mockResolvedValueOnce(dossier)

    await expect(
      supprimerDefinitivementDeclaration({ id: 2n }, dossierRetire.id, dossierRetire.reference),
    ).rejects.toThrow()
    expect(doubles.transaction).not.toHaveBeenCalled()
  })

  it('refuse une archive automatique, sans trace de retrait manuel', async () => {
    doubles.auditRetrait.mockResolvedValueOnce(null)

    await expect(
      supprimerDefinitivementDeclaration({ id: 2n }, dossierRetire.id, dossierRetire.reference),
    ).rejects.toThrow('n’a pas été retirée depuis le backoffice')
    expect(doubles.transaction).not.toHaveBeenCalled()
  })

  it('efface fichiers, dépendances et notifications puis ajoute une trace minimale', async () => {
    doubles.pieces.mockResolvedValueOnce([{ disque: 'local', chemin: 'pieces/test.jpg' }])

    await supprimerDefinitivementDeclaration({ id: 2n }, dossierRetire.id, dossierRetire.reference)

    expect(doubles.supprimerFichier).toHaveBeenCalledWith('pieces/test.jpg')
    expect(doubles.supprimerActions).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerInvestigations).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerHistorique).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerAffectations).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerIdentite).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerMessages).toHaveBeenCalledWith({ where: { dossier_id: dossierRetire.id } })
    expect(doubles.supprimerNotifications).toHaveBeenCalledOnce()
    expect(doubles.supprimerDossier).toHaveBeenCalledWith({ where: { id: dossierRetire.id } })
    expect(doubles.journaliser).toHaveBeenCalledWith(expect.objectContaining({
      action: 'dossier.supprime_definitivement',
      acteurId: 2n,
      auditableId: dossierRetire.id,
      anciennes: { reference: dossierRetire.reference },
    }))
  })
})
