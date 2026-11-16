// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
vi.mock('../export-qr-code', () => ({ telechargerQrCode: vi.fn(async () => {}) }))
import { telechargerQrCode } from '../export-qr-code'
import { TelechargementQrCode } from '../telechargement'

afterEach(() => { cleanup(); vi.resetAllMocks() })

describe('Téléchargement des QR codes', () => {
  it.each(['png', 'jpeg', 'pdf', 'svg'])('propose le format %s pour le même QR code', async (format) => {
    const utilisateur = userEvent.setup()
    render(<TelechargementQrCode svg="data:image/svg+xml;base64,test" nom="EI" id="42" />)
    await utilisateur.selectOptions(screen.getByRole('combobox', { name: 'Format du téléchargement pour EI' }), format)
    await utilisateur.click(screen.getByRole('button', { name: `Télécharger ${format.toUpperCase()}` }))
    await waitFor(() => expect(telechargerQrCode).toHaveBeenCalledWith('data:image/svg+xml;base64,test', 'EI', '42', format))
  })

  it('explique un échec et permet une nouvelle tentative', async () => {
    vi.mocked(telechargerQrCode).mockRejectedValueOnce(new Error('Export indisponible. Réessayez.')).mockResolvedValueOnce()
    const utilisateur = userEvent.setup()
    render(<TelechargementQrCode svg="source" nom="EI" id="42" />)
    await utilisateur.click(screen.getByRole('button', { name: 'Télécharger PNG' }))
    expect((await screen.findByRole('alert')).textContent).toContain('Export indisponible')
    await utilisateur.click(screen.getByRole('button', { name: 'Télécharger PNG' }))
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(telechargerQrCode).toHaveBeenCalledTimes(2)
  })
})
