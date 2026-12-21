// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { EtatCompte } from '../actions'

/**
 * Le panneau des comptes, exercé dans un vrai DOM.
 *
 * Motif : Base UI signalait « a component is changing the default value state of an uncontrolled
 * FieldControl after being initialized ». Un avertissement de console, mais qui décrit un
 * formulaire dont les champs cessent de suivre ce qu'ils sont censés éditer — ce qui se vérifie
 * par ce qui est ENVOYÉ, pas par ce qui est écrit dans la console.
 *
 * Seuls sont remplacés les modules qui franchissent une frontière : les Server Actions et le
 * routeur. Rien de la logique du panneau ne l'est.
 */
const soumissions: FormData[] = []
const changer = vi.fn(async (_id: string, _actif: boolean) => ({ succes: 'Accès modifié' }))

vi.mock('../actions', () => ({
  actionChangerActivite: changer,
  actionEnregistrerCompte: async (_etat: EtatCompte, donnees: FormData): Promise<EtatCompte> => {
    soumissions.push(donnees)
    return {}
  },
  actionRegenererMotDePasse: async (): Promise<EtatCompte> => ({}),
}))

/*
  ⚠️ Mocké comme `../actions`, et pour la même raison : ce module franchit la frontière serveur.

  Il tire `@/server/auth`, donc NextAuth, qui exige `next/server` — introuvable dans
  l'environnement DOM. Sans ce mock le fichier ne se charge même pas, et l'échec ne ressemble
  à rien de ce que le panneau fait : il parle d'un module de Next.
*/
vi.mock('../../suppressions-actions', () => ({
  actionSupprimerCompte: async () => ({}),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    notifications: { findMany: async () => [], deleteMany: async () => ({ count: 0 }) },
    audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
  },
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))

const { PanneauComptes } = await import('../panneau')

const compte = (id: string, name: string, email: string) => ({
  id,
  name,
  email,
  matricule: '',
  poste: '',
  actif: true,
  directionId: '',
  siteId: '',
  responsableId: '',
  roles: [],
  site: null,
  direction: null,
  siteManquant: false,
  rattachementIncoherent: false,
  parcoursAttribues: [],
  parcours: [],
  tousLesParcours: false,
  parcoursPossibles: [],
})

const ALICE = compte('01', 'Alice Kouamé', 'alice@example.ci')
const BAKARY = compte('02', 'Bakary Traoré', 'bakary@example.ci')

function afficher(actif = true) {
  changer.mockClear()
  soumissions.length = 0

  render(
    <PanneauComptes
      comptes={[{ ...ALICE, actif }, { ...BAKARY, estMoi: true }]}
      roles={[{ nom: 'agent', libelle: 'Agent', actif: true, parcours: ['grief_employe'] }]}
      parcours={[{ code: 'grief_employe', libelle: 'Grief / plainte (Employé)' }]}
      directions={[{ id: '1', libelle: 'Direction Exploitation' }]}
      sites={[{ id: '1', libelle: 'San Pédro' }]}
      recherche=""
    />
  )

  return userEvent.setup()
}

afterEach(cleanup)

describe('Accès depuis la colonne Actions', () => {
  it.each([true, false])('confirme le nouvel état sans envoyer le formulaire (actif : %s)', async (actif) => {
    const utilisateur = afficher(actif)
    const controles = screen.getAllByRole('switch', { name: /Alice/ })
    expect(controles).toHaveLength(2)
    const bouton = controles[actif ? 0 : 1]
    expect(bouton.getAttribute('aria-checked')).toBe(String(actif))
    await utilisateur.click(bouton)
    await utilisateur.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(changer).not.toHaveBeenCalled()
    await utilisateur.click(bouton)
    await utilisateur.click(screen.getByRole('button', { name: actif ? 'Désactiver' : 'Réactiver' }))
    expect(changer).toHaveBeenCalledWith(ALICE.id, !actif)
    expect(soumissions).toHaveLength(0)
  })

  it('bloque le changement de son propre accès', () => {
    afficher()
    const boutons = screen.getAllByRole('switch', { name: /Bakary/ })
    expect(boutons.every((bouton) => (bouton as HTMLButtonElement).disabled)).toBe(true)
  })
})

