// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
vi.mock('@/lib/retour-operation', () => ({ useRetourEnToast: vi.fn() }))
vi.mock('../messagerie-actions', () => ({ actionEnvoyerMessageAgent: vi.fn() }))
import { actionEnvoyerMessageAgent } from '../messagerie-actions'
import { PanneauMessagerie } from '../panneau-messagerie'

afterEach(() => { cleanup(); vi.resetAllMocks() })

describe('Brouillon de la messagerie interne', () => {
  it.each(['refus', 'réseau', 'succès'])('préserve le texte en échec et le vide en succès : %s', async (cas) => {
    if (cas === 'réseau') vi.mocked(actionEnvoyerMessageAgent).mockRejectedValue(new Error('Network error'))
    else vi.mocked(actionEnvoyerMessageAgent).mockResolvedValue(cas === 'refus' ? { erreur: 'Envoi refusé.' } : { succes: 'Message envoyé.' })
    const utilisateur = userEvent.setup()
    render(<PanneauMessagerie dossierId="d1" messages={[]} peutEnvoyer />)
    const champ = screen.getByRole('textbox') as HTMLTextAreaElement
    await utilisateur.type(champ, 'Mon message important')
    await utilisateur.click(screen.getByRole('button', { name: 'Envoyer' }))
    await waitFor(() => expect(actionEnvoyerMessageAgent).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Envoyer' })).toBeDefined())
    expect(champ.value).toBe(cas === 'succès' ? '' : 'Mon message important')
  })
})
