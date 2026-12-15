/** Saves a Blob through a temporary object URL (allowed by the CSP, no new origins). */
export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** `prefix-2026-12-15.ext` */
export const datedName = (prefix: string, extension: string) =>
  `${prefix}-${new Date().toISOString().slice(0, 10)}.${extension}`;
