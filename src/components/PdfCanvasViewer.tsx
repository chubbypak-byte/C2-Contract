import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  ZoomIn,
  ZoomOut,
  AlertTriangle,
  Maximize2,
  XCircle,
  PanelRightOpen,
  PanelRightClose,
  FileSearch,
} from 'lucide-react';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface PdfAnnotationItem {
  id: string;
  severity: 'error' | 'warning'; // error = แดง (ผิด), warning = เหลือง (ไม่ชัด/ไม่พบ)
  title: string;
  searchText?: string;
  reason: string;
  pageHint?: number;
  pageRange?: { start: number; end: number };
  sideLabel?: string;
}

interface HighlightBox {
  annotationId: string;
  indexNumber: number;
  severity: 'error' | 'warning';
  left: number;
  top: number;
  width: number;
  height: number;
  isFirstForAnnotation: boolean;
}

interface PdfCanvasViewerProps {
  base64Data?: string;
  url?: string;
  initialPage?: number;
  fileName?: string;
  annotations?: PdfAnnotationItem[];
}

function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.split(',')[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function normalizeForSearch(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase();
}

function isAnnotationOnPage(ann: PdfAnnotationItem, pageNum: number): boolean {
  if (ann.pageRange) {
    return pageNum >= ann.pageRange.start && pageNum <= ann.pageRange.end;
  }
  if (ann.pageHint) {
    return ann.pageHint === pageNum;
  }
  return false;
}

function getCandidateQueries(raw?: string): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (trimmed.length < 2) return [];
  // Ignore generic placeholder phrases that shouldn't underline arbitrary lines
  if (
    trimmed.includes('ไม่พบในเอกสาร') ||
    trimmed.includes('อ่านไม่ชัดเจน') ||
    trimmed.includes('ไม่ระบุ') ||
    trimmed === '-'
  ) {
    return [];
  }

  const queries: string[] = [];
  const normFull = normalizeForSearch(trimmed);
  if (normFull.length >= 2) queries.push(normFull);

  // Also try splitting by common delimiters to catch multi-line or partial spans
  const chunks = trimmed
    .split(/[\n/|·,]+/)
    .map((c) => normalizeForSearch(c))
    .filter((c) => c.length >= 4);
  for (const ch of chunks) {
    if (!queries.includes(ch)) queries.push(ch);
  }

  // Fallback prefix slice for long phrases
  if (normFull.length > 18) {
    const prefix = normFull.slice(0, 18);
    if (!queries.includes(prefix)) queries.push(prefix);
  }

  return queries;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({
  base64Data,
  url,
  initialPage = 1,
  fileName = 'document.pdf',
  annotations = [],
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const hasAnnotations = annotations.length > 0;

  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(Math.max(1, initialPage));
  const [pageInput, setPageInput] = useState<string>(String(Math.max(1, initialPage)));
  const [scale, setScale] = useState<number>(1);
  const [fitWidthMode, setFitWidthMode] = useState<boolean>(true);
  const [containerWidth, setContainerWidth] = useState<number>(720);
  const [isLoadingDoc, setIsLoadingDoc] = useState<boolean>(true);
  const [isRenderingPage, setIsRenderingPage] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string>('');
  const [downloadUrl, setDownloadUrl] = useState<string>('');

  const [showSidebar, setShowSidebar] = useState<boolean>(hasAnnotations);
  const [sidebarScope, setSidebarScope] = useState<'page' | 'all'>('page');
  const [activeAnnotationId, setActiveAnnotationId] = useState<string | null>(null);
  const [highlightBoxes, setHighlightBoxes] = useState<HighlightBox[]>([]);
  const [matchedIdsOnPage, setMatchedIdsOnPage] = useState<Set<string>>(new Set());
  const [pageHasTextLayer, setPageHasTextLayer] = useState<boolean>(true);
  const [canvasCssSize, setCanvasCssSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });

  // Assign stable 1-based numbering across all annotations
  const annotationNumberMap = useMemo(() => {
    const map = new Map<string, number>();
    annotations.forEach((ann, idx) => map.set(ann.id, idx + 1));
    return map;
  }, [annotations]);

  const pageAnnotations = useMemo(
    () => annotations.filter((ann) => isAnnotationOnPage(ann, currentPage)),
    [annotations, currentPage]
  );

  // If the current page has no scoped annotations, automatically offer "all" cleanly
  const displayedAnnotations = useMemo(() => {
    if (sidebarScope === 'all') return annotations;
    return pageAnnotations.length > 0 ? pageAnnotations : annotations;
  }, [sidebarScope, pageAnnotations, annotations]);

  const errorTotalCount = useMemo(
    () => annotations.filter((a) => a.severity === 'error').length,
    [annotations]
  );
  const warningTotalCount = useMemo(
    () => annotations.filter((a) => a.severity === 'warning').length,
    [annotations]
  );

  // Sync sidebar visibility when annotations arrive/change
  useEffect(() => {
    setShowSidebar(annotations.length > 0);
  }, [annotations.length]);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  // Track container width for auto fit-width rendering
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = Math.max(260, el.clientWidth - 32);
      setContainerWidth(next);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showSidebar]);

  // Load PDF document when source changes
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let objectUrlToRevoke: string | null = null;

    setIsLoadingDoc(true);
    setErrorText('');
    setNumPages(0);
    setCurrentPage(Math.max(1, initialPage));
    setFitWidthMode(true);
    setHighlightBoxes([]);
    setMatchedIdsOnPage(new Set());

    const load = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
          renderTaskRef.current = null;
        }
        if (loadingTaskRef.current) {
          try {
            await loadingTaskRef.current.destroy();
          } catch {
            // ignore
          }
          loadingTaskRef.current = null;
        }
        pdfDocRef.current = null;

        if (base64Data) {
          const bytes = base64ToUint8Array(base64Data);
          const blob = new Blob([bytes.slice()], { type: 'application/pdf' });
          objectUrlToRevoke = URL.createObjectURL(blob);
          if (!cancelled) setDownloadUrl(objectUrlToRevoke);
          loadingTask = pdfjsLib.getDocument({ data: bytes });
        } else if (url) {
          if (!cancelled) setDownloadUrl(url);
          loadingTask = pdfjsLib.getDocument({ url });
        } else {
          throw new Error('ไม่พบข้อมูลไฟล์ PDF');
        }

        loadingTaskRef.current = loadingTask;
        const pdf = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        const clamped = Math.min(Math.max(1, initialPage), pdf.numPages);
        setCurrentPage(clamped);
        setPageInput(String(clamped));
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : '';
          setErrorText(
            msg
              ? `ไม่สามารถแสดงตัวอย่าง PDF ได้ (${msg})`
              : 'ไม่สามารถแสดงตัวอย่างไฟล์ PDF ได้ กรุณากดดาวน์โหลดเพื่อเปิดดู'
          );
        }
      } finally {
        if (!cancelled) setIsLoadingDoc(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
      if (loadingTask) {
        void loadingTask.destroy().catch(() => {});
      }
      if (loadingTaskRef.current === loadingTask) {
        loadingTaskRef.current = null;
      }
      pdfDocRef.current = null;
      if (objectUrlToRevoke) {
        URL.revokeObjectURL(objectUrlToRevoke);
      }
    };
  }, [base64Data, url, initialPage]);

  // Render active page + compute real text-layer underline boxes for annotations
  useEffect(() => {
    const pdf = pdfDocRef.current;
    const canvas = canvasRef.current;
    if (!pdf || !canvas || numPages === 0) return;

    let cancelled = false;
    setIsRenderingPage(true);

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
          renderTaskRef.current = null;
        }

        const safePageNum = Math.min(Math.max(1, currentPage), numPages);
        const page = await pdf.getPage(safePageNum);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetScale = fitWidthMode
          ? Math.min(2.2, Math.max(0.55, containerWidth / baseViewport.width))
          : scale;

        if (fitWidthMode) {
          setScale(Number(targetScale.toFixed(2)));
        }

        const outputScale = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: targetScale });
        const cssW = Math.floor(viewport.width);
        const cssH = Math.floor(viewport.height);

        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${cssW}px`;
        canvas.style.height = `${cssH}px`;
        setCanvasCssSize({ w: cssW, h: cssH });

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(outputScale, 0, 0, outputScale, 0, 0);
        ctx.clearRect(0, 0, viewport.width, viewport.height);

        const task = page.render({
          canvas,
          canvasContext: ctx,
          viewport,
        });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;
        renderTaskRef.current = null;

        // Extract text layer to draw real red/yellow underlines right on matching text
        if (annotations.length > 0) {
          try {
            const textContent = await page.getTextContent();
            if (cancelled) return;

            interface IndexedTextRect {
              normStart: number;
              normEnd: number;
              left: number;
              top: number;
              width: number;
              height: number;
            }

            const indexed: IndexedTextRect[] = [];
            let fullNorm = '';

            for (const rawItem of textContent.items) {
              if (
                !rawItem ||
                typeof rawItem !== 'object' ||
                !('str' in rawItem) ||
                typeof rawItem.str !== 'string' ||
                !('transform' in rawItem)
              ) {
                continue;
              }
              const norm = normalizeForSearch(rawItem.str);
              if (!norm) continue;

              const tx = pdfjsLib.Util.transform(viewport.transform, rawItem.transform);
              const itemHeight = Math.max(
                8,
                Math.hypot(tx[2], tx[3]) || (rawItem.height ? rawItem.height * targetScale : 12)
              );
              const itemWidth = Math.max(4, (rawItem.width || 0) * targetScale);
              const left = tx[4];
              const top = tx[5] - itemHeight;

              const normStart = fullNorm.length;
              fullNorm += norm;
              const normEnd = fullNorm.length;

              indexed.push({ normStart, normEnd, left, top, width: itemWidth, height: itemHeight });
            }

            const hasText = indexed.length > 0 && fullNorm.length >= 10;
            setPageHasTextLayer(hasText);

            const boxes: HighlightBox[] = [];
            const matched = new Set<string>();

            if (hasText) {
              // Match page-scoped annotations first, plus global ones with no page restriction
              const candidates = annotations.filter(
                (ann) => isAnnotationOnPage(ann, safePageNum) || (!ann.pageHint && !ann.pageRange)
              );

              for (const ann of candidates) {
                const queries = getCandidateQueries(ann.searchText);
                let foundStart = -1;
                let foundLen = 0;

                for (const q of queries) {
                  const pos = fullNorm.indexOf(q);
                  if (pos !== -1) {
                    foundStart = pos;
                    foundLen = q.length;
                    break;
                  }
                }

                if (foundStart === -1) continue;

                const foundEnd = foundStart + foundLen;
                const hits = indexed.filter(
                  (it) => it.normEnd > foundStart && it.normStart < foundEnd
                );
                if (hits.length === 0) continue;

                matched.add(ann.id);
                const idxNum = annotationNumberMap.get(ann.id) || 1;

                // Merge contiguous hits on roughly the same baseline line into clean bars
                const merged: { left: number; top: number; right: number; bottom: number }[] = [];
                for (const h of hits) {
                  const right = h.left + h.width;
                  const bottom = h.top + h.height;
                  const prev = merged[merged.length - 1];
                  if (prev && Math.abs(prev.top - h.top) < h.height * 0.65 && h.left - prev.right < 24) {
                    prev.left = Math.min(prev.left, h.left);
                    prev.top = Math.min(prev.top, h.top);
                    prev.right = Math.max(prev.right, right);
                    prev.bottom = Math.max(prev.bottom, bottom);
                  } else {
                    merged.push({ left: h.left, top: h.top, right, bottom });
                  }
                }

                merged.forEach((m, mi) => {
                  boxes.push({
                    annotationId: ann.id,
                    indexNumber: idxNum,
                    severity: ann.severity,
                    left: Math.max(0, m.left - 2),
                    top: Math.max(0, m.top - 1),
                    width: Math.max(12, m.right - m.left + 4),
                    height: Math.max(10, m.bottom - m.top + 3),
                    isFirstForAnnotation: mi === 0,
                  });
                });
              }
            }

            setHighlightBoxes(boxes);
            setMatchedIdsOnPage(matched);
          } catch {
            if (!cancelled) {
              setHighlightBoxes([]);
              setMatchedIdsOnPage(new Set());
              setPageHasTextLayer(false);
            }
          }
        } else {
          setHighlightBoxes([]);
          setMatchedIdsOnPage(new Set());
        }
      } catch (err) {
        const isCancelled =
          err instanceof Error &&
          (err.name === 'RenderingCancelledException' || err.message.includes('cancelled'));
        if (!cancelled && !isCancelled) {
          setErrorText('ไม่สามารถเรนเดอร์หน้า PDF นี้ได้ กรุณาลองเปลี่ยนหน้าหรือดาวน์โหลดไฟล์');
        }
      } finally {
        if (!cancelled) setIsRenderingPage(false);
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
    };
  }, [currentPage, numPages, fitWidthMode, fitWidthMode ? containerWidth : scale, annotations, annotationNumberMap]);

  const goToPage = (target: number) => {
    if (numPages === 0) return;
    const clamped = Math.min(Math.max(1, target), numPages);
    setCurrentPage(clamped);
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(pageInput, 10);
    if (!Number.isNaN(parsed)) {
      goToPage(parsed);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handleZoomChange = (delta: number) => {
    setFitWidthMode(false);
    setScale((prev) => Number(Math.min(3, Math.max(0.5, prev + delta)).toFixed(2)));
  };

  const handleSelectAnnotation = (ann: PdfAnnotationItem) => {
    setActiveAnnotationId(ann.id);
    if (ann.pageRange) {
      if (currentPage < ann.pageRange.start || currentPage > ann.pageRange.end) {
        goToPage(ann.pageRange.start);
      }
    } else if (ann.pageHint && ann.pageHint !== currentPage) {
      goToPage(ann.pageHint);
    }
  };

  return (
    <div className="flex flex-col w-full h-full min-h-0 bg-slate-200/80 dark:bg-slate-950">
      {/* Compact Viewer Toolbar */}
      <div className="px-3 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
        {/* Page navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentPage <= 1 || numPages === 0}
            onClick={() => goToPage(currentPage - 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            aria-label="หน้าก่อนหน้า"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <form onSubmit={handlePageSubmit} className="flex items-center gap-1.5">
            <span className="text-slate-500 dark:text-slate-400">หน้า</span>
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageSubmit}
              className="w-11 text-center font-mono font-bold py-1 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#702d8a]"
              aria-label="เลขหน้า"
            />
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              / {numPages || '-'}
            </span>
          </form>

          <button
            type="button"
            disabled={currentPage >= numPages || numPages === 0}
            onClick={() => goToPage(currentPage + 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            aria-label="หน้าถัดไป"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Compact Legend when annotations present */}
          {hasAnnotations && (
            <div className="hidden md:flex items-center gap-2 ml-2 pl-2 border-l border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
              {errorTotalCount > 0 && (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <span className="w-3 h-0.5 bg-rose-600 rounded-full" />
                  <span>ผิด ({errorTotalCount})</span>
                </span>
              )}
              {warningTotalCount > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <span className="w-3 h-0.5 bg-amber-500 rounded-full" />
                  <span>ไม่ชัด/ไม่พบ ({warningTotalCount})</span>
                </span>
              )}
            </div>
          )}
        </div>

        {/* Zoom, Sidebar toggle & Download */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleZoomChange(-0.2)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="ย่อ"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="min-w-[44px] text-center font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => handleZoomChange(0.2)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="ขยาย"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFitWidthMode(true)}
            className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
              fitWidthMode
                ? 'bg-purple-50 dark:bg-purple-950/60 border-purple-300 dark:border-purple-700 text-[#702d8a] dark:text-purple-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Maximize2 className="w-3 h-3" />
            <span className="hidden sm:inline">พอดีกว้าง</span>
          </button>

          {hasAnnotations && (
            <button
              type="button"
              onClick={() => setShowSidebar((prev) => !prev)}
              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                showSidebar
                  ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {showSidebar ? (
                <PanelRightClose className="w-3.5 h-3.5" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">จุดตรวจ ({annotations.length})</span>
            </button>
          )}

          {downloadUrl && (
            <a
              href={downloadUrl}
              download={fileName}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#702d8a] text-white text-[11px] font-semibold hover:bg-purple-800 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ดาวน์โหลด</span>
            </a>
          )}
        </div>
      </div>

      {/* Main Split: Annotated PDF Canvas + In-file Reason Sidebar */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left: Canvas Viewport */}
        <div
          ref={containerRef}
          className="flex-1 min-h-0 overflow-auto p-4 flex flex-col items-center relative"
        >
          {isLoadingDoc ? (
            <div className="my-auto flex flex-col items-center gap-2.5 text-slate-600 dark:text-slate-300 py-16">
              <Loader2 className="w-7 h-7 animate-spin text-[#702d8a] dark:text-purple-400" />
              <span className="text-xs font-semibold">กำลังโหลดหน้าเอกสาร PDF...</span>
            </div>
          ) : errorText ? (
            <div className="my-auto max-w-md bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 rounded-2xl p-5 text-center space-y-3 shadow-xs">
              <AlertTriangle className="w-7 h-7 text-rose-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                {errorText}
              </p>
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  download={fileName}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#702d8a] text-white text-xs font-semibold hover:bg-purple-800 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>ดาวน์โหลดไฟล์ PDF</span>
                </a>
              )}
            </div>
          ) : (
            <div
              className="relative shadow-lg bg-white rounded-xs shrink-0"
              style={
                canvasCssSize.w > 0
                  ? { width: `${canvasCssSize.w}px`, height: `${canvasCssSize.h}px` }
                  : undefined
              }
            >
              <canvas ref={canvasRef} className="block max-w-none" />

              {/* Real Red/Yellow Underline Overlay directly on matched PDF text */}
              {highlightBoxes.length > 0 && (
                <div className="absolute inset-0 pointer-events-none">
                  {highlightBoxes.map((box, bi) => {
                    const isError = box.severity === 'error';
                    const isActive = activeAnnotationId === box.annotationId;
                    return (
                      <button
                        key={`${box.annotationId}-${bi}`}
                        type="button"
                        onClick={() => {
                          setActiveAnnotationId(box.annotationId);
                          setShowSidebar(true);
                        }}
                        style={{
                          left: `${box.left}px`,
                          top: `${box.top}px`,
                          width: `${box.width}px`,
                          height: `${box.height}px`,
                        }}
                        className={`pointer-events-auto absolute border-b-[3px] transition-all cursor-pointer ${
                          isError
                            ? isActive
                              ? 'border-rose-700 bg-rose-500/25 ring-2 ring-rose-500/70 rounded-xs'
                              : 'border-rose-600 bg-rose-500/15 hover:bg-rose-500/25'
                            : isActive
                            ? 'border-amber-600 bg-amber-400/35 ring-2 ring-amber-500/80 rounded-xs'
                            : 'border-amber-500 bg-amber-300/25 hover:bg-amber-300/40'
                        }`}
                        title={
                          annotations.find((a) => a.id === box.annotationId)?.reason ||
                          'คลิกเพื่อดูเหตุผล'
                        }
                      >
                        {box.isFirstForAnnotation && (
                          <span
                            className={`absolute -top-4 -left-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center shadow-sm ${
                              isError ? 'bg-rose-600' : 'bg-amber-500'
                            }`}
                          >
                            {box.indexNumber}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {isRenderingPage && (
                <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-900/75 text-white text-[11px] font-semibold flex items-center gap-1.5 shadow-sm">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>กำลังวาดหน้า {currentPage}...</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: In-file Red/Yellow Annotations & Reasons Sidebar */}
        {hasAnnotations && showSidebar && (
          <div className="w-full lg:w-[340px] xl:w-[370px] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col max-h-[38vh] lg:max-h-none shrink-0">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <FileSearch className="w-4 h-4 text-[#702d8a] dark:text-purple-400" />
                  <span>จุดที่ตรวจพบในไฟล์</span>
                </div>
                <div className="inline-flex rounded-md bg-slate-100 dark:bg-slate-800 p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSidebarScope('page')}
                    className={`px-2 py-0.5 rounded-xs cursor-pointer ${
                      sidebarScope === 'page'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    หน้า {currentPage} ({pageAnnotations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarScope('all')}
                    className={`px-2 py-0.5 rounded-xs cursor-pointer ${
                      sidebarScope === 'all'
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    ทั้งหมด ({annotations.length})
                  </button>
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-3 text-[10px] font-semibold">
                <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
                  <span>ขีดแดง = ผิด / ไม่ตรง</span>
                </span>
                <span className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                  <span>ขีดเหลือง = ไม่ชัด / ไม่พบ</span>
                </span>
              </div>

              {!pageHasTextLayer && (
                <p className="text-[10px] text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-2.5 py-1.5 leading-snug">
                  ไฟล์หน้านี้เป็นภาพสแกน จึงแสดงข้อความขีดเส้นใต้พร้อมเหตุผลในแผงด้านข้างเทียบกับภาพเอกสารจริง
                </p>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
              {sidebarScope === 'page' && pageAnnotations.length === 0 && (
                <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-xl px-3 py-2">
                  ไม่พบจุดผิดเฉพาะหน้า {currentPage} — กำลังแสดงจุดตรวจทั้งหมดในไฟล์
                </div>
              )}

              {displayedAnnotations.map((ann) => {
                const isError = ann.severity === 'error';
                const isActive = activeAnnotationId === ann.id;
                const isMatchedHere = matchedIdsOnPage.has(ann.id);
                const idxNum = annotationNumberMap.get(ann.id) || 1;
                const targetPageLabel = ann.pageRange
                  ? `หน้า ${ann.pageRange.start}–${ann.pageRange.end}`
                  : ann.pageHint
                  ? `หน้า ${ann.pageHint}`
                  : '';

                return (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => handleSelectAnnotation(ann)}
                    className={`w-full text-left rounded-xl border p-3 space-y-1.5 transition-all cursor-pointer border-l-4 ${
                      isError
                        ? isActive
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-700 border-l-rose-600 ring-1 ring-rose-300'
                          : 'bg-rose-50/45 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/70 border-l-rose-600 hover:bg-rose-50/80'
                        : isActive
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 border-l-amber-500 ring-1 ring-amber-300'
                        : 'bg-amber-50/45 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/70 border-l-amber-500 hover:bg-amber-50/80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full text-[10px] font-extrabold text-white flex items-center justify-center shrink-0 mt-0.5 tabular-nums ${
                            isError ? 'bg-rose-600' : 'bg-amber-500'
                          }`}
                        >
                          {idxNum}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-snug">
                            {ann.title}
                          </div>
                          {targetPageLabel && (
                            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              {targetPageLabel}
                              {ann.sideLabel ? ` · ${ann.sideLabel}` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                          isError
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-500 text-white'
                        }`}
                      >
                        {isError ? (
                          <>
                            <XCircle className="w-2.5 h-2.5" />
                            <span>ผิด</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-2.5 h-2.5" />
                            <span>ไม่ชัด/ไม่พบ</span>
                          </>
                        )}
                      </span>
                    </div>

                    {ann.searchText && ann.searchText.trim() !== '' && (
                      <div className="pl-7 text-[11px] leading-snug">
                        <span
                          className={`underline decoration-2 underline-offset-2 font-semibold px-1 py-0.5 rounded-xs ${
                            isError
                              ? 'decoration-rose-600 bg-rose-100/90 dark:bg-rose-950/70 text-rose-900 dark:text-rose-200'
                              : 'decoration-amber-500 bg-amber-100/90 dark:bg-amber-950/70 text-amber-950 dark:text-amber-200'
                          }`}
                        >
                          {ann.searchText}
                        </span>
                      </div>
                    )}

                    <div className="pl-7 text-[11px] text-slate-700 dark:text-slate-200 leading-relaxed">
                      <span
                        className={`font-bold ${
                          isError
                            ? 'text-rose-700 dark:text-rose-300'
                            : 'text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        {isError ? 'ผิดยังไง: ' : 'เหตุผล: '}
                      </span>
                      <span>{ann.reason}</span>
                    </div>

                    {isMatchedHere && (
                      <div className="pl-7 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                        ✓ ขีดเส้นใต้ตรงตำแหน่งในหน้านี้แล้ว
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
