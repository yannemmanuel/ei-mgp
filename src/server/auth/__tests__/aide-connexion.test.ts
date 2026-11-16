import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from '@/proxy'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))

describe('Accès à l’aide de connexion', () => {
  it('laisse un visiteur non connecté consulter les instructions de récupération', () => {
    expect(proxy(new NextRequest('https://exemple.test/aide-connexion')).status).toBe(200)
  })
  it('continue de protéger le changement de mot de passe et le backoffice', () => {
    for (const chemin of ['/mot-de-passe', '/administration/utilisateurs']) {
      const reponse = proxy(new NextRequest(`https://exemple.test${chemin}`))
      expect(reponse.status).toBe(307)
      expect(reponse.headers.get('location')).toBe('https://exemple.test/login')
    }
  })
})
