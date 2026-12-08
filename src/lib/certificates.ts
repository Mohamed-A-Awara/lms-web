import { api } from './api';
import type { Certificate } from './types';

/** The PDF needs the bearer token, so it is fetched as a blob and saved. */
export async function saveCertificatePdf(certificate: Certificate): Promise<void> {
  const blob = await api.downloadCertificate(certificate.id);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${certificate.code}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
