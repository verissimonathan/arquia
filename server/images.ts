import sharp from "sharp";
export async function normalizeImage(buffer: Buffer): Promise<Buffer> {
  if (buffer.length > 15 * 1024 * 1024)
    throw new Error("Cada imagem deve ter no máximo 15 MB.");
  const meta = await sharp(buffer, { limitInputPixels: 20_000_000 }).metadata();
  if (!["jpeg", "png", "webp"].includes(meta.format ?? ""))
    throw new Error("Envie JPG, PNG ou WebP.");
  return sharp(buffer, { limitInputPixels: 20_000_000 })
    .rotate()
    .resize({
      width: 2400,
      height: 2400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 90 })
    .toBuffer();
}
