type ConfigurationRole = {
  actif: boolean
  permissions: readonly string[]
  comportements: Record<string, boolean>
  parcours: readonly { code: string }[]
  etapes: readonly { parcours: string; statut: string }[]
}

/** Diagnostic informatif du rôle seul ; ne change aucune autorisation. */
export function diagnostiquerRole(role: ConfigurationRole): string[] {
  if (!role.actif) return []
  const droits = new Set(role.permissions)
  const lit = ['dossiers.view', 'dossiers.view.all', 'dossiers.view.own'].some((droit) => droits.has(droit))
  const parcours = new Set(role.parcours.map((p) => p.code))
  const alertes: string[] = []
  if (lit && parcours.size === 0 && !role.comportements.voit_seulement_ses_declarations) {
    alertes.push('La lecture est cochée, mais aucun type de déclaration n’est ouvert : ce rôle ne donne accès à aucun dossier.')
  }
  if (droits.has('dossiers.status.update') && !role.etapes.some((etape) => parcours.has(etape.parcours))) {
    alertes.push('Le droit de faire avancer les dossiers est coché, mais aucune étape ne correspond à un type de déclaration ouvert.')
  }
  if (role.etapes.some((etape) => !parcours.has(etape.parcours))) {
    alertes.push('Certaines étapes concernent des types de déclaration non ouverts : ces étapes sont sans effet.')
  }
  if (role.comportements.traite_dossiers && !lit) {
    alertes.push('Ce rôle est chargé du traitement, mais ne possède aucun droit de lecture des dossiers.')
  }
  if (droits.has('dossiers.view.all') && role.comportements.cloisonne_par_rattachement) {
    alertes.push('L’accès transverse à tous les dossiers l’emporte sur le cloisonnement par CSST/direction, dans les types autorisés.')
  }
  return alertes
}