const modifier = (indice: number) => screen.getAllByRole('button', { name: /^Modifier / })[indice]
const champNom = () => screen.getByLabelText(/^Nom/i) as HTMLInputElement
const champEmail = () => screen.getByLabelText(/Adresse e-mail/i) as HTMLInputElement

describe('Passer d’un compte à l’autre dans le formulaire modal', () => {
  it('affiche le compte réellement sélectionné', async () => {
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))
    await waitFor(() => expect(champNom().value).toBe('Alice Kouamé'))

    // Le dialogue rend l’annuaire inactif : on ferme d’abord, puis on ouvre l’autre compte.
    await utilisateur.click(screen.getByRole('button', { name: /Annuler/i }))
    await utilisateur.click(modifier(1))

    await waitFor(() => expect(champNom().value, 'le formulaire montre un autre compte').toBe('Bakary Traoré'))
    expect(champEmail().value).toBe('bakary@example.ci')
  })

  it('n’écrit JAMAIS les valeurs d’un compte sur l’identifiant d’un autre', async () => {
    // Le vrai risque derrière l'avertissement. L'identifiant est un champ caché contrôlé : il
    // suit la sélection. Les champs visibles, eux, sont initialisés au montage. S'ils ne se
    // réinitialisent pas, on enregistre le nom et l'adresse d'Alice SUR le compte de Bakary.
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))
    await waitFor(() => expect(champNom().value).toBe('Alice Kouamé'))

    await utilisateur.click(screen.getByRole('button', { name: /Annuler/i }))
    await utilisateur.click(modifier(1))
    await utilisateur.click(screen.getByRole('button', { name: /Enregistrer/i }))

    await waitFor(() => expect(soumissions).toHaveLength(1))

    const envoi = soumissions[0]
    expect(envoi.get('id')).toBe(BAKARY.id)
    expect(envoi.get('name'), 'le nom d’Alice a été enregistré sur le compte de Bakary').toBe(
      BAKARY.name
    )
    expect(envoi.get('email')).toBe(BAKARY.email)
  })
})

describe('⚠️ Ce que ce compte verra — en lecture seule', () => {
  /*
    ⚠️ CE BLOC TESTAIT DES CASES QUI N'EXISTENT PLUS.

    L'habilitation par type de déclaration se coche sur le RÔLE depuis le 2026-09-20, dans
    l'écran des habilitations : tous les porteurs d'un rôle voient les mêmes types. Les cases par
    personne ont été retirées de cet écran — les laisser aurait fait croire à un réglage qui n'a
    plus aucun effet.

    Ce qui reste, et que ces cas tiennent : l'écran montre la CONSÉQUENCE des rôles cochés, au
    moment où on les coche, et renvoie à l'endroit où le geste vit désormais.
  */
  it('n’annonce rien tant qu’aucun rôle n’est coché', async () => {
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))

    await waitFor(() => expect(screen.queryByText(/Cochez un rôle/i)).not.toBeNull())
  })

  it('annonce les types du rôle dès qu’on le coche', async () => {
    /*
      Le geste que l'écran doit rendre lisible en une seule passe : on coche un rôle, on lit
      aussitôt ce que la personne verra. Sans cela, il faudrait enregistrer puis rouvrir un second
      écran pour savoir ce qu'on vient de faire.
    */
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))
    await utilisateur.click(screen.getByLabelText(/Agent/i))

    expect(await screen.findByText(/Grief \/ plainte \(Employé\)/i)).toBeDefined()
  })

  it('⚠️ n’envoie plus aucun parcours au serveur', async () => {
    /*
      Le cas qui protège contre une régression silencieuse : si le formulaire envoyait encore des
      cases, le service les lirait comme l'état complet du compte — et une liste vide aurait
      effacé les attributions à chaque simple changement de nom.
    */
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))
    await utilisateur.click(screen.getByLabelText(/Agent/i))
    await utilisateur.click(screen.getByRole('button', { name: /Enregistrer/i }))

    await waitFor(() => expect(soumissions).toHaveLength(1))

    expect(
      soumissions[0].getAll('parcours'),
      'le formulaire envoie encore des types de déclaration'
    ).toEqual([])
  })

  it('renvoie vers les habilitations, où le geste vit désormais', async () => {
    const utilisateur = afficher()

    await utilisateur.click(modifier(0))

    const lien = await screen.findByRole('link', { name: /habilitations/i })
    expect(lien.getAttribute('href')).toBe('/administration/habilitations')
  })
})
