export const MAX_PHOTO_BYTES = 200 * 1024

/** Tries smaller sizes and qualities until the JPEG fits. */
export async function shrinkToLimit(
  encode: (maxSide: number, quality: number) => Promise<Blob>,
  limit = MAX_PHOTO_BYTES,
): Promise<Blob> {
  for (const side of [1280, 1024, 800, 600, 400]) {
    for (const quality of [0.75, 0.55, 0.4]) {
      const blob = await encode(side, quality)
      if (blob.size <= limit) return blob
    }
  }
  throw new Error('Photo cannot be shrunk enough')
}

/** Shrinks a camera photo to a JPEG data URL of at most 200 KB (before base64). */
export async function photoToDataUrl(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const canvas = document.createElement('canvas')
    const blob = await shrinkToLimit((maxSide, quality) => {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale))
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale))
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      return new Promise((resolve, reject) =>
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Encoding failed'))), 'image/jpeg', quality))
    })
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}
