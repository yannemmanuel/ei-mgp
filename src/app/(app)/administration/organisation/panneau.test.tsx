// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('../actions', () => ({ actionEnregistrerDirection: async () => ({}), actionEnregistrerSite: async () => ({}), actionRattacherDirection: async () => ({}) }))
vi.mock('../suppressions-actions', () => ({ actionSupprimerDirection: async () => ({}), actionSupprimerSite: async () => ({}) }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { PanneauOrganisation } from './panneau'
afterEach(cleanup)

describe('Navigation par CSST et directions autonomes', () => {
  it('conserve le CSST sélectionné pour créer une direction', async () => {
    const utilisateur = userEvent.setup()
    render(<PanneauOrganisation sites={[{ id: '42', code: 'A', libelle: 'CSST Alpha', actif: true, comptes: 0 }]} directions={[]} />)
    await utilisateur.selectOptions(screen.getByRole('combobox', { name: 'Périmètre à afficher' }), '42')
    await utilisateur.click(screen.getByRole('button', { name: 'Ajouter une direction' }))
    expect((screen.getByLabelText('CSST') as HTMLSelectElement).value).toBe('42')
  })
  it('permet de consulter une direction autonome sans annoncer une interdiction de traitement', async () => {
    const utilisateur = userEvent.setup()
    render(<PanneauOrganisation sites={[]} directions={[{ id: '1', code: 'D', libelle: 'Direction autonome test', actif: true, siteId: null, comptes: 1 }]} />)
    await utilisateur.selectOptions(screen.getByRole('combobox', { name: 'Périmètre à afficher' }), 'autonomes')
    expect(screen.getAllByText('Direction autonome test').length).toBeGreaterThan(0)
    expect(screen.queryByText(/ne seront vues que des rôles transverses/)).toBeNull()
  })
})
