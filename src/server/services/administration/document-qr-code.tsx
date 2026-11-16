import { Document, Image as ImagePdf, Page, Text, renderToBuffer } from '@react-pdf/renderer'

/** Rendu Node uniquement, sans dépendre du moteur PDF dans le navigateur. */
export async function creerPdfQrCode(png: string): Promise<Buffer> {
  return renderToBuffer(
    <Document title="QR code de déclaration EI / MGP" author="SODECI">
      <Page size="A4" style={{ padding: 48, alignItems: 'center', justifyContent: 'center', fontFamily: 'Helvetica', color: '#12213B' }}>
        <Text style={{ fontSize: 24, marginBottom: 12 }}>SODECI · EI / MGP</Text>
        <Text style={{ fontSize: 16, marginBottom: 24 }}>Faire une déclaration</Text>
        {/* Le QR conserve sa marge blanche et un fort contraste pour l’impression. */}
        <ImagePdf src={png} style={{ width: 320, height: 320 }} />
        <Text style={{ fontSize: 12, marginTop: 24, textAlign: 'center', lineHeight: 1.5 }}>Scannez ce QR code avec votre téléphone pour accéder au formulaire de déclaration.</Text>
      </Page>
    </Document>,
  )
}
