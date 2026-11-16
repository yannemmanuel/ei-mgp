import { describe, expect, it, vi } from 'vitest'
import QRCode from 'qrcode'
vi.mock('@/lib/prisma', () => ({ prisma: {
  notifications: { findMany: async () => [] },
  audit_logs: { findFirst: async () => null, deleteMany: async () => ({ count: 0 }) },
} }))
import { creerPdfQrCode } from '@/server/services/administration/document-qr-code'

describe('Document PDF du QR code', () => {
  it('génère un vrai PDF à partir d’un QR code PNG, sans service externe', async () => {
    const png = await QRCode.toDataURL('https://exemple.test/q/test-local', { margin: 2, errorCorrectionLevel: 'H' })
    const fichier = await creerPdfQrCode(png)
    const octets = fichier
    expect(octets.subarray(0, 5).toString()).toBe('%PDF-')
    expect(octets.length).toBeGreaterThan(1000)
  })
})
