// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const action = vi.hoisted(() => vi.fn())
vi.mock('@/lib/prisma', () => ({
  prisma: {
    notifications: { findMany: async () => [], deleteMany: async () => ({ count: 0 }) },
    audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
  },
}))
vi.mock('../suppressions-actions', () => ({ actionSupprimerDefinitivementDeclaration: action }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

import { BoutonSuppressionDefinitive } from './bouton-suppression-definitive'

afterEach(cleanup)

describe('Confirmation de la suppression définitive', () => {
  it('exige la référence exacte avant de permettre la purge', async () => {
    const utilisateur = userEvent.setup()
    action.mockResolvedValueOnce({ succes: 'Supprimée.' })
    render(
      <BoutonSuppressionDefinitive
        dossierId="01JTESTDOSSIER0000000000000"
        reference="TEST-2026-000001"
        bloque={false}
      />,
    )

    await utilisateur.click(screen.getByRole('button', { name: 'Supprimer définitivement la déclaration TEST-2026-000001' }))
    const saisie = screen.getByRole('textbox', { name: 'Référence de confirmation pour TEST-2026-000001' })
    const confirmer = screen.getByRole('button', { name: 'Confirmer la suppression' })

    expect((confirmer as HTMLButtonElement).disabled).toBe(true)
    await utilisateur.type(saisie, 'AUTRE-REFERENCE')
    expect((confirmer as HTMLButtonElement).disabled).toBe(true)
    await utilisateur.clear(saisie)
    await utilisateur.type(saisie, 'TEST-2026-000001')
    expect((confirmer as HTMLButtonElement).disabled).toBe(false)
    await utilisateur.click(confirmer)

    expect((await screen.findByRole('status')).textContent).toContain('Supprimée.')
    expect(action).toHaveBeenCalledOnce()
  })

  it('bloque la suppression des dossiers sous contentieux', async () => {
    render(
      <BoutonSuppressionDefinitive
        dossierId="01JTESTDOSSIER0000000000000"
        reference="TEST-2026-000001"
        bloque
      />,
    )

    expect(screen.getByText('Contentieux actif — purge interdite').textContent).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Supprimer définitivement la déclaration/ })).toBeNull()
  })
})
