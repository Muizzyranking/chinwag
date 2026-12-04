/**
 * Reads the largest picture in an .ico file, which many sites still use for
 * their icon and which cannot otherwise be loaded outside a web page.
 */
export type Picture =
  | { kind: 'png'; data: Uint8Array }
  /** Rows from the top, four bytes a pixel: blue, green, red, alpha. */
  | { kind: 'bgra'; width: number; height: number; data: Uint8Array };

const PNG = [0x89, 0x50, 0x4e, 0x47];

function bitmap(image: Uint8Array): Picture | null {
  const view = new DataView(image.buffer, image.byteOffset, image.byteLength);
  if (image.length < 40) return null;
  const header = view.getUint32(0, true);
  const width = view.getInt32(4, true);
  const height = view.getInt32(8, true) / 2; // the stored height includes the mask
  const bits = view.getUint16(14, true);
  if (width < 1 || width > 512 || height < 1 || height > 512 || view.getUint32(16, true) !== 0) return null;
  if (![4, 8, 24, 32].includes(bits)) return null;

  const colours = bits <= 8 ? view.getUint32(32, true) || 1 << bits : 0;
  const start = header + colours * 4;
  const stride = Math.ceil((width * bits) / 32) * 4;
  const maskStride = Math.ceil(width / 32) * 4;
  const mask = start + stride * height;
  if (mask > image.length) return null;
  const hasMask = mask + maskStride * height <= image.length;

  const data = new Uint8Array(width * height * 4);
  let opaque = false;
  for (let y = 0; y < height; y += 1) {
    const row = start + stride * (height - 1 - y); // stored bottom up
    for (let x = 0; x < width; x += 1) {
      const to = (y * width + x) * 4;
      let from = row + x * (bits / 8);
      if (bits <= 8) {
        const byte = image[row + Math.floor((x * bits) / 8)] as number;
        const index = bits === 8 ? byte : x % 2 ? byte & 15 : byte >> 4;
        from = header + index * 4;
      }
      data.set(image.subarray(from, from + 3), to);
      data[to + 3] = bits === 32 ? (image[from + 3] as number) : 255;
      if (bits === 32 && data[to + 3]) opaque = true;
    }
  }
  // Older files leave alpha empty and rely on the one-bit mask.
  if (hasMask && !opaque) {
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const byte = image[mask + maskStride * (height - 1 - y) + (x >> 3)] as number;
        data[(y * width + x) * 4 + 3] = byte & (128 >> (x % 8)) ? 0 : 255;
      }
    }
  }
  return { kind: 'bgra', width, height, data };
}

export function readIco(file: Uint8Array): Picture | null {
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  if (file.length < 6 || view.getUint16(0, true) !== 0 || view.getUint16(2, true) !== 1) return null;
  const entries = [];
  for (let i = 0; i < view.getUint16(4, true) && 22 + i * 16 <= file.length; i += 1) {
    const at = 6 + i * 16;
    const size = view.getUint32(at + 8, true);
    const offset = view.getUint32(at + 12, true);
    if (offset + size <= file.length) {
      entries.push({ width: file[at] || 256, bits: view.getUint16(at + 6, true), data: file.subarray(offset, offset + size) });
    }
  }
  entries.sort((a, b) => b.width - a.width || b.bits - a.bits);
  for (const { data } of entries) {
    if (PNG.every((byte, i) => data[i] === byte)) return { kind: 'png', data };
    const picture = bitmap(data);
    if (picture) return picture;
  }
  return null;
}
