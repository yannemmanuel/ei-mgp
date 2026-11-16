import type { Metadata } from 'next'
import Link from 'next/link'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { exigerPermission, utilisateurCourant } from '@/server/auth'
import { LIBELLES_ROLE, peutVoirAdresseIpAudit, type Role } from '@/server/authz'
import { actionsConnues, consulterJournal, type LigneAudit } from '@/server/services/audit/consultation'
import { libelleAction, libelleChamp, libelleObjet } from '@/server/services/audit/libelles'
import { EnTetePage } from '@/components/layout/en-tete-page'
import { FiltresAudit } from './filtres'
import { DetailEvenement } from './detail-evenement'
import { champsModifies } from '@/server/services/audit/changements'

export const metadata: Metadata = { title: 'Journal d’audit' }
export const dynamic = 'force-dynamic'

/**
 * Consultation du journal d'audit (docs/exigences-audit.md §4)
 *
 * **Lecture seule, sans exception.** Aucune action d'écriture n'est exposée ici, et aucune ne
 * doit l'être : le journal est en ajout seul, y compris pour un administrateur (§3).
 */
export default async function PageAudit({ searchParams }: PageProps<'/audit'>) {
  await exigerPermission('audit.view')

  // Rechargé après le contrôle de permission : la restriction §5 porte sur les RÔLES, pas sur la
  // permission `audit.view` — `service_mgp` la détient sans pour autant voir les adresses IP.
  const utilisateur = await utilisateurCourant()
  const voitAdresseIp = utilisateur !== null && peutVoirAdresseIpAudit(utilisateur)

  const parametres = await searchParams
  const seule = (valeur: string | string[] | undefined) =>
    (Array.isArray(valeur) ? valeur[0] : valeur) ?? ''

  const action = seule(parametres.action)
  const dateDebut = seule(parametres.dateDebut)
  const dateFin = seule(parametres.dateFin)
  const acteur = seule(parametres.acteur)
  const reference = seule(parametres.reference)
  const page = Number(seule(parametres.page) || '1')

  const [journal, actions] = await Promise.all([
    consulterJournal(
      {
        action,
        acteur,
        reference,
        dateDebut: dateDebut === '' ? null : new Date(dateDebut),
        dateFin: dateFin === '' ? null : new Date(dateFin),
      },
      page,
      voitAdresseIp
    ),
    actionsConnues(),
  ])

  const lien = (numero: number) => {
    const suivants = new URLSearchParams()
    if (action !== '') suivants.set('action', action)
    if (dateDebut !== '') suivants.set('dateDebut', dateDebut)
    if (dateFin !== '') suivants.set('dateFin', dateFin)
    if (acteur !== '') suivants.set('acteur', acteur)
    if (reference !== '') suivants.set('reference', reference)
    suivants.set('page', String(numero))

    return `/audit?${suivants.toString()}`
  }

  return (
    <div className="space-y-6">
      <EnTetePage
        titre="Journal d’audit"
        lede="Retrouvez un événement et consultez le détail des modifications. Journal en lecture seule."
        compteur={`${journal.total} ${journal.total > 1 ? 'entrées' : 'entrée'}`}
      />

      <FiltresAudit
        actions={actions.map((a) => ({ valeur: a, libelle: libelleAction(a) }))}
        valeurs={{ action, dateDebut, dateFin, acteur, reference }}
      />

      {!voitAdresseIp && (
        <Alert>
          <AlertDescription>
            L’adresse et le navigateur d’origine ne sont visibles que par le DPO et l’auditeur :
            ils pourraient permettre de reconnaître un déclarant anonyme.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-xs">
          <span className="text-muted-foreground">{journal.total === 0 ? 'Aucun résultat' : `${(journal.page - 1) * 25 + 1}–${Math.min(journal.page * 25, journal.total)} sur ${journal.total} événements`}</span>
          <nav aria-label="Pagination du journal" className="flex flex-wrap items-center gap-3">
            {journal.page > 1 && <Link className="rounded-lg border px-3 py-2 hover:bg-muted" href={lien(journal.page - 1)}>Précédent</Link>}
            <span>Page {journal.page} / {journal.pages}</span>
            {journal.page < journal.pages && <Link className="rounded-lg border px-3 py-2 hover:bg-muted" href={lien(journal.page + 1)}>Suivant</Link>}
          </nav>
        </div>
        <CardContent className="p-0">
          {journal.lignes.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Aucune entrée.</p>
          ) : (
            <>
            <ul className="divide-y divide-border md:hidden" aria-label="Entrées du journal d’audit">
              {journal.lignes.map((ligne) => (
                <li key={ligne.id} className="min-w-0 space-y-3 p-4 [overflow-wrap:anywhere]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 max-w-full">
                      <p className="text-xs font-medium text-secondary-800">
                        {horodatage(ligne.horodatage)}
                      </p>
                      <p className="mt-0.5 text-caption text-muted-foreground">
                        {ligne.acteur ?? 'Système'}
                      </p>
                    </div>
                    <Badge variant="secondary" className="max-w-full whitespace-normal font-normal">
                      {libelleAction(ligne.action)}
                    </Badge>
                  </div>

                  <dl className="space-y-2 text-xs">
                    <div>
                      <dt className="text-muted-foreground">Élément concerné</dt>
                      <dd className="mt-0.5 text-secondary-800">{descriptionObjet(ligne)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Changement</dt>
                      <dd className="mt-1">
                        <DetailLigne ligne={ligne} voitAdresseIp={voitAdresseIp} />
                      </dd>
                    </div>
                    {voitAdresseIp && (
                      <div>
                        <dt className="text-muted-foreground">Origine</dt>
                        <dd className="mt-0.5 font-mono text-caption text-secondary-800">
                          {ligne.adresseIp ?? '—'}
                        </dd>
                      </div>
                    )}
                  </dl>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Horodatage</th>
                    <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Action</th>
                    <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Acteur</th>
                    <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Élément concerné</th>
                    <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Changement</th>
                    {voitAdresseIp && (
                      <th scope="col" className="px-4 py-2 font-medium text-muted-foreground">Origine</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {journal.lignes.map((ligne) => (
                    <tr key={ligne.id} className="border-b border-border/50 align-top">
                      <td className="whitespace-nowrap px-4 py-2 text-secondary-800">
                        {horodatage(ligne.horodatage)}
                      </td>
                      <td className="px-4 py-2">
                        <Badge variant="secondary" className="font-normal">
                          {libelleAction(ligne.action)}
                        </Badge>
                      </td>
                      <td className="px-4 py-2 text-secondary-800">{ligne.acteur ?? 'Système'}</td>
                      <td className="px-4 py-2 text-caption text-secondary-800">
                        {descriptionObjet(ligne)}
                      </td>
                      <td className="px-4 py-2">
                        <DetailLigne ligne={ligne} voitAdresseIp={voitAdresseIp} />
                      </td>
                      {voitAdresseIp && (
                        <td className="px-4 py-2 text-caption text-muted-foreground">
                          {ligne.adresseIp ?? '—'}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </CardContent>
      </Card>

      {journal.pages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={journal.page <= 1}
            render={journal.page > 1 ? <Link href={lien(journal.page - 1)} /> : <button />}
          >
            Précédent
          </Button>

          <span className="text-caption text-muted-foreground">
            Page {journal.page} sur {journal.pages}
          </span>

          <Button
            variant="outline"
            size="sm"
            disabled={journal.page >= journal.pages}
            render={journal.page < journal.pages ? <Link href={lien(journal.page + 1)} /> : <button />}
          >
            Suivant
          </Button>
        </div>
      )}
    </div>
  )
}

const horodatage = (iso: string) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(iso))

function descriptionObjet(ligne: LigneAudit): string {
  if (!ligne.auditableType) {
    return ligne.action === 'auth.tentative_echouee'
      ? 'Tentative de connexion non rattachée à un compte'
      : 'Événement système sans élément métier associé'
  }

  const type = libelleObjet(ligne.auditableType)
  if (ligne.objetNom) return `${type} — ${ligne.objetNom}`
  if (ligne.auditableId) return `${type} — identifiant ${ligne.auditableId}`
  return type
}

function Changement({ anciennes, nouvelles }: { anciennes: unknown; nouvelles: unknown }) {
  const avant = objet(anciennes)
  const apres = objet(nouvelles)

  const cles = champsModifies(anciennes, nouvelles)
  if (cles.length === 0) return <p className="text-sm text-muted-foreground">Aucune modification de champ enregistrée pour cet événement.</p>

  return (
    <dl className="space-y-0.5 text-caption">
      {cles.map((cle) => (
        <div key={cle} className="space-y-2 rounded-xl border p-3">
          <dt className="font-semibold text-secondary-900">{libelleChamp(cle)}</dt>
          <dd className="grid gap-3 whitespace-pre-wrap break-words text-secondary-800 sm:grid-cols-2 [overflow-wrap:anywhere]">
            <div><span className="mb-1 block font-medium text-muted-foreground">Avant</span>{affichable(avant?.[cle])}</div>
            <div><span className="mb-1 block font-medium text-primary-700">Après</span>{affichable(apres?.[cle])}</div>
          </dd>
        </div>
      ))}
    </dl>
  )
}

function DetailLigne({ ligne, voitAdresseIp }: { ligne: LigneAudit; voitAdresseIp: boolean }) {
  const nombre = champsModifies(ligne.anciennes, ligne.nouvelles).length
  return <DetailEvenement titre={libelleAction(ligne.action)} resume={nombre > 0 ? `${nombre} champ${nombre > 1 ? 's' : ''} modifié${nombre > 1 ? 's' : ''}` : 'Voir le détail'} enfants={
    <>
      <dl className="grid gap-3 rounded-xl bg-muted/40 p-4 text-sm">
        <div><dt className="text-xs text-muted-foreground">Événement</dt><dd>#{ligne.id} · {horodatage(ligne.horodatage)}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Acteur</dt><dd>{ligne.acteur ?? 'Système ou compte indisponible'}</dd></div>
        <div><dt className="text-xs text-muted-foreground">Élément concerné</dt><dd className="break-words">{descriptionObjet(ligne)}</dd></div>
        {voitAdresseIp && <div><dt className="text-xs text-muted-foreground">Origine</dt><dd className="break-all">{ligne.adresseIp ?? 'Non renseignée'}<span className="block text-xs">{ligne.agent}</span></dd></div>}
      </dl>
      <Changement anciennes={ligne.anciennes} nouvelles={ligne.nouvelles} />
    </>
  } />
}

function objet(valeur: unknown): Record<string, unknown> | null {
  return typeof valeur === 'object' && valeur !== null && !Array.isArray(valeur)
    ? (valeur as Record<string, unknown>)
    : null
}

/**
 * Une valeur d'audit peut être n'importe quel JSON : elle est rendue lisible, jamais brute.
 *
 * Une liste s'affiche séparée par des virgules plutôt qu'en JSON : `roles` valait
 * `["correspondant_mgp"]`, guillemets échappés compris, là où « correspondant_mgp » dit la même
 * chose. Ce qui n'est ni liste ni valeur simple retombe sur le JSON — mieux vaut illisible que
 * disparu.
 */
function affichable(valeur: unknown): string {
  if (valeur === null || valeur === undefined) return 'vide'
  if (typeof valeur === 'boolean') return valeur ? 'oui' : 'non'

  if (Array.isArray(valeur)) {
    if (valeur.length === 0) return 'aucun'
    if (valeur.every((v) => typeof v !== 'object')) {
      return valeur.map((v) => LIBELLES_ROLE[v as Role] ?? String(v)).join(', ')
    }
  }

  if (typeof valeur === 'object') return JSON.stringify(valeur)

  const texte = String(valeur)
  return texte
}
