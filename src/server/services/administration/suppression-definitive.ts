import { prisma } from '@/lib/prisma'
import { MODELES } from '@/server/modeles'
import { journaliser } from '../audit/journal'
import { ErreurWorkflow } from '../dossier/workflow'
import { magasinNomme } from '../stockage/magasin'

/**
 * Purge irréversible, réservée aux déclarations retirées manuellement et déjà anonymisées.
 *
 * Les dossiers actifs, les archives automatiques et les dossiers sous contentieux sont refusés.
 * Le journal d'audit reste en ajout seul : cette opération ajoute une trace minimale et ne
 * modifie ni ne supprime les événements précédents. Les agrégats mensuels anonymisés restent
 * eux aussi conservés ; les indicateurs courants qui lisent `dossiers` se recalculent sans cette
 * ligne après revalidation.
 */
export async function supprimerDefinitivementDeclaration(
  acteur: { id: bigint },
  dossierId: string,
  referenceConfirmee: string
): Promise<void> {
  const dossier = await prisma.dossiers.findUnique({
    where: { id: dossierId },
    select: {
      id: true,
      reference: true,
      archive_le: true,
      anonymise_le: true,
      contentieux: true,
    },
  })

  if (!dossier) throw new ErreurWorkflow('Cette déclaration est introuvable ou déjà supprimée.')
  if (dossier.reference !== referenceConfirmee.trim()) {
    throw new ErreurWorkflow('La référence saisie ne correspond pas. Aucune donnée n’a été supprimée.')
  }
  if (!dossier.archive_le || !dossier.anonymise_le) {
    throw new ErreurWorkflow('Seule une déclaration retirée et anonymisée peut être supprimée définitivement.')
  }
  if (dossier.contentieux) {
    throw new ErreurWorkflow('Cette déclaration est sous contentieux et ne peut pas être supprimée.')
  }

  const retrait = await prisma.audit_logs.findFirst({
    where: {
      action: 'dossier.retire',
      auditable_type: MODELES.dossier,
      auditable_id: dossier.id,
    },
    select: { id: true },
  })
  if (!retrait) {
    throw new ErreurWorkflow('Cette déclaration n’a pas été retirée depuis le backoffice.')
  }

  // Le retrait devrait déjà avoir effacé ces fichiers. Répéter l'effacement, idempotent, couvre
  // les anciennes données et garantit qu'une pièce orpheline ne reste pas dans le stockage.
  const pieces = await prisma.pieces_jointes.findMany({
    where: { attachable_type: MODELES.dossier, attachable_id: dossier.id },
    select: { disque: true, chemin: true },
  })
  for (const piece of pieces) {
    await magasinNomme(piece.disque).supprimer(piece.chemin)
  }

  await prisma.$transaction(async (tx) => {
    const courant = await tx.dossiers.findUnique({
      where: { id: dossier.id },
      select: { reference: true, archive_le: true, anonymise_le: true, contentieux: true },
    })
    if (
      !courant ||
      courant.reference !== dossier.reference ||
      !courant.archive_le ||
      !courant.anonymise_le ||
      courant.contentieux
    ) {
      throw new ErreurWorkflow('L’état de la déclaration a changé. Rechargez la page avant de réessayer.')
    }

    // Actions pointent vers des investigations : enlever d'abord les feuilles, puis les parents.
    await tx.actions_correctives.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.investigations.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.historique_statuts.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.dossier_affectations.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.declaration_identites.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.messages.deleteMany({ where: { dossier_id: dossier.id } })
    await tx.pieces_jointes.deleteMany({
      where: { attachable_type: MODELES.dossier, attachable_id: dossier.id },
    })
    // Les notifications sont des enregistrements polymorphes sans clé étrangère. Retirer celles
    // qui pointent vers ce dossier évite de laisser des liens morts dans les boîtes personnelles.
    await tx.notifications.deleteMany({
      where: { data: { contains: `"dossier_id":"${dossier.id}"` } },
    })
    await tx.dossiers.delete({ where: { id: dossier.id } })
  })

  await journaliser({
    action: 'dossier.supprime_definitivement',
    acteurId: acteur.id,
    auditableType: MODELES.dossier,
    auditableId: dossier.id,
    anciennes: { reference: dossier.reference },
    nouvelles: { suppression_definitive: true },
  })
}
