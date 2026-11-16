// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
vi.mock('@/lib/retour-operation', () => ({ useRetourEnToast: vi.fn() }))
vi.mock('./messagerie-actions', () => ({
  chargerConversationDeclarant: vi.fn(),
  envoyerMessageDeclarant: vi.fn(),
}))
import { chargerConversationDeclarant, envoyerMessageDeclarant } from './messagerie-actions'
import { PanneauMessagerie } from './panneau-messagerie'

afterEach(() => { cleanup(); vi.resetAllMocks() })

describe('Chargement de la messagerie publique', () => {
  it.each(['refus', 'réseau'])('conserve le brouillon et l’historique après un échec d’envoi (%s)', async (cas) => {
    vi.mocked(chargerConversationDeclarant).mockResolvedValue({ messages: [{
      id: 'm1', cote: 'declarant', auteur: 'Vous', corps: 'Message déjà envoyé', envoyeLe: '2026-11-16T09:00:00Z',
    }] })
    if (cas === 'refus') vi.mocked(envoyerMessageDeclarant).mockResolvedValue({ erreur: 'Session expirée.' })
    else vi.mocked(envoyerMessageDeclarant).mockRejectedValue(new Error('Network error'))
    const utilisateur = userEvent.setup()
    render(<PanneauMessagerie />)
    await screen.findByText('Message déjà envoyé')
    const champ = screen.getByRole('textbox') as HTMLTextAreaElement
    await utilisateur.type(champ, 'Texte à conserver')
    await utilisateur.click(screen.getByRole('button', { name: 'Envoyer' }))
    await waitFor(() => expect(envoyerMessageDeclarant).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDefined())
    expect(champ.value).toBe('Texte à conserver')
    expect(screen.getByText('Message déjà envoyé')).toBeDefined()
    expect(screen.queryByText('Aucun message pour ce dossier.')).toBeNull()
  })

  it('vide le brouillon uniquement après un envoi réussi', async () => {
    vi.mocked(chargerConversationDeclarant).mockResolvedValue({ messages: [] })
    vi.mocked(envoyerMessageDeclarant).mockResolvedValue({ messages: [{
      id: 'm2', cote: 'declarant', auteur: 'Vous', corps: 'Nouveau message', envoyeLe: '2026-11-16T10:00:00Z',
    }] })
    const utilisateur = userEvent.setup()
    render(<PanneauMessagerie />)
    await screen.findByText('Aucun message pour ce dossier.')
    const champ = screen.getByRole('textbox') as HTMLTextAreaElement
    await utilisateur.type(champ, 'Nouveau message')
    await utilisateur.click(screen.getByRole('button', { name: 'Envoyer' }))
    await screen.findByText('Nouveau message')
    expect(champ.value).toBe('')
  })

  it('explique un échec réseau et permet de recharger sans perdre le brouillon', async () => {
    vi.mocked(chargerConversationDeclarant)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({ messages: [] })
    render(<PanneauMessagerie />)
    expect((await screen.findByRole('alert')).textContent).toContain('Impossible de charger')
    expect(screen.queryByText('Chargement…')).toBeNull()
    expect(screen.queryByText('Aucun message pour ce dossier.')).toBeNull()
    const utilisateur = userEvent.setup()
    await utilisateur.type(screen.getByRole('textbox', { name: 'Votre message' }), 'Mon brouillon')
    await utilisateur.click(screen.getByRole('button', { name: 'Réessayer le chargement' }))
    await screen.findByText('Aucun message pour ce dossier.')
    expect(screen.queryByRole('alert')).toBeNull()
    expect((screen.getByRole('textbox') as HTMLTextAreaElement).value).toBe('Mon brouillon')
    expect(chargerConversationDeclarant).toHaveBeenCalledTimes(2)
  })

  it('offre aussi une nouvelle tentative après une erreur renvoyée par le serveur', async () => {
    vi.mocked(chargerConversationDeclarant).mockResolvedValue({ erreur: 'Session de suivi expirée.' })
    render(<PanneauMessagerie />)
    expect((await screen.findByRole('alert')).textContent).toContain('Session de suivi expirée.')
    expect(screen.getByRole('button', { name: 'Réessayer le chargement' })).toBeDefined()
    expect(screen.queryByText('Aucun message pour ce dossier.')).toBeNull()
  })
})
