import 'server-only';

/**
 * Validates binary file signatures (magic bytes) against the declared MIME type.
 * Prevents spoofed Content-Type uploads (e.g. HTML/JS disguised as image/png).
 */
export function verifyFileMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 4) return false;

  switch (mimeType) {
    case 'image/jpeg': {
      // JPEG starts with FF D8 FF
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    }
    case 'image/png': {
      // PNG starts with 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );
    }
    case 'image/webp': {
      // WebP: "RIFF" + 4 bytes + "WEBP"
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    case 'image/avif': {
      // ISO BMFF: offset 4..8 == 'ftyp', brand at 8..12 includes 'avif' or 'avis' or 'mif1'
      if (buffer.length < 12) return false;
      const boxType = buffer.subarray(4, 8).toString('ascii');
      const brand = buffer.subarray(8, 12).toString('ascii');
      return boxType === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1');
    }
    case 'application/pdf': {
      // PDF starts with "%PDF-"
      return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    default:
      return false;
  }
}
