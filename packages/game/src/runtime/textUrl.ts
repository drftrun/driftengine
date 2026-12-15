/** An address a module made of text can be imported from. One that starts with `blob:` is to be let go once it was. */
export function textUrl(code: string): string {
  // platform: feature probe — Node makes such an address and then cannot import it
  const page = typeof window !== 'undefined' && typeof URL.createObjectURL === 'function';
  if (page) return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
  const bytes = new TextEncoder().encode(code);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:text/javascript;base64,${btoa(binary)}`;
}
