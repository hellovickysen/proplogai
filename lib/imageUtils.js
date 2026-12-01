/**
 * Client-side image processing utility.
 * Converts JPG/PNG/single-page PDF to WebP before upload.
 * Used by trophy uploads and journal screenshot uploads.
 */

const WEBP_QUALITY = 0.85;
const MAX_DIMENSION = 2048;

/**
 * Process an image file to WebP format.
 * @param {File} file - The file to process (JPG, PNG, or single-page PDF)
 * @returns {{ file: File|null, preview: string|null, error: string|null }}
 */
export async function processImageFile(file) {
 const isPdf = file.type === 'application/pdf';
 const isImage = file.type.startsWith('image/');

 if (!isPdf && !isImage) {
 return { file: null, preview: null, error: 'Please upload an image (JPG, PNG) or a single-page PDF.' };
 }

 // If already WebP, just return as-is with a preview
 if (file.type === 'image/webp') {
 return { file, preview: URL.createObjectURL(file), error: null };
 }

 try {
 let canvas;

 if (isPdf) {
 canvas = await pdfToCanvas(file);
 } else {
 canvas = await imageToCanvas(file);
 }

 const blob = await canvasToWebp(canvas);
 const newName = file.name.replace(/\.[^.]+$/, '.webp');
 const webpFile = new File([blob], newName, { type: 'image/webp' });
 const preview = URL.createObjectURL(blob);

 return { file: webpFile, preview, error: null };
 } catch (err) {
 return { file: null, preview: null, error: err.message || 'Failed to process image.' };
 }
}

/**
 * Process multiple files to WebP. Returns array of results.
 * Stops on first error.
 */
export async function processImageFiles(files) {
 const results = [];
 for (const file of files) {
 const result = await processImageFile(file);
 if (result.error) return { files: [], error: result.error };
 results.push(result);
 }
 return { files: results, error: null };
}

/* ─── Internal helpers ─────────────────────────────────────── */

function imageToCanvas(file) {
 return new Promise((resolve, reject) => {
 const img = new Image();
 img.onload = () => {
 let { width, height } = img;
 if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
 const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
 width = Math.round(width * ratio);
 height = Math.round(height * ratio);
 }
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = height;
 const ctx = canvas.getContext('2d');
 ctx.drawImage(img, 0, 0, width, height);
 URL.revokeObjectURL(img.src);
 resolve(canvas);
 };
 img.onerror = () => {
 URL.revokeObjectURL(img.src);
 reject(new Error('Failed to load image.'));
 };
 img.src = URL.createObjectURL(file);
 });
}

async function pdfToCanvas(file) {
  const pdfjs = await import(/* webpackIgnore: true */ '/assets/pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/assets/pdfjs/pdf.worker.min.mjs';
  const pdf = await pdfjs.getDocument({
    data: await file.arrayBuffer(), isEvalSupported: false, useSystemFonts: true,
  }).promise;
  try {
    if (pdf.numPages !== 1) {
      throw new Error('Multi-page PDFs are not supported. Choose a single page or an image.');
    }
    const page = await pdf.getPage(1);
    const original = page.getViewport({ scale: 1 });
    const scale = Math.min(2, MAX_DIMENSION / Math.max(original.width, original.height));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
    return canvas;
  } finally {
    await pdf.destroy();
  }
}

function canvasToWebp(canvas) {
 return new Promise((resolve, reject) => {
 canvas.toBlob(
 (blob) => blob ? resolve(blob) : reject(new Error('WebP conversion failed.')),
 'image/webp',
 WEBP_QUALITY
 );
 });
}
