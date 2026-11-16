// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('next/image', () => ({ default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} /> }))
vi.mock('../actions', () => ({ actionBasculerQrCode: async () => ({}), actionGenererQrCode: async () => ({}), actionModifierUrlCible: async () => ({}) }))
vi.mock('../../suppressions-actions', () => ({ actionSupprimerQrCode: async () => ({}) }))
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { PanneauQrCodes, type QrCodeVue } from '../panneau'
afterEach(cleanup)
const supports: QrCodeVue[] = [true, false].map((actif, index) => ({
  id: String(index), token: `test-${index}`, actif, parcours: actif ? 'Support actif' : 'Support retiré',
  urlCible: '/declarer', genereLe: '2026-11-01T10:00:00Z', genererPar: 'Test', svg: 'data:image/svg+xml,exemple',
}))

describe('Navigation des supports QR code', () => {
  it('met les supports actifs en premier sans perdre les supports retirés', async () => {
    const utilisateur = userEvent.setup()
    render(<PanneauQrCodes qrCodes={supports} parcours={[]} />)
    expect(screen.getByRole('img', { name: 'QR code Support actif' })).toBeDefined()
    expect(screen.queryByRole('img', { name: 'QR code Support retiré' })).toBeNull()
    await utilisateur.click(screen.getByRole('button', { name: 'Retirés (1)' }))
    expect(screen.getByRole('img', { name: 'QR code Support retiré' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Remettre en circulation' })).toBeDefined()
    await utilisateur.click(screen.getByRole('button', { name: 'Tous (2)' }))
    expect(screen.getAllByRole('img')).toHaveLength(2)
  })
  it('conserve la génération accessible sur demande', async () => {
    const utilisateur = userEvent.setup()
    render(<PanneauQrCodes qrCodes={[]} parcours={[{ id: '1', libelle: 'EI' }]} />)
    expect(screen.queryByRole('combobox')).toBeNull()
    await utilisateur.click(screen.getByRole('button', { name: 'Générer un nouveau support' }))
    expect(screen.getByRole('combobox')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Générer' })).toBeDefined()
  })
})
