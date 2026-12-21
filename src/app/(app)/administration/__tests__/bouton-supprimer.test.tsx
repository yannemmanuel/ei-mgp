// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BoutonSupprimer } from '../bouton-supprimer'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))

afterEach(cleanup)

describe('Annulation de la suppression', () => {
  it('nomme la cible et attend la confirmation avant de soumettre son identifiant', async () => {
    const utilisateur = userEvent.setup()
    const action = vi.fn(async (_etat: unknown, _donnees: FormData) => ({}))
    render(<BoutonSupprimer id="42" nom="CSST Alpha" action={action} />)
    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer « CSST Alpha »' }))
    expect(screen.getByRole('dialog', { name: 'Supprimer « CSST Alpha » ?' })).toBeDefined()
    expect(action).not.toHaveBeenCalled()
    await utilisateur.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))
    expect(action).toHaveBeenCalledTimes(1)
    expect(action.mock.calls[0][1].get('id')).toBe('42')
  })

  it.each(['Compte', 'CSST', 'Direction', 'QR code'])('efface le refus pour %s sans le réafficher à la réouverture', async (type) => {
    const utilisateur = userEvent.setup()
    const erreur = `${type} cité par une ligne du journal. Désactivez-le plutôt.`
    const action = vi.fn(async () => ({ erreur }))
    render(<BoutonSupprimer id="42" nom="Koffi Yann" action={action} />)

    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer « Koffi Yann »' }))
    await utilisateur.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))
    expect((await screen.findByRole('alert')).textContent).toBe(erreur)
    await utilisateur.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(action).toHaveBeenCalledTimes(1)

    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer « Koffi Yann »' }))
    expect(screen.queryByRole('alert')).toBeNull()
    await utilisateur.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))
    expect((await screen.findByRole('alert')).textContent).toBe(erreur)
    expect(action).toHaveBeenCalledTimes(2)
  })

  it('ne déclenche aucune action quand on annule avant de confirmer', async () => {
    const utilisateur = userEvent.setup()
    const action = vi.fn(async () => ({}))
    render(<BoutonSupprimer id="42" nom="Élément conservé" action={action} />)
    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer « Élément conservé »' }))
    await utilisateur.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(action).not.toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: 'Confirmer la suppression' })).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
