// Shrinks photos in the browser before they go to Supabase Storage (free plan: 1 GB).
// A 4–8 MB phone photo becomes a few hundred KB. Videos, PDFs and GIFs pass through untouched.
// Re-encoding also drops EXIF data (GPS position of the phone).

/** Car photos: big enough for the website, the videos and zooms. */
export const PHOTO = { maxSide: 2048, quality: 0.82 }
/** Passports, ID cards, papers: a little sharper so small print stays readable. */
export const DOCUMENT = { maxSide: 2200, quality: 0.86 }

const SKIP = new Set(['image/gif', 'image/svg+xml'])

const decode = async (file) => {
    if (typeof createImageBitmap === 'function') {
        try {
            const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
            return { image: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() }
        } catch { /* fall back to <img> (older Safari) */ }
    }
    const url = URL.createObjectURL(file)
    try {
        const img = new Image()
        img.src = url
        await img.decode()
        return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) }
    } catch {
        URL.revokeObjectURL(url)
        return null // e.g. HEIC on a browser that cannot read it: upload the original
    }
}

export async function compressImage(file, { maxSide = 2048, quality = 0.82 } = {}) {
    if (typeof document === 'undefined' || !file.type.startsWith('image/') || SKIP.has(file.type)) return file

    const src = await decode(file)
    if (!src) return file

    const scale = Math.min(1, maxSide / Math.max(src.width, src.height))
    // Already small and already JPEG: nothing to gain.
    if (scale === 1 && file.type === 'image/jpeg' && file.size < 400 * 1024) { src.close(); return file }

    const width = Math.max(1, Math.round(src.width * scale))
    const height = Math.max(1, Math.round(src.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) { src.close(); return file }
    ctx.fillStyle = '#fff' // transparent PNGs become white, not black
    ctx.fillRect(0, 0, width, height)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(src.image, 0, 0, width, height)
    src.close()

    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (!blob || blob.size >= file.size) return file

    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg'
    return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() })
}
