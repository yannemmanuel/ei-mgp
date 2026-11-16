// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const remplacer = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: remplacer }),
  usePathname: () => '/dossiers/exemple',
  useSearchParams: () => new URLSearchParams('source=notification'),
}))
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { NavigationDossier } from '../navigation-dossier'

afterEach(() => {
  cleanup()
  remplacer.mockReset()
  window.history.replaceState(null, '', '/')
})

describe('Navigation par vues de la fiche dossier', () => {
  it('conserve la destination des anciens liens vers une action corrective', () => {
    window.history.replaceState(null, '', '/dossiers/exemple?source=notification#actions-correctives')
    render(<NavigationDossier vue="ensemble" documents={2} echanges={1} peutVoirEchanges />)
    expect(remplacer).toHaveBeenCalledWith('/dossiers/exemple?source=notification&vue=traitement#actions-correctives', { scroll: false })
  })

  it('conserve les paramètres dans les liens et indique la vue courante', () => {
    render(<NavigationDossier vue="documents" documents={2} echanges={1} peutVoirEchanges />)
    expect(screen.getByRole('link', { name: 'Documents (2)' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Traitement' }).getAttribute('href')).toBe('/dossiers/exemple?source=notification&vue=traitement')
  })

  it('ne propose pas les échanges quand la messagerie est interdite', () => {
    window.history.replaceState(null, '', '/dossiers/exemple#messagerie')
    render(<NavigationDossier vue="ensemble" documents={0} echanges={0} peutVoirEchanges={false} />)
    expect(screen.queryByRole('link', { name: /Échanges/ })).toBeNull()
    expect(remplacer).not.toHaveBeenCalled()
  })
})
