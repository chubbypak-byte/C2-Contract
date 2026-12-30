import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PreScreenUploadedFile } from '../types/prescreen';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PreScreenPayloadFile {
  name: string;
  mimeType: string;
  base64Data: string;
  fileGroup: 'contract' | 'attachment';
  attachmentType?: string;
  pageNumber?: number;
  totalPages?: number;
}

const PDF_OPTIMIZE_THRESHOLD_BYTES = 2.5 * 1024 * 1024; // Optimize scanned PDFs > 2.5 MB
const MAX_RASTERIZE_PAGES = 25;
const TARGET_MAX_WIDTH_PX = 1280;
const JPEG_QUALITY = 0.72;

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function optimizeFilesForPreScreen(
  files: PreScreenUploadedFile[],
  attachmentAutoOption: string,
  onProgress?: (message: string) => void,
  signal?: AbortSignal
): Promise<PreScreenPayloadFile[]> {
  const result: PreScreenPayloadFile[] = [];

  for (const file of files) {
    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const attachmentType =
      file.attachmentType && file.attachmentType !== attachmentAutoOption
        ? file.attachmentType
        : undefined;

    const isLargePdf =
      file.mimeType.toLowerCase() === 'application/pdf' &&
      file.sizeBytes > PDF_OPTIMIZE_THRESHOLD_BYTES;

    if (!isLargePdf) {
      result.push({
        name: file.name,
        mimeType: file.mimeType,
        base64Data: file.base64Data,
        fileGroup: file.fileGroup,
        attachmentType,
      });
      continue;
    }

    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;
    try {
      onProgress?.(`กำลังย่อขนาดหน้า PDF "${file.name}" เพื่อเร่งความเร็ว...`);
      const bytes = base64ToUint8Array(file.base64Data);
      loadingTask = pdfjsLib.getDocument({ data: bytes });
      const pdfDoc = await loadingTask.promise;
      const totalPages = pdfDoc.numPages;

      if (totalPages > MAX_RASTERIZE_PAGES) {
        result.push({
          name: file.name,
          mimeType: file.mimeType,
          base64Data: file.base64Data,
          fileGroup: file.fileGroup,
          attachmentType,
        });
        continue;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        result.push({
          name: file.name,
          mimeType: file.mimeType,
          base64Data: file.base64Data,
          fileGroup: file.fileGroup,
          attachmentType,
        });
        continue;
      }

      for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        if (signal?.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }
        onProgress?.(
          `กำลังเตรียมหน้าเอกสาร "${file.name}" (${pageNum}/${totalPages} หน้า)...`
        );

        const page = await pdfDoc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const scale = Math.min(1.6, TARGET_MAX_WIDTH_PX / Math.max(1, baseViewport.width));
        const viewport = page.getViewport({ scale });

        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
        const commaIdx = dataUrl.indexOf(',');
        const jpegBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;

        result.push({
          name: file.name,
          mimeType: 'image/jpeg',
          base64Data: jpegBase64,
          fileGroup: file.fileGroup,
          attachmentType,
          pageNumber: pageNum,
          totalPages,
        });

        page.cleanup?.();
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      // If client-side PDF rasterization fails for any reason, fall back cleanly to the original PDF
      result.push({
        name: file.name,
        mimeType: file.mimeType,
        base64Data: file.base64Data,
        fileGroup: file.fileGroup,
        attachmentType,
      });
    } finally {
      if (loadingTask) {
        await loadingTask.destroy().catch(() => {});
      }
    }
  }

  return result;
}
