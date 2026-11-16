/** Inclut les suppressions de champs et ignore les valeurs inchangées. */
export function champsModifies(anciennes: unknown, nouvelles: unknown): string[] {
  const objet = (valeur: unknown): Record<string, unknown> =>
    typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur)
      ? valeur as Record<string, unknown> : {}
  const avant = objet(anciennes)
  const apres = objet(nouvelles)
  return [...new Set([...Object.keys(avant), ...Object.keys(apres)])]
    .filter((cle) => JSON.stringify(avant[cle]) !== JSON.stringify(apres[cle]))
}
