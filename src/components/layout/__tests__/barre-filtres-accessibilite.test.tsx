// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BarreFiltres } from '../barre-filtres'

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))

afterEach(cleanup)

const champs = [
  { type: 'select' as const, cle: 'directionId', libelle: 'Direction', tous: 'Toutes', options: [{ valeur: '1', libelle: 'Direction générale' }] },
  { type: 'date' as const, cle: 'dateDebut', libelle: 'À partir du' },
]

describe('Accessibilité des filtres communs', () => {
  it('associe chaque libellé à son champ, y compris les dates', async () => {
    render(<BarreFiltres base="/dossiers" valeurs={{}} champs={champs} />)
    await userEvent.setup().click(screen.getByRole('button', { name: 'Filtres' }))
    expect(screen.getByRole('combobox', { name: 'Direction' })).toBe(screen.getByLabelText('Direction'))
    expect((screen.getByLabelText('À partir du') as HTMLInputElement).type).toBe('date')
  })

  it('garde des identifiants uniques si deux barres de filtres sont affichées', async () => {
    render(<><BarreFiltres base="/dossiers" valeurs={{}} champs={champs} /><BarreFiltres base="/actions-correctives" valeurs={{}} champs={champs} /></>)
    const utilisateur = userEvent.setup()
    for (const bouton of screen.getAllByRole('button', { name: 'Filtres' })) await utilisateur.click(bouton)
    const champsDirection = screen.getAllByLabelText('Direction')
    expect(champsDirection).toHaveLength(2)
    expect(champsDirection[0].id).not.toBe(champsDirection[1].id)
    expect(screen.getAllByLabelText('À partir du')).toHaveLength(2)
  })
})
