// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { EditeurMessageNotification } from './editeur-message'

afterEach(cleanup)

describe('Éditeur de contenu des notifications', () => {
  it('illustre les variables sans modifier les valeurs envoyées au serveur', () => {
    const { container } = render(<form><EditeurMessageNotification objetInitial="Dossier {reference}" corpsInitial="Statut : {statut}" /></form>)
    const apercu = within(screen.getByRole('region', { name: 'Aperçu du contenu de la notification' }))
    expect(apercu.getByText('Dossier EI-2026-000123')).toBeDefined()
    expect(apercu.getByText('Statut : En cours de traitement')).toBeDefined()
    const donnees = new FormData(container.querySelector('form')!)
    expect(donnees.get('objet')).toBe('Dossier {reference}')
    expect(donnees.get('corps')).toBe('Statut : {statut}')
  })
  it('insère une variable à la position du curseur dans l’objet', async () => {
    const utilisateur = userEvent.setup()
    render(<EditeurMessageNotification objetInitial="Bonjour " corpsInitial="Message" />)
    const objet = screen.getByLabelText('Objet *') as HTMLInputElement
    await utilisateur.click(objet)
    objet.setSelectionRange(8, 8)
    await utilisateur.click(screen.getByRole('button', { name: '{reference}' }))
    expect(objet.value).toBe('Bonjour {reference}')
    expect((screen.getByLabelText('Message *') as HTMLTextAreaElement).value).toBe('Message')
  })
  it('affiche le HTML comme texte et signale les variables inconnues', () => {
    const { container } = render(<EditeurMessageNotification objetInitial="Exemple" corpsInitial={'<img src=x onerror=alert(1)> {inconnue}'} />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('status').textContent).toContain('{inconnue}')
  })
})
