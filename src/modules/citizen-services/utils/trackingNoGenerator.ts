export function formatTrackingNo(prefix: string, serial: number, year = new Date().getFullYear()): string {
  return `${prefix}-${year}-${String(serial).padStart(5, "0")}`;
}

export function formatCertificateNo(prefix: string, serial: number, year = new Date().getFullYear()): string {
  return `${prefix}-${year}-${String(serial).padStart(5, "0")}`;
}

export function formatReceiptNo(serial: number, year = new Date().getFullYear()): string {
  return `RCP-${year}-${String(serial).padStart(5, "0")}`;
}

export function formatDemandNoteNo(serial: number, year = new Date().getFullYear()): string {
  return `DN-${year}-${String(serial).padStart(5, "0")}`;
}
