export const paymentImageAccept = '.png,.jpeg,.jpg';

export async function readPaymentImage(file: File, maxMB: number) {
  const invalid = new Error('Choose a valid PNG, JPEG, or JPG image.');
  if (file.size > maxMB * 1024 * 1024) throw new Error(`Choose an image up to ${maxMB} MB.`);
  const ext = /\.(png|jpe?g)$/i.exec(file.name)?.[1].toLowerCase();
  if (!ext) throw invalid;
  // Some phones supply no MIME type or use image/jpg. Check the bytes instead.
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const signature = ext === 'png' ? [137,80,78,71,13,10,26,10] : [255,216,255];
  if (!signature.every((byte, i) => bytes[i] === byte)) throw invalid;
  const type = ext === 'png' ? 'image/png' : 'image/jpeg';
  const normalized = file.type === type ? file : new File([file], file.name, { type });
  const image = new Image();
  image.src = URL.createObjectURL(normalized);
  try { await image.decode(); } catch { throw invalid; }
  finally { URL.revokeObjectURL(image.src); }
  return { image, file: normalized };
}
