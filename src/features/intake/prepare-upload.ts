export function uploadDimensions(width: number, height: number) {
  if (width <= 0 || height <= 0 || width * height > 20_000_000)
    throw new Error("Cada imagem deve ter até 20 megapixels.");
  const scale = Math.min(1, 2400 / width, 2400 / height);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}
export async function prepareUploadFile(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = uploadDimensions(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível preparar esta imagem.");
    context.drawImage(bitmap, 0, 0, width, height);
    for (const quality of [0.9, 0.75, 0.55]) {
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (v) =>
            v
              ? resolve(v)
              : reject(new Error("Não foi possível preparar a imagem.")),
          "image/webp",
          quality,
        ),
      );
      if (blob.size <= 4_000_000)
        return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), {
          type: "image/webp",
          lastModified: file.lastModified,
        });
    }
    throw new Error(
      "A imagem ainda está muito grande para envio. Reduza o tamanho e tente novamente.",
    );
  } finally {
    bitmap.close();
  }
}
