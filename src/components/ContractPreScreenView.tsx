import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  FileSearch,
  Upload,
  FileText,
  Image as ImageIcon,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Printer,
  ShieldAlert,
  ClipboardList,
  UserCheck,
  Landmark,
  RotateCcw,
  Loader2,
  Info,
  Clock,
  FileWarning,
  Send,
  GitCompareArrows,
  Paperclip,
  FileSignature,
  Stamp,
  ChevronDown,
  BookOpen,
  X,
  Layers,
  Eye,
} from 'lucide-react';
import { ElectricityConsumer } from '../types/contract';
import {
  ApplicantCategory,
  PoaSelection,
  PreScreenFileGroup,
  PreScreenHistoryItem,
  PreScreenReport,
  PreScreenUploadedFile,
  RequestWorkType,
} from '../types/prescreen';
import {
  ATTACHMENT_TYPE_OPTIONS,
  formatPreScreenReportAsText,
} from '../utils/prescreenFormatter';
import { PdfCanvasViewer, PdfAnnotationItem } from './PdfCanvasViewer';

interface BlankContractTemplate {
  id: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  pageCountLabel: string;
  pdfPath: string;
  checklist: { page: string; points: string }[];
}

const PEA_CONTRACT_TEMPLATES: readonly BlankContractTemplate[] = [
  {
    id: 'main_type_3_4_5',
    shortLabel: 'สัญญาหลัก ประเภท 3, 4, 5 (9 หน้า · ศฟ.9-ป.61)',
    title: 'สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้ารายใหญ่ / ประเภทที่ 3, 4, 5 — 9 หน้า)',
    subtitle: 'รหัสแบบฟอร์ม ศฟ.9-ป.61 · ใช้เป็นมาตรฐานอ้างอิงจุดบังคับ ข้อ 1.1 ข้อ 10.1 และหน้าลงนาม',
    pageCountLabel: '9 หน้า',
    pdfPath: '/assets/aistudio/_________________________________3__4__5______________________55f8ff02.pdf',
    checklist: [
      {
        page: 'ทุกหน้า (หน้า 1–9)',
        points: 'ช่อง "คำร้องเลขที่" มุมซ้ายบนต้องกรอกและตรงกันครบทุกหน้า, ครบ 9 หน้า และมี "(ลายมือชื่อ) ผู้ขาย/ผู้ซื้อ" กำกับท้ายหน้า 1–8',
      },
      {
        page: 'หน้า 1 · ส่วนหัว & ฝั่งผู้ขาย',
        points: 'บรรทัด "สัญญาเลขที่ ... ทำที่ ..." หลัง "ทำที่" ต้องระบุ "การไฟฟ้าส่วนภูมิภาค", ผู้มีอำนาจฝั่ง กฟภ. และ "สำนักงานตั้งอยู่เลขที่ 200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร จังหวัดกรุงเทพมหานคร รหัสไปรษณีย์ 10900"',
      },
      {
        page: 'หน้า 1 · ฝั่งผู้ซื้อ',
        points: 'ชื่อคู่สัญญา ("กับ ..."), ผู้มีอำนาจ/ผู้รับมอบอำนาจ ("โดย ...") พร้อมวันที่ POA, อายุ, เลข ปชช./ทะเบียนนิติบุคคล, ช่อง "สาขา สำนักงานใหญ่" และ "สำนักงาน/บ้านเลขที่"',
      },
      {
        page: 'หน้า 1 · ข้อ 1.1',
        points: 'กิโลวัตต์, เครื่องวัด (แอมป์/เฟส), ขนาดหม้อแปลงรวม (เควีเอ.), แรงดัน (โวลต์), ประเภทอัตรา (ใส่ "-" ได้หากประเภทระบุว่า "ไฟสำรอง"), ประเภท (3/4/5 หรือไฟสำรอง), ประเภทกิจการ และที่อยู่ "ณ บ้านเลขที่ ..." ตรงกับเอกสารแนบ',
      },
      {
        page: 'หน้า 2–7 · ข้อ 1.5–9.3',
        points: 'เงื่อนไขมาตรฐาน กฟภ. ต้องครบหน้า ไม่มีขีดฆ่าแก้ไขโดยไม่มีลายเซ็นกำกับ และมีลายเซ็นกำกับท้ายหน้า',
      },
      {
        page: 'หน้า 8 · ข้อ 10.1 หลักประกัน',
        points: 'ประเภทหลักประกัน ("ผู้ซื้อได้นำ ..."), วงเงินตัวเลข และตัวอักษรในวงเล็บตรงกัน และตรงกับหนังสืออนุมัติวงเงิน / LG / ใบเสร็จ',
      },
      {
        page: 'หน้า 9 · ข้อ 14 & หน้าลงนาม (ศฟ.9-ป.61)',
        points: 'ลงชื่อ ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง และตราประทับนิติบุคคล (ถ้ามี)',
      },
    ],
  },
  {
    id: 'main_type_1_2',
    shortLabel: 'สัญญาหลัก ประเภท 1, 2 (6 หน้า)',
    title: 'สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้าประเภทที่ 1 และประเภทที่ 2 — 6 หน้า)',
    subtitle: 'แบบฟอร์มมาตรฐาน 6 หน้า · ใช้เป็นมาตรฐานอ้างอิงจุดบังคับ ข้อ 1.1 ข้อ 9.1 และหน้าลงนาม',
    pageCountLabel: '6 หน้า',
    pdfPath: '/assets/aistudio/_________________________________1__2______________________08713846.pdf',
    checklist: [
      {
        page: 'ทุกหน้า (หน้า 1–6)',
        points: 'ช่อง "คำร้องเลขที่" มุมซ้ายบนต้องกรอกและตรงกันครบทุกหน้า, ครบ 6 หน้า และมี "(ลายมือชื่อ) ผู้ขาย/ผู้ซื้อ" กำกับท้ายหน้า 1–5',
      },
      {
        page: 'หน้า 1 · ส่วนหัว & ฝั่งผู้ขาย',
        points: 'บรรทัด "สัญญาเลขที่ ... ทำที่ ..." หลัง "ทำที่" ระบุ "การไฟฟ้าส่วนภูมิภาค", ผู้มีอำนาจฝั่ง กฟภ. และที่อยู่ กฟภ. แบบแยกช่อง (200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร กรุงเทพมหานคร 10900)',
      },
      {
        page: 'หน้า 1 · ฝั่งผู้ซื้อ',
        points: 'ชื่อคู่สัญญา ("กับ ..."), ผู้มีอำนาจ/ผู้รับมอบอำนาจ ("โดย ...") พร้อมวันที่ POA, อายุ, เลข ปชช./ทะเบียนนิติบุคคล, ช่อง "สาขา" และ "อยู่บ้านเลขที่ ..." (แยกช่องครบถึงรหัสไปรษณีย์)',
      },
      {
        page: 'หน้า 1 · ข้อ 1.1',
        points: 'มิเตอร์หรือเครื่องวัดหน่วยไฟฟ้า ขนาด...แอมป์ ...เฟส ...เควีเอ, ประเภทผู้ใช้ไฟฟ้า (ประเภทที่ 1 หรือ 2) และที่อยู่ "ณ บ้านเลขที่ ..." ตรงกับเอกสารแนบ',
      },
      {
        page: 'หน้า 2–4 · ข้อ 2–8',
        points: 'เงื่อนไขมาตรฐาน กฟภ. ต้องครบหน้า ไม่มีขีดฆ่าแก้ไขโดยไม่มีลายเซ็นกำกับ และมีลายเซ็นกำกับท้ายหน้า',
      },
      {
        page: 'หน้า 5 · ข้อ 9.1 หลักประกัน & ข้อ 10–13',
        points: 'ประเภทหลักประกัน ("ผู้ซื้อได้นำ ..."), วงเงินตัวเลข และตัวอักษรในวงเล็บตรงกัน และตรงกับเอกสารหลักประกัน + ลายเซ็นกำกับท้ายหน้า 5',
      },
      {
        page: 'หน้า 6 · หน้าลงนาม',
        points: 'ลงชื่อ ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง และประทับตราสำคัญ (ถ้ามี)',
      },
    ],
  },
];

interface ContractPreScreenViewProps {
  consumers: ElectricityConsumer[];
  onNotify?: (title: string, message: string, type?: 'success' | 'info' | 'warning' | 'alert') => void;
}

const MAX_TOTAL_FILES = 15;
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
const ACCEPTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(new Error(`ไม่สามารถอ่านไฟล์ ${file.name} ได้`));
    reader.readAsDataURL(file);
  });
}

function renderUnderlinedErrorText(
  fullText: string,
  errorSpan: string | undefined,
  hasError: boolean
): React.ReactNode {
  if (!hasError) {
    return <span>{fullText}</span>;
  }

  const trimmedSpan = (errorSpan || '').trim();
  if (trimmedSpan && fullText.includes(trimmedSpan)) {
    const startIdx = fullText.indexOf(trimmedSpan);
    const before = fullText.slice(0, startIdx);
    const match = fullText.slice(startIdx, startIdx + trimmedSpan.length);
    const after = fullText.slice(startIdx + trimmedSpan.length);

    return (
      <span>
        {before}
        <span className="underline decoration-rose-600 dark:decoration-rose-400 decoration-2 underline-offset-4 bg-rose-100/90 dark:bg-rose-950/70 text-rose-900 dark:text-rose-200 font-bold px-1 py-0.5 rounded-xs">
          {match}
        </span>
        {after}
      </span>
    );
  }

  return (
    <span className="underline decoration-rose-600 dark:decoration-rose-400 decoration-2 underline-offset-4 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200 font-semibold px-1 py-0.5 rounded-xs">
      {fullText}
    </span>
  );
}

export const ContractPreScreenView: React.FC<ContractPreScreenViewProps> = ({
  onNotify,
}) => {
  const [applicantCategory, setApplicantCategory] = useState<ApplicantCategory>('auto');
  const [requestWorkType, setRequestWorkType] = useState<RequestWorkType>('new_contract');
  const [poaSelection, setPoaSelection] = useState<PoaSelection>('auto');

  // แยก 2 กลุ่มไฟล์จริงชัดเจน: (A) ไฟล์สัญญาที่รอลงนาม vs (B) ไฟล์เอกสารแนบประกอบสัญญา
  const [contractFiles, setContractFiles] = useState<PreScreenUploadedFile[]>([]);
  const [attachmentFiles, setAttachmentFiles] = useState<PreScreenUploadedFile[]>([]);

  const [draggingGroup, setDraggingGroup] = useState<PreScreenFileGroup | null>(null);
  const [matrixFilter, setMatrixFilter] = useState<'all' | 'mismatch' | 'missing' | 'match'>('all');
  const [isCriteriaExpanded, setIsCriteriaExpanded] = useState<boolean>(false);
  const [showBlankFormModal, setShowBlankFormModal] = useState<boolean>(false);
  const [activeBlankFormId, setActiveBlankFormId] = useState<string>(PEA_CONTRACT_TEMPLATES[0].id);

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [readingGroup, setReadingGroup] = useState<PreScreenFileGroup | null>(null);
  const [analysisStage, setAnalysisStage] = useState<'sending' | 'uploading' | 'processing' | 'analyzing' | 'generating'>('sending');
  const [analysisStatusText, setAnalysisStatusText] = useState<string>('');
  const [analysisOutputChars, setAnalysisOutputChars] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [report, setReport] = useState<PreScreenReport | null>(null);
  const [checkedAt, setCheckedAt] = useState<string>('');
  const [reportViewMode, setReportViewMode] = useState<'visual' | 'cards'>('visual');
  const [expandedPageIndex, setExpandedPageIndex] = useState<number | null>(null);
  const [previewFileState, setPreviewFileState] = useState<{
    file: PreScreenUploadedFile;
    url: string;
    pageNumber?: number;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<'all' | 'feedback' | null>(null);
  const [history, setHistory] = useState<PreScreenHistoryItem[]>([]);

  const contractInputRef = useRef<HTMLInputElement | null>(null);
  const attachmentInputRef = useRef<HTMLInputElement | null>(null);
  const reportSectionRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previewBlobUrlRef = useRef<string | null>(null);

  const totalUploadedCount = contractFiles.length + attachmentFiles.length;
  const totalUploadedBytes =
    contractFiles.reduce((sum, f) => sum + f.sizeBytes, 0) +
    attachmentFiles.reduce((sum, f) => sum + f.sizeBytes, 0);

  useEffect(() => {
    if (!isAnalyzing) {
      setElapsedSeconds(0);
      return;
    }
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (previewBlobUrlRef.current) {
        URL.revokeObjectURL(previewBlobUrlRef.current);
        previewBlobUrlRef.current = null;
      }
    };
  }, []);

  const closeFilePreview = () => {
    if (previewBlobUrlRef.current) {
      URL.revokeObjectURL(previewBlobUrlRef.current);
      previewBlobUrlRef.current = null;
    }
    setPreviewFileState(null);
  };

  const openFilePreview = (file: PreScreenUploadedFile, pageNumber?: number) => {
    try {
      if (previewBlobUrlRef.current) {
        URL.revokeObjectURL(previewBlobUrlRef.current);
        previewBlobUrlRef.current = null;
      }
      if (file.mimeType.startsWith('image/')) {
        const binary = atob(file.base64Data);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: file.mimeType });
        const url = URL.createObjectURL(blob);
        previewBlobUrlRef.current = url;
        setPreviewFileState({ file, url, pageNumber });
      } else {
        // PDF/text rendered directly without iframe blob URL (works inside sandboxed iframes)
        setPreviewFileState({ file, url: '', pageNumber });
      }
    } catch {
      onNotify?.('ไม่สามารถเปิดดูไฟล์ได้', 'กรุณาตรวจสอบไฟล์ที่อัปโหลดอีกครั้ง', 'warning');
    }
  };

  const extractPageNumber = (text: string): number | undefined => {
    const match = text.match(/หน้า\s*(\d+)/);
    return match ? Number(match[1]) : undefined;
  };

  const extractPageRange = (text: string): { start: number; end: number } | undefined => {
    const rangeMatch = text.match(/หน้า\s*(\d+)\s*[–\-~]\s*(\d+)/);
    if (rangeMatch) {
      return { start: Number(rangeMatch[1]), end: Number(rangeMatch[2]) };
    }
    return undefined;
  };

  const handleFilesSelected = async (
    fileListObj: FileList | null,
    fileGroup: PreScreenFileGroup
  ) => {
    if (!fileListObj || fileListObj.length === 0) return;
    setErrorMessage('');

    const incoming = Array.from(fileListObj);
    const remainingSlots = MAX_TOTAL_FILES - totalUploadedCount;
    if (remainingSlots <= 0) {
      setErrorMessage(`แนบไฟล์รวมทั้งสองกลุ่มได้สูงสุด ${MAX_TOTAL_FILES} ไฟล์ต่อครั้ง`);
      return;
    }

    const validToAdd: PreScreenUploadedFile[] = [];
    const rejectedMessages: string[] = [];

    const inferMimeType = (file: File): string => {
      const direct = file.type.toLowerCase();
      if (direct) return direct;
      const lowerName = file.name.toLowerCase();
      if (lowerName.endsWith('.pdf')) return 'application/pdf';
      if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
      if (lowerName.endsWith('.png')) return 'image/png';
      if (lowerName.endsWith('.webp')) return 'image/webp';
      return '';
    };

    setReadingGroup(fileGroup);
    try {
      for (const file of incoming.slice(0, remainingSlots)) {
        const mimeType = inferMimeType(file);
        if (!ACCEPTED_MIME_TYPES.has(mimeType)) {
          rejectedMessages.push(`${file.name} (รองรับเฉพาะไฟล์ PDF, JPG, PNG, WEBP)`);
          continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          rejectedMessages.push(`${file.name} (ขนาดเกิน 15 MB)`);
          continue;
        }

        try {
          const base64Data = await readFileAsBase64(file);
          validToAdd.push({
            id: `psf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            mimeType,
            sizeBytes: file.size,
            base64Data,
            fileGroup,
            attachmentType: fileGroup === 'attachment' ? ATTACHMENT_TYPE_OPTIONS[0] : undefined,
          });
        } catch (err) {
          rejectedMessages.push(err instanceof Error ? err.message : `${file.name} อ่านไฟล์ไม่สำเร็จ`);
        }
      }
    } finally {
      setReadingGroup(null);
    }

    if (incoming.length > remainingSlots) {
      rejectedMessages.push(`เกินจำนวนสูงสุด ${MAX_TOTAL_FILES} ไฟล์ (ตัดไฟล์ส่วนเกินออก)`);
    }

    if (validToAdd.length > 0) {
      if (fileGroup === 'contract') {
        setContractFiles((prev) => [...prev, ...validToAdd]);
      } else {
        setAttachmentFiles((prev) => [...prev, ...validToAdd]);
      }
    }

    if (rejectedMessages.length > 0) {
      setErrorMessage(`บางไฟล์ไม่สามารถแนบได้: ${rejectedMessages.join(' · ')}`);
    }
  };

  const handleRemoveFile = (id: string, fileGroup: PreScreenFileGroup) => {
    if (fileGroup === 'contract') {
      setContractFiles((prev) => prev.filter((f) => f.id !== id));
    } else {
      setAttachmentFiles((prev) => prev.filter((f) => f.id !== id));
    }
  };

  const handleChangeAttachmentType = (id: string, attachmentType: string) => {
    setAttachmentFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, attachmentType } : f))
    );
  };

  const handleResetAll = () => {
    setApplicantCategory('auto');
    setRequestWorkType('new_contract');
    setPoaSelection('auto');
    setContractFiles([]);
    setAttachmentFiles([]);
    setErrorMessage('');
    setReport(null);
    setCheckedAt('');
    setMatrixFilter('all');
    setIsCriteriaExpanded(false);
  };

  const handleRunPreScreen = async () => {
    if (totalUploadedCount === 0) {
      setErrorMessage(
        'กรุณาแนบไฟล์สัญญาที่รอลงนาม (กลุ่ม A) และไฟล์เอกสารแนบประกอบ (กลุ่ม B) อย่างน้อย 1 ไฟล์ก่อนเริ่มตรวจสอบ'
      );
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    setAnalysisStage('sending');
    setAnalysisStatusText(`กำลังส่งไฟล์ (${formatBytes(totalUploadedBytes)}) เข้าสู่ระบบตรวจสอบ...`);
    setAnalysisOutputChars(0);
    setElapsedSeconds(0);
    setErrorMessage('');
    setMatrixFilter('all');
    setTimeout(() => {
      reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    try {
      const { optimizeFilesForPreScreen } = await import('../utils/pdfOptimizer');
      const combinedFiles = await optimizeFilesForPreScreen(
        [...contractFiles, ...attachmentFiles],
        ATTACHMENT_TYPE_OPTIONS[0],
        (msg) => setAnalysisStatusText(msg),
        controller.signal
      );

      setAnalysisStatusText('กำลังส่งไฟล์เข้าสู่ระบบตรวจสอบ...');

      const response = await fetch('/api/prescreen', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
        body: JSON.stringify({
          applicantCategory,
          requestWorkType,
          poaSelection,
          files: combinedFiles,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      const isStream = contentType.includes('text/event-stream');
      const isJson = contentType.includes('application/json');

      if (!response.ok) {
        const data = isJson ? await response.json().catch(() => ({})) : {};
        if (data?.error) {
          throw new Error(data.error);
        }
        if (response.status === 413) {
          throw new Error(
            `ขนาดไฟล์รวมใหญ่เกินขีดจำกัดที่ระบบรองรับ (${formatBytes(totalUploadedBytes)}) กรุณาลดขนาดไฟล์ PDF หรือแยกตรวจสอบทีละชุด`
          );
        }
        if (response.status === 404 || response.status === 405) {
          throw new Error(
            'หน้าเว็บนี้ยังไม่ได้เชื่อมต่อบริการตรวจสอบเอกสารหลังบ้าน (/api/prescreen) จึงไม่สามารถอัปโหลดไปตรวจได้ กรุณาเปิดใช้งานผ่านลิงก์ระบบหลักที่รองรับเซิร์ฟเวอร์เต็มรูปแบบ'
          );
        }
        if (response.status === 502 || response.status === 503 || response.status === 504) {
          throw new Error(
            'การประมวลผลใช้เวลานานเกินกำหนดหรือบริการหลังบ้านไม่พร้อมชั่วคราว กรุณาลองลดขนาดไฟล์หรือกดตรวจสอบใหม่อีกครั้ง'
          );
        }
        throw new Error('ไม่สามารถดำเนินการตรวจสอบเอกสารได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
      }

      let data: { report?: PreScreenReport; checkedAt?: string } | null = null;

      if (isStream && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processBlock = (rawBlock: string) => {
          const lines = rawBlock.split('\n');
          let eventName = 'message';
          const dataLines: string[] = [];

          for (const line of lines) {
            if (line.startsWith(':') || !line.trim()) continue;
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }

          if (dataLines.length === 0) return;
          let parsed: Record<string, unknown> = {};
          try {
            parsed = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
          } catch {
            return;
          }

          if (eventName === 'progress') {
            const stage = parsed.stage as 'uploading' | 'processing' | 'analyzing' | 'generating' | undefined;
            if (stage) setAnalysisStage(stage);
            if (typeof parsed.message === 'string') setAnalysisStatusText(parsed.message);
            if (typeof parsed.outputChars === 'number') setAnalysisOutputChars(parsed.outputChars);
          } else if (eventName === 'result') {
            data = {
              report: parsed.report as PreScreenReport | undefined,
              checkedAt: typeof parsed.checkedAt === 'string' ? parsed.checkedAt : undefined,
            };
          } else if (eventName === 'error') {
            throw new Error(
              typeof parsed.error === 'string'
                ? parsed.error
                : 'ไม่สามารถดำเนินการตรวจสอบเอกสารได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง'
            );
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() || '';
          for (const block of blocks) {
            processBlock(block);
          }
        }
        if (buffer.trim()) {
          processBlock(buffer);
        }
      } else if (isJson) {
        data = await response.json().catch(() => null);
      } else {
        throw new Error(
          'หน้าเว็บนี้ยังไม่ได้เชื่อมต่อบริการตรวจสอบเอกสารหลังบ้าน (/api/prescreen) กรุณาเปิดใช้งานผ่านลิงก์ระบบหลักที่รองรับเซิร์ฟเวอร์เต็มรูปแบบ'
        );
      }

      if (!data?.report) {
        throw new Error('ระบบไม่สามารถสร้างรายงานผลการตรวจสอบได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
      }

      const nextReport = data.report as PreScreenReport;
      const timestamp = data.checkedAt || new Date().toLocaleString('th-TH');

      setReport(nextReport);
      setCheckedAt(timestamp);
      setIsCriteriaExpanded(false);

      const historyEntry: PreScreenHistoryItem = {
        id: `psh-${Date.now()}`,
        createdAt: timestamp,
        title:
          nextReport.section2_summary.applicantNameAndType &&
          !nextReport.section2_summary.applicantNameAndType.includes('ไม่พบในเอกสาร')
            ? nextReport.section2_summary.applicantNameAndType.slice(0, 60)
            : contractFiles[0]?.name || attachmentFiles[0]?.name || 'การตรวจเทียบสัญญาและเอกสารแนบ',
        contractFileNames: contractFiles.map((f) => f.name),
        attachmentFileNames: attachmentFiles.map((f) => f.name),
        applicantCategory,
        requestWorkType,
        report: nextReport,
      };
      setHistory((prev) => [historyEntry, ...prev.slice(0, 9)]);

      onNotify?.(
        `Pre-screen เสร็จสิ้น: ${nextReport.section1_status.status}`,
        nextReport.section1_status.reason,
        nextReport.section1_status.status === 'ผ่านเบื้องต้น' ? 'success' : 'warning'
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMessage('ยกเลิกการตรวจสอบเอกสารแล้ว');
        return;
      }
      const msg =
        err instanceof TypeError
          ? 'เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ อาจเกิดจากขนาดไฟล์รวมใหญ่เกินไปหรืออินเทอร์เน็ตขาดหาย กรุณาลดขนาดไฟล์แล้วลองใหม่อีกครั้ง'
          : err instanceof Error
          ? err.message
          : 'เกิดข้อผิดพลาดไม่ทราบสาเหตุ';
      setErrorMessage(msg);
      onNotify?.('ไม่สามารถตรวจสอบเอกสารได้', msg, 'alert');
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsAnalyzing(false);
    }
  };

  const handleCancelAnalysis = () => {
    abortControllerRef.current?.abort();
  };

  const handleCopy = async (kind: 'all' | 'feedback') => {
    if (!report) return;
    const text =
      kind === 'all'
        ? formatPreScreenReportAsText(report)
        : report.section5_feedbackMessage;

    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(kind);
      setTimeout(() => setCopiedKey(null), 2000);
      onNotify?.(
        'คัดลอกข้อความสำเร็จ',
        kind === 'all'
          ? 'คัดลอกรายงาน Pre-screen พร้อมตารางตรวจเทียบครบทุกส่วนแล้ว'
          : 'คัดลอกข้อความสำหรับแจ้งกลับผู้ส่งเรื่อง / หน้างานแล้ว',
        'success'
      );
    } catch {
      onNotify?.('ไม่สามารถคัดลอกได้', 'กรุณาเลือกข้อความเพื่อคัดลอกด้วยตนเอง', 'warning');
    }
  };

  const getStatusTheme = (status: PreScreenReport['section1_status']['status']) => {
    if (status === 'ผ่านเบื้องต้น') {
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/40',
        border: 'border-emerald-300 dark:border-emerald-800',
        badge: 'bg-emerald-600 text-white',
        text: 'text-emerald-900 dark:text-emerald-200',
        icon: CheckCircle2,
      };
    }
    if (status === 'ต้องตรวจซ้ำบางจุด') {
      return {
        bg: 'bg-amber-50 dark:bg-amber-950/40',
        border: 'border-amber-300 dark:border-amber-800',
        badge: 'bg-amber-600 text-white',
        text: 'text-amber-950 dark:text-amber-200',
        icon: AlertTriangle,
      };
    }
    return {
      bg: 'bg-rose-50 dark:bg-rose-950/40',
      border: 'border-rose-300 dark:border-rose-800',
      badge: 'bg-rose-600 text-white',
      text: 'text-rose-950 dark:text-rose-200',
      icon: XCircle,
    };
  };

  const getVerdictChipClass = (verdict: string) => {
    if (
      verdict === 'ครบ' ||
      verdict === 'ตรงกัน' ||
      verdict === 'ครบถ้วนสอดคล้อง' ||
      verdict === 'ตรงตามจุดบังคับและครบถ้วน' ||
      verdict === 'สอดคล้องเบื้องต้น ≥80%' ||
      verdict === 'สอดคล้องเบื้องต้น' ||
      verdict === 'ตรงกันและไม่พบจุดแก้ไข' ||
      verdict === 'ตรงตามจุดบังคับ'
    ) {
      return 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800';
    }
    if (
      verdict.includes('ไม่ชัดเจน') ||
      verdict.includes('ไม่พบในเอกสาร') ||
      verdict.includes('ไม่พบหรืออ่านไม่ชัดเจน')
    ) {
      return 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800';
    }
    return 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800';
  };

  const matrixItems = report?.crossCheckMatrix || [];
  const mismatchCount = matrixItems.filter((m) => m.status === 'ไม่ตรงกัน / ต้องตรวจซ้ำ').length;
  const missingMatrixCount = matrixItems.filter((m) => m.status === 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน').length;
  const matchCount = matrixItems.filter((m) => m.status === 'ตรงกัน').length;

  const mismatchItems = matrixItems.filter((m) => m.status === 'ไม่ตรงกัน / ต้องตรวจซ้ำ');
  const missingMatrixItems = matrixItems.filter((m) => m.status === 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน');
  const matchedMatrixItems = matrixItems.filter((m) => m.status === 'ตรงกัน');

  const filteredMatrixItems = matrixItems.filter((item) => {
    if (matrixFilter === 'mismatch') return item.status === 'ไม่ตรงกัน / ต้องตรวจซ้ำ';
    if (matrixFilter === 'missing') return item.status === 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
    if (matrixFilter === 'match') return item.status === 'ตรงกัน';
    return true;
  });

  // จุดไฮไลต์ขีดเส้นใต้สีแดง (ผิด) และสีเหลือง (ไม่ชัด/ไม่พบ) พร้อมเหตุผล สำหรับแสดงตรงในไฟล์จริง
  const { contractAnnotations, attachmentAnnotations } = useMemo(() => {
    const cList: PdfAnnotationItem[] = [];
    const aList: PdfAnnotationItem[] = [];
    if (!report) {
      return { contractAnnotations: cList, attachmentAnnotations: aList };
    }

    // 1. จากผลตรวจรายหน้า (formPageBreakdown) -> ฝั่งสัญญา
    (report.formPageBreakdown || []).forEach((p, idx) => {
      if (p.status === 'ครบถ้วนสอดคล้อง') return;
      const isErr = p.status === 'พบจุดไม่ตรง / ต้องแก้ไข';
      const pageRange = extractPageRange(p.pageRef);
      const pageHint = pageRange ? pageRange.start : extractPageNumber(p.pageRef);
      cList.push({
        id: `page-${idx}`,
        severity: isErr ? 'error' : 'warning',
        title: p.pageRef,
        searchText: p.errorSpan || (isErr ? undefined : ''),
        reason:
          p.detectedCondition ||
          p.extractedFields ||
          (isErr ? 'พบจุดไม่ถูกต้องในหน้านี้' : 'ไม่พบข้อมูลหรืออ่านไม่ชัดเจนในหน้านี้'),
        pageHint,
        pageRange,
        sideLabel: 'สัญญา',
      });
    });

    // 2. จากจุดเทียบข้ามเอกสาร (crossCheckMatrix)
    (report.crossCheckMatrix || []).forEach((row, idx) => {
      if (row.status === 'ตรงกัน') return;
      const isErr = row.status === 'ไม่ตรงกัน / ต้องตรวจซ้ำ';
      const pageRange = extractPageRange(row.conditionName);
      const pageHint = pageRange ? pageRange.start : extractPageNumber(row.conditionName);
      const reason =
        row.detectedCondition ||
        (isErr ? 'ข้อมูลไม่ตรงตามเงื่อนไขหรือเอกสารอ้างอิง' : 'ไม่พบข้อมูลหรืออ่านไม่ชัดเจนในเอกสาร');

      if (!isErr) {
        // ไม่ชัด/ไม่พบ -> เหลืองทั้งฝั่งที่เกี่ยวข้อง
        cList.push({
          id: `mx-c-warn-${idx}`,
          severity: 'warning',
          title: row.conditionName,
          searchText: row.contractErrorSpan || undefined,
          reason,
          pageHint,
          pageRange,
          sideLabel: 'สัญญา',
        });
        aList.push({
          id: `mx-a-warn-${idx}`,
          severity: 'warning',
          title: row.conditionName,
          searchText: row.attachmentErrorSpan || undefined,
          reason,
          sideLabel: 'เอกสารแนบ',
        });
        return;
      }

      // ผิด / ไม่ตรงกัน -> แดงเฉพาะฝั่งที่มีปัญหา (หรือทั้งสองฝั่ง)
      const inContract =
        row.errorSide === 'contract' || row.errorSide === 'both' || row.errorSide === 'none';
      const inAttachment = row.errorSide === 'attachment' || row.errorSide === 'both';

      if (inContract) {
        cList.push({
          id: `mx-c-err-${idx}`,
          severity: 'error',
          title: row.conditionName,
          searchText: row.contractErrorSpan || row.contractValue,
          reason,
          pageHint,
          pageRange,
          sideLabel: 'สัญญา',
        });
      }
      if (inAttachment) {
        aList.push({
          id: `mx-a-err-${idx}`,
          severity: 'error',
          title: row.conditionName,
          searchText: row.attachmentErrorSpan || row.attachmentValue,
          reason,
          sideLabel: 'เอกสารแนบ',
        });
      }
    });

    // 3. จากผลตรวจอากรแสตมป์ -> ฝั่งเอกสารแนบ (POA)
    if (report.stampDutyCheck && report.stampDutyCheck.status !== 'สอดคล้องเบื้องต้น') {
      const isErr = report.stampDutyCheck.status === 'ต้องตรวจซ้ำ';
      aList.push({
        id: 'stamp-duty',
        severity: isErr ? 'error' : 'warning',
        title: 'อากรแสตมป์ในหนังสือมอบอำนาจ (POA)',
        searchText: report.stampDutyCheck.detectedErrorSpan || report.stampDutyCheck.detectedStampInfo,
        reason:
          report.stampDutyCheck.detectedCondition ||
          report.stampDutyCheck.requiredAmountNote ||
          'กรุณาตรวจสอบดวงอากรแสตมป์จากต้นฉบับ',
        sideLabel: 'หนังสือมอบอำนาจ',
      });
    }

    return { contractAnnotations: cList, attachmentAnnotations: aList };
  }, [report]);

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-purple-100 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#702d8a] to-purple-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <FileSearch className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                ผู้ช่วย Pre-screen เอกสารสัญญาซื้อขายไฟฟ้าเบื้องต้น
              </h1>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                รองรับแบบฟอร์มสัญญา กฟภ. ประเภท 1–5
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              ตรวจเทียบทุกเงื่อนไขตามแบบฟอร์มสัญญาซื้อขายไฟฟ้าฉบับจริง (ประเภท 3–5 ฉบับ 9 หน้า และ ประเภท 1–2 ฉบับ 6 หน้า) กับเอกสารแนบประกอบ พร้อมขีดเส้นใต้สีแดงจุดที่ไม่ถูกต้องก่อนเสนอลงนาม
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-center flex-wrap">
          <button
            type="button"
            onClick={() => setShowBlankFormModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#702d8a] dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/60 border border-purple-200 dark:border-purple-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>คลังแบบฟอร์มสัญญาเปล่า ({PEA_CONTRACT_TEMPLATES.length} แบบ)</span>
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>ล้างข้อมูล</span>
          </button>
        </div>
      </div>

      {/* Main Full-Width Workspace: Step 1 & Step 2 Prominent */}
      <div className="space-y-5">
        {/* STEP 1: กำหนดบริบทคำร้องและประเภทผู้ขอใช้ไฟ (Full Width) */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#702d8a] text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                1
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  กำหนดบริบทคำร้องและประเภทผู้ขอใช้ไฟ
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  เลือกข้อมูลเบื้องต้นของคำร้อง หรือปล่อยให้ระบบจำแนกจากไฟล์เอกสารจริงโดยอัตโนมัติ
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 tabular-nums">
              แนบรวม {totalUploadedCount}/{MAX_TOTAL_FILES} ไฟล์
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ประเภทผู้ขอใช้ไฟฟ้า
              </label>
              <select
                value={applicantCategory}
                onChange={(e) => setApplicantCategory(e.target.value as ApplicantCategory)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="auto">ให้ระบบระบุจากเอกสาร</option>
                <option value="individual">บุคคลธรรมดา</option>
                <option value="juristic">นิติบุคคล (บริษัท/หจก.)</option>
                <option value="condominium">นิติบุคคลอาคารชุด</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                ลักษณะงาน / คำร้อง
              </label>
              <select
                value={requestWorkType}
                onChange={(e) => setRequestWorkType(e.target.value as RequestWorkType)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="new_contract">ขอใช้ไฟฟ้ารายใหม่ / สัญญาหลัก</option>
                <option value="increase_transformer">ขอเพิ่มขนาดหม้อแปลง</option>
                <option value="transfer_name">โอนเปลี่ยนชื่อ</option>
                <option value="amendment">แก้ไข / บันทึกแนบท้ายสัญญา</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                การมอบอำนาจ (POA)
              </label>
              <select
                value={poaSelection}
                onChange={(e) => setPoaSelection(e.target.value as PoaSelection)}
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500"
              >
                <option value="auto">ตรวจสอบตามเอกสารที่แนบ</option>
                <option value="yes">มีการมอบอำนาจ</option>
                <option value="no">ไม่มีการมอบอำนาจ</option>
              </select>
            </div>
          </div>
        </section>

        {/* STEP 2: แนบไฟล์สัญญาที่รอลงนาม (กลุ่ม A) และเอกสารแนบประกอบ (กลุ่ม B) — Full Width Side-by-Side */}
        <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#702d8a] text-white font-mono font-bold text-sm flex items-center justify-center shrink-0 shadow-xs">
                2
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  แนบไฟล์สัญญาและเอกสารแนบประกอบเพื่อตรวจเทียบ
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  อัปโหลดไฟล์จริง (PDF, JPG, PNG, WEBP) แยกกลุ่ม A และกลุ่ม B เพื่อตรวจเทียบข้ามเอกสารและขีดเส้นใต้สีแดงจุดที่ผิดเงื่อนไข
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono font-semibold tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                กลุ่ม A: {contractFiles.length} ไฟล์
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
                กลุ่ม B: {attachmentFiles.length} ไฟล์
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Group A — ไฟล์สัญญาซื้อขายไฟฟ้าที่รอลงนาม */}
            <div className="rounded-2xl border-2 border-purple-200/80 dark:border-purple-900/70 bg-purple-50/20 dark:bg-slate-900/60 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-purple-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 flex items-center justify-center shrink-0">
                    <FileSignature className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      กลุ่ม A · ไฟล์สัญญาที่รอลงนาม
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      สัญญาหลัก (ประเภท 3–5 ฉบับ 9 หน้า หรือ ประเภท 1–2 ฉบับ 6 หน้า) หรือบันทึกแนบท้าย
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-purple-800 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/60 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800 tabular-nums shrink-0">
                  {contractFiles.length} ไฟล์
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingGroup('contract');
                }}
                onDragLeave={() => setDraggingGroup(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingGroup(null);
                  void handleFilesSelected(e.dataTransfer.files, 'contract');
                }}
                onClick={() => contractInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl px-5 py-8 text-center transition-colors cursor-pointer flex flex-col items-center justify-center ${
                  draggingGroup === 'contract'
                    ? 'border-[#702d8a] bg-purple-50/90 dark:bg-purple-950/40'
                    : 'border-purple-300/80 dark:border-purple-800/70 hover:border-[#702d8a] bg-white/80 dark:bg-slate-800/40'
                }`}
              >
                <input
                  ref={contractInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files, 'contract');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-xl bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 flex items-center justify-center mb-2.5">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-purple-900 dark:text-purple-200">
                  คลิกเลือกไฟล์ หรือลากไฟล์สัญญาที่รอลงนามมาวางที่นี่
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  รองรับไฟล์ PDF, JPG, PNG, WEBP (สูงสุด 15 MB/ไฟล์)
                </p>
              </div>

              {contractFiles.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {contractFiles.map((file) => {
                    const isImg = file.mimeType.startsWith('image/');
                    return (
                      <div
                        key={file.id}
                        className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70 text-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isImg ? (
                            <ImageIcon className="w-4 h-4 text-purple-700 dark:text-purple-400 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-[#702d8a] dark:text-purple-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate" title={file.name}>
                              {file.name}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              สัญญาที่รอลงนาม · {formatBytes(file.sizeBytes)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveFile(file.id, 'contract')}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer shrink-0"
                          title="ลบไฟล์สัญญา"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Group B — เอกสารแนบประกอบสัญญา */}
            <div className="rounded-2xl border-2 border-sky-200/80 dark:border-sky-900/70 bg-sky-50/20 dark:bg-slate-900/60 p-4 sm:p-5 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2 border-b border-sky-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
                    <Paperclip className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      กลุ่ม B · ไฟล์เอกสารแนบประกอบสัญญา
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      หนังสือรับรอง บัตร ปชช. ทะเบียนบ้าน POA หลักประกัน ประกาศละเมิดฯ
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded border border-sky-200 dark:border-sky-800 tabular-nums shrink-0">
                  {attachmentFiles.length} ไฟล์
                </span>
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDraggingGroup('attachment');
                }}
                onDragLeave={() => setDraggingGroup(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDraggingGroup(null);
                  void handleFilesSelected(e.dataTransfer.files, 'attachment');
                }}
                onClick={() => attachmentInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl px-5 py-8 text-center transition-colors cursor-pointer flex flex-col items-center justify-center ${
                  draggingGroup === 'attachment'
                    ? 'border-sky-600 bg-sky-50/90 dark:bg-sky-950/40'
                    : 'border-sky-300/80 dark:border-sky-800/70 hover:border-sky-600 bg-white/80 dark:bg-slate-800/40'
                }`}
              >
                <input
                  ref={attachmentInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files, 'attachment');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <div className="w-11 h-11 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center mb-2.5">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-sm font-bold text-sky-900 dark:text-sky-200">
                  คลิกเลือกไฟล์ หรือลากไฟล์เอกสารแนบทั้งหมดมาวางที่นี่
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  รองรับไฟล์ PDF, JPG, PNG, WEBP (เลือกได้หลายไฟล์พร้อมกัน สูงสุด 15 MB/ไฟล์)
                </p>
              </div>

              {attachmentFiles.length > 0 && (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {attachmentFiles.map((file) => {
                    const isImg = file.mimeType.startsWith('image/');
                    return (
                      <div
                        key={file.id}
                        className="p-2.5 rounded-xl bg-white dark:bg-sky-950/20 border border-sky-200 dark:border-sky-800/70 text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {isImg ? (
                              <ImageIcon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                            ) : (
                              <FileText className="w-4 h-4 text-sky-700 dark:text-sky-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-slate-900 dark:text-slate-100 truncate" title={file.name}>
                                {file.name}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                {formatBytes(file.sizeBytes)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(file.id, 'attachment')}
                            className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg transition-colors cursor-pointer shrink-0"
                            title="ลบเอกสารแนบนี้"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <select
                          value={file.attachmentType || ATTACHMENT_TYPE_OPTIONS[0]}
                          onChange={(e) => handleChangeAttachmentType(file.id, e.target.value)}
                          className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                        >
                          {ATTACHMENT_TYPE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              ประเภทเอกสาร: {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs sm:text-sm text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {readingGroup
                ? `กำลังโหลดไฟล์เข้าสู่กลุ่ม ${readingGroup === 'contract' ? 'A' : 'B'}...`
                : totalUploadedCount === 0
                ? 'แนบไฟล์สัญญา (กลุ่ม A) และเอกสารประกอบ (กลุ่ม B) อย่างน้อย 1 ไฟล์เพื่อเริ่มตรวจสอบ'
                : `พร้อมตรวจสอบทั้งหมด ${totalUploadedCount} ไฟล์ (สัญญา ${contractFiles.length} ไฟล์ · เอกสารแนบ ${attachmentFiles.length} ไฟล์ · รวม ${formatBytes(totalUploadedBytes)})`}
            </p>
            <button
              type="button"
              onClick={handleRunPreScreen}
              disabled={isAnalyzing || readingGroup !== null || totalUploadedCount === 0}
              className="w-full sm:w-auto sm:min-w-[340px] py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-[#702d8a] to-purple-700 hover:from-purple-800 hover:to-purple-900 disabled:from-slate-300 disabled:to-slate-400 dark:disabled:from-slate-700 dark:disabled:to-slate-700 shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังตรวจสอบ... ({elapsedSeconds} วินาที)</span>
                </>
              ) : readingGroup ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>กำลังโหลดไฟล์...</span>
                </>
              ) : (
                <>
                  <GitCompareArrows className="w-4 h-4" />
                  <span>เริ่มตรวจเทียบทุกเงื่อนไข (สัญญา vs เอกสารแนบ)</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* REPORT SECTION (Full Width — appears when analyzing or report is ready) */}
        <div ref={reportSectionRef} className="scroll-mt-4">
          {isAnalyzing ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-purple-200 dark:border-slate-800 shadow-xs p-8 sm:p-10 text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-[#702d8a] dark:text-purple-300 flex items-center justify-center mx-auto">
                <Loader2 className="w-7 h-7 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {analysisStatusText || 'กำลังตรวจเทียบทุกเงื่อนไขจากไฟล์เอกสารจริง...'}
                </h3>
                <p className="text-xs font-mono text-purple-700 dark:text-purple-300 tabular-nums">
                  เวลาที่ใช้: {elapsedSeconds} วินาที
                  {analysisOutputChars > 0
                    ? ` · สร้างรายงานแล้ว ${analysisOutputChars.toLocaleString('th-TH')} ตัวอักษร`
                    : ` · ขนาดไฟล์รวม ${formatBytes(totalUploadedBytes)}`}
                </p>
              </div>

              {/* Real-stage Progress Bar */}
              <div className="max-w-xl mx-auto space-y-2">
                <div className="h-2 w-full rounded-full bg-purple-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#702d8a] to-purple-500 transition-all duration-500"
                    style={{
                      width:
                        analysisStage === 'sending'
                          ? '15%'
                          : analysisStage === 'uploading'
                          ? '35%'
                          : analysisStage === 'processing'
                          ? '52%'
                          : analysisStage === 'analyzing'
                          ? '72%'
                          : '92%',
                    }}
                  />
                </div>
                <div className="grid grid-cols-4 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                  <span className={analysisStage === 'sending' ? 'text-[#702d8a] dark:text-purple-300' : ''}>
                    1. ส่งไฟล์
                  </span>
                  <span className={analysisStage === 'uploading' || analysisStage === 'processing' ? 'text-[#702d8a] dark:text-purple-300' : ''}>
                    2. เตรียมหน้า PDF
                  </span>
                  <span className={analysisStage === 'analyzing' ? 'text-[#702d8a] dark:text-purple-300' : ''}>
                    3. ตรวจเทียบเงื่อนไข
                  </span>
                  <span className={analysisStage === 'generating' ? 'text-[#702d8a] dark:text-purple-300' : ''}>
                    4. สรุปรายงาน
                  </span>
                </div>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={handleCancelAnalysis}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>ยกเลิกการตรวจสอบ</span>
                </button>
              </div>
            </div>
          ) : report ? (
            /* Structured Report with Red-Underlined Cross-Check Matrix + All 5 Sections */
            <div className="space-y-4">
              {/* Report Action Toolbar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">ผลการตรวจ Pre-screen</span>
                  {checkedAt && (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                      · {checkedAt}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs flex-wrap">
                    <button
                      type="button"
                      onClick={() => setReportViewMode('visual')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        reportViewMode === 'visual'
                          ? 'bg-[#702d8a] text-white shadow-2xs'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      สรุปอ่านง่าย
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportViewMode('cards')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        reportViewMode === 'cards'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      รายละเอียดครบ 5 ส่วน
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopy('all')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-purple-50 dark:bg-purple-950/50 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedKey === 'all' ? 'คัดลอกแล้ว' : 'คัดลอกรายงานทั้งหมด'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>พิมพ์</span>
                  </button>
                </div>
              </div>

              {reportViewMode === 'visual' ? (
                <div className="space-y-4">
                  {/* 1. หน้าสัญญาที่ตรวจสอบ (คลิกแต่ละหน้าเพื่อดูจุดผิดและเปิดไฟล์จริง) */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#702d8a] dark:text-purple-400 shrink-0" />
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            หน้าสัญญาที่ตรวจสอบ (คลิกแต่ละหน้าเพื่อดูจุดผิดและเปิดไฟล์จริง)
                          </h3>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="inline-flex items-center gap-1">
                            <span className="w-3 h-0.5 bg-rose-600 rounded-full" />
                            <span>ขีดเส้นใต้สีแดง = ผิด / ไม่ตรง (พร้อมเหตุผลในไฟล์)</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <span className="w-3 h-0.5 bg-amber-500 rounded-full" />
                            <span>ขีดเส้นใต้สีเหลือง = ไม่ชัด / ไม่พบ (พร้อมเหตุผลในไฟล์)</span>
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        {contractFiles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openFilePreview(contractFiles[0], 1)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[#702d8a] text-white hover:bg-purple-800 cursor-pointer whitespace-nowrap shadow-2xs"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>เปิดไฟล์สัญญาจริง ({contractAnnotations.length} จุดตรวจ)</span>
                          </button>
                        )}
                        {attachmentFiles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => openFilePreview(attachmentFiles[0], 1)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 cursor-pointer whitespace-nowrap"
                          >
                            <Paperclip className="w-3.5 h-3.5" />
                            <span>เปิดเอกสารแนบ ({attachmentAnnotations.length} จุดตรวจ)</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Mini Document Sheet Grid */}
                    {report.formPageBreakdown && report.formPageBreakdown.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        {report.formPageBreakdown.map((page, idx) => {
                          const isPageErr = page.status === 'พบจุดไม่ตรง / ต้องแก้ไข';
                          const isPageMissing = page.status === 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
                          const isSelected = expandedPageIndex === idx;
                          const pageNum = extractPageNumber(page.pageRef);

                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setExpandedPageIndex(isSelected ? null : idx)}
                              className={`text-left rounded-xl border-2 p-3 transition-all cursor-pointer flex flex-col justify-between min-h-[120px] ${
                                isSelected
                                  ? 'ring-2 ring-[#702d8a] ring-offset-1 dark:ring-offset-slate-900'
                                  : ''
                              } ${
                                isPageErr
                                  ? 'bg-rose-50/85 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800 hover:border-rose-500'
                                  : isPageMissing
                                  ? 'bg-amber-50/85 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800 hover:border-amber-500'
                                  : 'bg-emerald-50/55 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-900/70 hover:border-emerald-400'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2 w-full">
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                                    isPageErr
                                      ? 'bg-rose-600 text-white'
                                      : isPageMissing
                                      ? 'bg-amber-500 text-white'
                                      : 'bg-emerald-600 text-white'
                                  }`}
                                >
                                  {pageNum ? `หน้า ${pageNum}` : `ส่วน ${idx + 1}`}
                                </span>
                                {isPageErr ? (
                                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
                                ) : isPageMissing ? (
                                  <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                                ) : (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                              </div>

                              <div className="my-2 space-y-1 opacity-55">
                                <div className="h-1 w-4/5 rounded-full bg-slate-400 dark:bg-slate-500" />
                                <div
                                  className={`h-1 w-3/5 rounded-full ${
                                    isPageErr
                                      ? 'bg-rose-500'
                                      : isPageMissing
                                      ? 'bg-amber-500'
                                      : 'bg-slate-300 dark:bg-slate-600'
                                  }`}
                                />
                                <div className="h-1 w-2/3 rounded-full bg-slate-300 dark:bg-slate-600" />
                              </div>

                              <div className="space-y-0.5">
                                <div className="text-[11px] font-bold text-slate-900 dark:text-white leading-tight line-clamp-2">
                                  {page.pageRef}
                                </div>
                                <div
                                  className={`text-[10px] font-semibold ${
                                    isPageErr
                                      ? 'text-rose-700 dark:text-rose-300'
                                      : isPageMissing
                                      ? 'text-amber-800 dark:text-amber-300'
                                      : 'text-emerald-700 dark:text-emerald-300'
                                  }`}
                                >
                                  {isPageErr
                                    ? '✗ ผิด / ต้องแก้ไข'
                                    : isPageMissing
                                    ? '! ไม่ชัด / ไม่พบ'
                                    : '✓ ครบถ้วนถูกต้อง'}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ไม่พบข้อมูลแบ่งรายหน้า สามารถกดปุ่ม “เปิดไฟล์สัญญาจริง” ด้านบนเพื่อตรวจดูเอกสารพร้อมจุดไฮไลต์ได้ทันที
                      </p>
                    )}

                    {/* Expanded Selected Page Detail Panel */}
                    {expandedPageIndex !== null && report.formPageBreakdown[expandedPageIndex] && (() => {
                      const page = report.formPageBreakdown[expandedPageIndex];
                      const isPageErr = page.status === 'พบจุดไม่ตรง / ต้องแก้ไข';
                      const isPageMissing = page.status === 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
                      const pageNum = extractPageNumber(page.pageRef);

                      return (
                        <div
                          className={`rounded-xl border-2 p-4 text-xs space-y-2.5 ${
                            isPageErr
                              ? 'bg-rose-50/60 dark:bg-rose-950/25 border-rose-300 dark:border-rose-800'
                              : isPageMissing
                              ? 'bg-amber-50/60 dark:bg-amber-950/25 border-amber-300 dark:border-amber-800'
                              : 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold text-slate-900 dark:text-white text-sm">
                              {page.pageRef}
                            </div>
                            <div className="flex items-center gap-2">
                              {contractFiles.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => openFilePreview(contractFiles[0], pageNum)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#702d8a] text-white text-[11px] font-semibold hover:bg-purple-800 cursor-pointer whitespace-nowrap"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>เปิดไฟล์จริง{pageNum ? ` หน้า ${pageNum}` : ''} (ขีดเส้นใต้ในไฟล์)</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setExpandedPageIndex(null)}
                                className="p-1 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-700 cursor-pointer"
                                aria-label="ปิดรายละเอียดหน้านี้"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="leading-relaxed text-slate-800 dark:text-slate-200 bg-white/95 dark:bg-slate-900/85 rounded-lg p-3 border border-slate-200/80 dark:border-slate-700">
                            <span className="font-bold text-slate-500 dark:text-slate-400 block mb-1 text-[11px]">
                              ข้อความที่ตรวจพบในหน้านี้:
                            </span>
                            {isPageErr ? (
                              renderUnderlinedErrorText(page.extractedFields, page.errorSpan, true)
                            ) : isPageMissing ? (
                              <span className="underline decoration-amber-500 decoration-2 underline-offset-4 bg-amber-100/80 dark:bg-amber-950/60 text-amber-950 dark:text-amber-200 font-semibold px-1 py-0.5 rounded-xs">
                                {page.extractedFields}
                              </span>
                            ) : (
                              <span>{page.extractedFields}</span>
                            )}
                          </div>

                          {page.detectedCondition && (
                            <div
                              className={`px-3 py-2 rounded-lg flex items-start gap-2 border ${
                                isPageErr
                                  ? 'bg-rose-100/70 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                                  : isPageMissing
                                  ? 'bg-amber-100/70 dark:bg-amber-950/50 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                                  : 'bg-white/80 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {isPageErr ? (
                                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              ) : isPageMissing ? (
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                              )}
                              <span>
                                <strong>{isPageErr ? 'ผิดยังไง: ' : isPageMissing ? 'เหตุผล: ' : 'สรุป: '}</strong>
                                {page.detectedCondition}
                              </span>
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                            <div className="px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/75 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                              <strong>คำร้องเลขที่:</strong> {page.requestNumberCheck}
                            </div>
                            <div className="px-2.5 py-1.5 rounded-lg bg-white/85 dark:bg-slate-900/75 border border-slate-200/70 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                              <strong>ลายเซ็นกำกับ:</strong> {page.signatureLineCheck}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* 2. รายการที่ตรวจแล้วถูกต้อง / ตรงกัน */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200/90 dark:border-emerald-900/60 shadow-xs p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-emerald-100 dark:border-emerald-900/50 pb-2.5">
                      <h3 className="text-sm font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span>รายการที่ตรวจแล้วถูกต้อง / ตรงกัน</span>
                      </h3>
                      <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {matchedMatrixItems.length} รายการ
                      </span>
                    </div>

                    {matchedMatrixItems.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ยังไม่มีรายการที่ยืนยันว่าตรงกันครบถ้วน
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {matchedMatrixItems.map((row, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 text-xs space-y-1"
                          >
                            <div className="flex items-start gap-2 font-bold text-emerald-900 dark:text-emerald-200">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{row.conditionName}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 dark:text-slate-300 pl-5 leading-snug">
                              {row.contractValue}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3. สิ่งที่ต้องแก้ไข / ตรวจซ้ำก่อนลงนาม */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200/90 dark:border-rose-900/60 shadow-xs p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 border-b border-rose-100 dark:border-rose-900/50 pb-2.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FileWarning className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        <span>สิ่งที่ต้องแก้ไข / ตรวจซ้ำก่อนลงนาม</span>
                      </h3>
                      <span className="text-xs font-mono font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                        {report.section4_officerReviewList.length} รายการ
                      </span>
                    </div>

                    {report.section4_officerReviewList.length === 0 ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/70 rounded-xl p-3">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>ไม่พบจุดผิดปกติเพิ่มเติม นอกเหนือจากการตรวจยืนยันเอกสารต้นฉบับจริง</span>
                      </div>
                    ) : (
                      <ol className="space-y-2.5 text-xs">
                        {report.section4_officerReviewList.map((item, idx) => {
                          const pageNum = extractPageNumber(item.foundAt);
                          const isAttachmentRef =
                            item.foundAt.includes('หนังสือมอบอำนาจ') ||
                            item.foundAt.includes('POA') ||
                            item.foundAt.includes('อากรแสตมป์') ||
                            item.foundAt.includes('เอกสารแนบ') ||
                            item.foundAt.includes('หนังสือรับรอง');
                          const targetFile =
                            isAttachmentRef && attachmentFiles.length > 0
                              ? attachmentFiles[0]
                              : contractFiles[0] || attachmentFiles[0];

                          return (
                            <li
                              key={idx}
                              className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 p-3.5 rounded-xl bg-rose-50/35 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/60"
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-rose-600 text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                  {idx + 1}
                                </span>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-bold text-slate-900 dark:text-white">
                                      {item.issueTitle}
                                    </span>
                                    <span
                                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                        item.priority === 'สูง'
                                          ? 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                                          : item.priority === 'กลาง'
                                          ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                                          : 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                                      }`}
                                    >
                                      {item.priority}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    <strong className="text-slate-700 dark:text-slate-300">พบที่:</strong> {item.foundAt}
                                  </div>
                                  <div className="text-slate-800 dark:text-slate-200 leading-snug">
                                    <strong className="text-rose-700 dark:text-rose-400">สิ่งที่ต้องแก้ / ตรวจ:</strong>{' '}
                                    {item.actionRequired}
                                  </div>
                                </div>
                              </div>

                              {targetFile && (
                                <button
                                  type="button"
                                  onClick={() => openFilePreview(targetFile, pageNum || 1)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 text-[#702d8a] dark:text-purple-300 border border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap self-start shrink-0"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>เปิดดูในไฟล์{pageNum ? ` หน้า ${pageNum}` : ''}</span>
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    )}
                  </div>
                </div>
              ) : (
                <>
                  {/* SECTION 1: สถานะ Pre-screen */}
                  {(() => {
                    const theme = getStatusTheme(report.section1_status.status);
                    const StatusIcon = theme.icon;
                    return (
                      <div className={`rounded-2xl border-2 p-5 shadow-xs ${theme.bg} ${theme.border}`}>
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                            ส่วนที่ 1 · สถานะ Pre-screen
                          </h3>
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold self-start sm:self-auto ${theme.badge}`}>
                            <StatusIcon className="w-4 h-4" />
                            <span>[{report.section1_status.status}]</span>
                          </span>
                        </div>
                        <p className={`text-sm font-semibold leading-relaxed ${theme.text}`}>
                          {report.section1_status.reason}
                        </p>
                      </div>
                    );
                  })()}

                  {/* CROSS-CHECK MATRIX: ตารางตรวจเทียบทุกเงื่อนไขพร้อมขีดเส้นใต้สีแดงและระบุเงื่อนไขที่ตรวจพบ */}
                  {matrixItems.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-purple-200/80 dark:border-purple-900/60 shadow-xs p-5 space-y-3.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <GitCompareArrows className="w-4 h-4 text-[#702d8a] dark:text-purple-400 shrink-0" />
                            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                              ตารางตรวจเทียบทุกเงื่อนไข: ไฟล์สัญญาที่รอลงนาม vs เอกสารแนบประกอบ
                            </h3>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            ข้อความที่{' '}
                            <span className="underline decoration-rose-600 decoration-2 underline-offset-2 text-rose-700 dark:text-rose-300 font-semibold">
                              ขีดเส้นใต้สีแดง
                            </span>{' '}
                            คือจุดที่พบว่าไม่ถูกต้อง ไม่สอดคล้อง หรือขัดเงื่อนไข
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                          <button
                            type="button"
                            onClick={() => setMatrixFilter('all')}
                            className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer whitespace-nowrap ${
                              matrixFilter === 'all'
                                ? 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            ทั้งหมด ({matrixItems.length})
                          </button>
                          <button
                            type="button"
                            onClick={() => setMatrixFilter('mismatch')}
                            className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer whitespace-nowrap ${
                              matrixFilter === 'mismatch'
                                ? 'bg-rose-600 text-white border-rose-600'
                                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                            }`}
                          >
                            ไม่ตรงกัน/ผิดเงื่อนไข ({mismatchCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setMatrixFilter('missing')}
                            className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer whitespace-nowrap ${
                              matrixFilter === 'missing'
                                ? 'bg-amber-600 text-white border-amber-600'
                                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            ไม่พบ/ไม่ชัด ({missingMatrixCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setMatrixFilter('match')}
                            className={`px-2 py-0.5 rounded-md border font-semibold cursor-pointer whitespace-nowrap ${
                              matrixFilter === 'match'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                            }`}
                          >
                            ตรงกัน ({matchCount})
                          </button>
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                              <th className="py-2.5 px-3 font-bold min-w-[155px]">เงื่อนไขที่ตรวจเทียบ</th>
                              <th className="py-2.5 px-3 font-bold min-w-[190px] text-purple-900 dark:text-purple-300">
                                ไฟล์สัญญาที่รอลงนาม (กลุ่ม A)
                              </th>
                              <th className="py-2.5 px-3 font-bold min-w-[190px] text-sky-900 dark:text-sky-300">
                                เอกสารแนบประกอบ (กลุ่ม B)
                              </th>
                              <th className="py-2.5 px-3 font-bold whitespace-nowrap">ผลการเทียบ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {filteredMatrixItems.length === 0 ? (
                              <tr>
                                <td colSpan={4} className="py-6 text-center text-slate-400">
                                  ไม่มีรายการในตัวกรองที่เลือก
                                </td>
                              </tr>
                            ) : (
                              filteredMatrixItems.map((row, idx) => {
                                const isMismatch = row.status === 'ไม่ตรงกัน / ต้องตรวจซ้ำ';
                                const isContractError =
                                  row.errorSide === 'contract' ||
                                  row.errorSide === 'both' ||
                                  (isMismatch && row.errorSide === 'none');
                                const isAttachmentError =
                                  row.errorSide === 'attachment' || row.errorSide === 'both';

                                return (
                                  <React.Fragment key={idx}>
                                    <tr
                                      className={
                                        isMismatch
                                          ? 'bg-rose-50/40 dark:bg-rose-950/15'
                                          : ''
                                      }
                                    >
                                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white align-top">
                                        {row.conditionName}
                                      </td>

                                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300 align-top leading-relaxed space-y-1">
                                        <div>
                                          {renderUnderlinedErrorText(
                                            row.contractValue,
                                            row.contractErrorSpan,
                                            isContractError
                                          )}
                                        </div>
                                        {isContractError && (
                                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                            <AlertTriangle className="w-3 h-3 shrink-0" />
                                            <span>พบจุดไม่ถูกต้องในสัญญา</span>
                                          </div>
                                        )}
                                      </td>

                                      <td className="py-3 px-3 text-slate-700 dark:text-slate-300 align-top leading-relaxed space-y-1">
                                        <div>
                                          {renderUnderlinedErrorText(
                                            row.attachmentValue,
                                            row.attachmentErrorSpan,
                                            isAttachmentError
                                          )}
                                        </div>
                                        {isAttachmentError && (
                                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                            <AlertTriangle className="w-3 h-3 shrink-0" />
                                            <span>พบจุดไม่ถูกต้องในเอกสารแนบ</span>
                                          </div>
                                        )}
                                      </td>

                                      <td className="py-3 px-3 align-top whitespace-nowrap">
                                        <span
                                          className={`inline-block px-2 py-0.5 rounded-md border font-bold text-[10px] ${getVerdictChipClass(row.status)}`}
                                        >
                                          {row.status}
                                        </span>
                                      </td>
                                    </tr>

                                    {row.detectedCondition && (
                                      <tr
                                        className={
                                          isMismatch
                                            ? 'bg-rose-50/75 dark:bg-rose-950/30'
                                            : 'bg-slate-50/50 dark:bg-slate-800/30'
                                        }
                                      >
                                        <td colSpan={4} className="px-3 pb-2.5 pt-0">
                                          <div
                                            className={`px-3 py-1.5 rounded-lg text-[11px] flex items-start gap-2 border ${
                                              isMismatch
                                                ? 'bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                                                : 'bg-white/80 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                            }`}
                                          >
                                            {isMismatch ? (
                                              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                            ) : (
                                              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                                            )}
                                            <div className="leading-snug">
                                              <span className="font-bold">เงื่อนไขที่ตรวจพบ: </span>
                                              <span>{row.detectedCondition}</span>
                                            </div>
                                          </div>
                                        </td>
                                      </tr>
                                    )}
                                  </React.Fragment>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* SECTION 2: ข้อมูลสรุปจากเอกสาร */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                      ส่วนที่ 2 · ข้อมูลสรุปจากเอกสาร
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 block mb-0.5">
                          ชื่อผู้ขอใช้ไฟฟ้า / ประเภทผู้ขอใช้
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {report.section2_summary.applicantNameAndType}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 block mb-0.5">
                          เลขทะเบียนหรือเลขประจำตัว / ประเภทกิจการ
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {report.section2_summary.registrationOrIdAndBusiness}
                        </span>
                      </div>
                      <div className="sm:col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 block mb-0.5">
                          สถานที่ขอใช้ไฟฟ้า
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {report.section2_summary.serviceLocation}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 block mb-0.5">
                          ประเภทคำร้องหรือสัญญา / เงื่อนไขสำคัญ
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {report.section2_summary.requestOrContractTypeAndTerms}
                        </span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 block mb-0.5">
                          ผู้ลงนาม / ผู้มอบอำนาจ / ผู้รับมอบอำนาจ / พยาน
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {report.section2_summary.signatoriesAndWitnesses}
                        </span>
                      </div>
                    </div>

                    {/* ข้อมูลจำเพาะจากแบบฟอร์มจริง (หน้า 1 ข้อ 1.1 & หลักประกันข้อ 10.1 / 9.1) */}
                    {report.technicalSpecs && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-purple-900 dark:text-purple-300">
                            ข้อมูลจำเพาะตามแบบฟอร์มสัญญา กฟภ.
                            {report.technicalSpecs.detectedFormTemplate
                              ? ` · ${report.technicalSpecs.detectedFormTemplate}`
                              : ''}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-purple-50 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            {report.technicalSpecs.pageCountDetected}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                          <div className="p-2.5 rounded-lg bg-purple-50/40 dark:bg-slate-800/60 border border-purple-100 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">คำร้องเลขที่ (มุมซ้ายบน)</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.requestNumber}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-purple-50/40 dark:bg-slate-800/60 border border-purple-100 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">สัญญาเลขที่ / วันที่</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.contractNumber} · {report.technicalSpecs.contractDate}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-purple-50/40 dark:bg-slate-800/60 border border-purple-100 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">ประเภท / อัตรา (ข้อ 1.1)</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.consumerTypeClass} · {report.technicalSpecs.tariffType}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">กำลังไฟฟ้าสูงสุด (กิโลวัตต์)</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.maxDemandKw}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">มิเตอร์/เครื่องวัด (แอมป์ / เฟส)</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.meterAmpAndPhase}
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">หม้อแปลงรวม / แรงดัน</span>
                            <span className="font-mono font-bold text-slate-900 dark:text-white">
                              {report.technicalSpecs.transformerTotalKva} · {report.technicalSpecs.voltageLevelVolts}
                            </span>
                          </div>
                          <div className="col-span-2 sm:col-span-3 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700">
                            <span className="text-slate-400 dark:text-slate-500 block">
                              หลักประกันการใช้ไฟฟ้า (ข้อ 10.1 หน้า 8 / ข้อ 9.1 หน้า 5 — ตัวเลขและตัวอักษรในวงเล็บ)
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {report.technicalSpecs.clause10DepositSummary}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PAGE-BY-PAGE OFFICIAL FORM BREAKDOWN */}
                  {report.formPageBreakdown && report.formPageBreakdown.length > 0 && (
                    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-purple-200/80 dark:border-purple-900/60 shadow-xs p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                        <div className="flex items-center gap-2">
                          <Layers className="w-4 h-4 text-[#702d8a] dark:text-purple-400 shrink-0" />
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            ผลตรวจรายหน้าตามแบบฟอร์มสัญญา กฟภ.
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowBlankFormModal(true)}
                          className="text-[11px] font-semibold text-[#702d8a] dark:text-purple-300 hover:underline cursor-pointer"
                        >
                          เทียบกับคลังแบบฟอร์มเปล่า ({PEA_CONTRACT_TEMPLATES.length} แบบ)
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {report.formPageBreakdown.map((page, idx) => {
                          const isPageError = page.status === 'พบจุดไม่ตรง / ต้องแก้ไข';
                          return (
                            <div
                              key={idx}
                              className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                                isPageError
                                  ? 'bg-rose-50/45 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/70'
                                  : 'bg-slate-50/80 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700'
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {page.pageRef}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border font-bold text-[10px] whitespace-nowrap ${getVerdictChipClass(page.status)}`}
                                >
                                  {page.status}
                                </span>
                              </div>

                              <div className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                <span className="font-semibold text-slate-500 dark:text-slate-400">
                                  ข้อมูลที่พบ:{' '}
                                </span>
                                {renderUnderlinedErrorText(
                                  page.extractedFields,
                                  page.errorSpan,
                                  isPageError
                                )}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-400">
                                <div className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    คำร้องเลขที่มุมซ้ายบน:{' '}
                                  </span>
                                  <span>{page.requestNumberCheck}</span>
                                </div>
                                <div className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700">
                                  <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    ลายมือชื่อกำกับ / หน้าลงนาม:{' '}
                                  </span>
                                  <span>{page.signatureLineCheck}</span>
                                </div>
                              </div>

                              {page.detectedCondition && (
                                <div
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] border ${
                                    isPageError
                                      ? 'bg-white dark:bg-slate-900 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                                      : 'bg-white/70 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  <span className="font-bold">เงื่อนไขที่ตรวจพบ: </span>
                                  <span>{page.detectedCondition}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* SECTION 3: รายการตรวจตาม 5 ข้อ */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-5 space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-2.5">
                      ส่วนที่ 3 · รายการตรวจตาม 5 ข้อ
                    </h3>

                    {/* ข้อ 1 */}
                    <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          ข้อ 1 · ความครบถ้วนของเอกสารตามประเภทผู้ขอใช้ไฟฟ้าและลักษณะงาน
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-md border font-bold text-[11px] ${getVerdictChipClass(report.section3_checks.item1_documentCompleteness.verdict)}`}>
                          {report.section3_checks.item1_documentCompleteness.verdict}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {report.section3_checks.item1_documentCompleteness.details}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-900/60">
                          <span className="font-bold text-emerald-700 dark:text-emerald-400 block mb-1">
                            เอกสารที่พบในชุดเอกสาร
                          </span>
                          {report.section3_checks.item1_documentCompleteness.foundDocuments.length > 0 ? (
                            <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                              {report.section3_checks.item1_documentCompleteness.foundDocuments.map((doc, idx) => (
                                <li key={idx}>{doc}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-slate-400">ไม่พบรายการเอกสารระบุไว้</p>
                          )}
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-rose-200/70 dark:border-rose-900/60">
                          <span className="font-bold text-rose-700 dark:text-rose-400 block mb-1">
                            เอกสารที่ขาด / อายุเกินเกณฑ์ / ไม่ชัดเจน
                          </span>
                          {report.section3_checks.item1_documentCompleteness.missingDocuments.length > 0 ? (
                            <ul className="list-disc pl-4 space-y-0.5 text-rose-800 dark:text-rose-300">
                              {report.section3_checks.item1_documentCompleteness.missingDocuments.map((doc, idx) => (
                                <li key={idx}>{doc}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-emerald-700 dark:text-emerald-400">ไม่พบเอกสารขาดเพิ่มเติมจากข้อมูลที่แนบ</p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* ข้อ 2 */}
                    <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-white">
                          ข้อ 2 · ข้อความในคำร้อง สัญญา จุดบังคับตามแบบสัญญา และเงื่อนไขสำคัญ
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-md border font-bold text-[11px] ${getVerdictChipClass(report.section3_checks.item2_textAndMandatoryFields.verdict)}`}>
                          {report.section3_checks.item2_textAndMandatoryFields.verdict}
                        </span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {report.section3_checks.item2_textAndMandatoryFields.details}
                      </p>

                      {report.section3_checks.item2_textAndMandatoryFields.mandatoryFieldChecks.length > 0 && (
                        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                          <table className="w-full text-left border-collapse text-[11px]">
                            <thead>
                              <tr className="bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                                <th className="py-2 px-3 font-semibold">จุดบังคับตามแบบสัญญา</th>
                                <th className="py-2 px-3 font-semibold whitespace-nowrap">ผลการตรวจ</th>
                                <th className="py-2 px-3 font-semibold">ข้อความที่พบ / เงื่อนไขที่ตรวจพบ</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                              {report.section3_checks.item2_textAndMandatoryFields.mandatoryFieldChecks.map((m, idx) => {
                                const isFieldError = m.status === 'ไม่ตรงตามจุดบังคับ / ต้องตรวจซ้ำ';
                                return (
                                  <tr key={idx} className={isFieldError ? 'bg-rose-50/40 dark:bg-rose-950/15' : ''}>
                                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-200 align-top">
                                      {m.fieldLabel}
                                    </td>
                                    <td className="py-2.5 px-3 whitespace-nowrap align-top">
                                      <span className={`inline-block px-2 py-0.5 rounded border font-bold text-[10px] ${getVerdictChipClass(m.status)}`}>
                                        {m.status}
                                      </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 align-top space-y-1.5">
                                      <div className="leading-relaxed">
                                        <span className="text-slate-400">ที่พบ: </span>
                                        {renderUnderlinedErrorText(m.observedText, m.errorSpan, isFieldError)}
                                      </div>
                                      {m.note && (
                                        <div
                                          className={
                                            isFieldError
                                              ? 'px-2 py-1 rounded bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                                              : 'text-slate-500 dark:text-slate-400'
                                          }
                                        >
                                          {isFieldError && <span className="font-bold">เงื่อนไขที่ตรวจพบ: </span>}
                                          <span>{m.note}</span>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {report.section3_checks.item2_textAndMandatoryFields.otherImportantChecks && (
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block mb-0.5">
                            ข้อความสำคัญอื่นๆ (ประกาศละเมิดฯ / เงื่อนไขไม่มีวันหมดอายุ)
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                            {report.section3_checks.item2_textAndMandatoryFields.otherImportantChecks}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* ข้อ 3 */}
                    <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                          <span>ข้อ 3 · ลายเซ็นและผู้ลงนาม (เกณฑ์คัดกรองเบื้องต้น 80%)</span>
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-md border font-bold text-[11px] ${getVerdictChipClass(report.section3_checks.item3_signaturesAndSigners.verdict)}`}>
                          {report.section3_checks.item3_signaturesAndSigners.verdict}
                        </span>
                      </div>

                      {report.section3_checks.item3_signaturesAndSigners.estimatedMatchPercent !== null && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-600 dark:text-slate-400">
                              ระดับความสอดคล้องโดยประมาณ (เกณฑ์ผ่านเบื้องต้น ≥ 80%)
                            </span>
                            <span className="font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                              {report.section3_checks.item3_signaturesAndSigners.estimatedMatchPercent}%
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden relative">
                            <div
                              className={`h-full transition-all duration-300 ${
                                report.section3_checks.item3_signaturesAndSigners.estimatedMatchPercent >= 80
                                  ? 'bg-emerald-500'
                                  : 'bg-rose-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, report.section3_checks.item3_signaturesAndSigners.estimatedMatchPercent)
                                )}%`,
                              }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-0.5 bg-slate-800/60 dark:bg-white/70"
                              style={{ left: '80%' }}
                              title="เกณฑ์คัดกรอง 80%"
                            />
                          </div>
                        </div>
                      )}

                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                        {report.section3_checks.item3_signaturesAndSigners.details}
                      </p>

                      <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                        <Info className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span>{report.section3_checks.item3_signaturesAndSigners.disclaimer}</span>
                      </div>
                    </div>

                    {/* ข้อ 4 */}
                    <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <Landmark className="w-3.5 h-3.5 text-purple-700 dark:text-purple-400" />
                          <span>ข้อ 4 · ค้ำประกันการใช้ไฟฟ้า และการขีดฆ่า/แก้ไขเพิ่มเติม</span>
                        </h4>
                        <span className={`px-2.5 py-0.5 rounded-md border font-bold text-[11px] ${getVerdictChipClass(report.section3_checks.item4_securityDepositAndAlterations.verdict)}`}>
                          {report.section3_checks.item4_securityDepositAndAlterations.verdict}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                            การเปรียบเทียบข้อมูลค้ำประกัน
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                            {report.section3_checks.item4_securityDepositAndAlterations.guaranteeComparison}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                          <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                            การขีดฆ่า / แก้ไข / การลงนามกำกับ
                          </span>
                          <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                            {report.section3_checks.item4_securityDepositAndAlterations.alterationsFound}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* ข้อ 5 */}
                    <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-2.5 text-xs">
                      <h4 className="font-bold text-slate-900 dark:text-white">
                        ข้อ 5 · หนังสือมอบอำนาจ (POA) และจุดที่ต้องตรวจต้นฉบับ/หน้างานจริง
                      </h4>
                      <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <span className="font-bold text-slate-800 dark:text-slate-200 block mb-1">
                          ฝั่งผู้ขอใช้ไฟฟ้า (ขอบเขต POA / ตราประทับ / พยาน)
                        </span>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {report.section3_checks.item5_poaAuthorityAndOriginalChecks.applicantPoaDetails}
                        </p>
                      </div>
                      <div className="p-3 rounded-lg bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70">
                        <span className="font-bold text-purple-950 dark:text-purple-200 block mb-1">
                          รายการที่ต้องตรวจต้นฉบับ / หน้างานจริง
                        </span>
                        <ul className="list-disc pl-4 space-y-0.5 text-purple-900 dark:text-purple-200">
                          {report.section3_checks.item5_poaAuthorityAndOriginalChecks.originalChecksRequired.map((req, idx) => (
                            <li key={idx}>{req}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* STAMP DUTY CHECK CARD: การตรวจอากรแสตมป์ในหนังสือมอบอำนาจ */}
                  {report.stampDutyCheck && (() => {
                    const sd = report.stampDutyCheck;
                    const isStampError = sd.status === 'ต้องตรวจซ้ำ';
                    return (
                      <div
                        className={`bg-white dark:bg-slate-900 rounded-2xl border-2 shadow-xs p-5 space-y-3.5 ${
                          isStampError
                            ? 'border-rose-300 dark:border-rose-900/70'
                            : sd.status === 'ไม่พบหรืออ่านไม่ชัดเจน'
                            ? 'border-amber-200 dark:border-amber-900/70'
                            : 'border-emerald-200 dark:border-emerald-900/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 flex items-center justify-center shrink-0">
                              <Stamp className="w-4 h-4" />
                            </div>
                            <div>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                                การตรวจอากรแสตมป์ (หนังสือมอบอำนาจ)
                              </h3>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                เกณฑ์ตามหมายเหตุหนังสือมอบอำนาจ: เสร็จสิ้นในครั้งเดียว 10 บาท · ไม่เสร็จสิ้นในครั้งเดียว 30 บาท
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-md border font-bold text-xs whitespace-nowrap ${getVerdictChipClass(sd.status)}`}
                          >
                            [{sd.status}]
                          </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                              สถานะการตรวจอากรแสตมป์
                            </span>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {sd.status}
                            </div>
                            {sd.requiredAmountNote && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                {sd.requiredAmountNote}
                              </p>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                              ลักษณะการมอบอำนาจที่พบในเอกสาร
                            </span>
                            <div className="font-bold text-slate-900 dark:text-white">
                              [{sd.poaScopeType}]
                            </div>
                          </div>

                          <div
                            className={`p-3 rounded-xl border space-y-1 ${
                              isStampError
                                ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800'
                                : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700'
                            }`}
                          >
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                              อากรแสตมป์ที่ตรวจพบในไฟล์
                            </span>
                            <div className="text-slate-900 dark:text-slate-100 leading-relaxed font-medium">
                              {renderUnderlinedErrorText(
                                sd.detectedStampInfo,
                                sd.detectedErrorSpan,
                                isStampError
                              )}
                            </div>
                            {isStampError && (
                              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-300 pt-0.5">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>พบจุดไม่สอดคล้อง / ต้องตรวจซ้ำ</span>
                              </div>
                            )}
                          </div>

                          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
                              ความชัดเจนและการขีดฆ่า / แก้ไขบริเวณอากรแสตมป์
                            </span>
                            <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                              {sd.clarityAndAlterations}
                            </p>
                          </div>
                        </div>

                        {sd.detectedCondition && (
                          <div
                            className={`px-3.5 py-2.5 rounded-xl text-xs flex items-start gap-2 border ${
                              isStampError
                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                                : sd.status === 'ไม่พบหรืออ่านไม่ชัดเจน'
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-200'
                                : 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                            }`}
                          >
                            {isStampError ? (
                              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            ) : (
                              <Info className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
                            )}
                            <div className="leading-relaxed">
                              <span className="font-bold">เงื่อนไขที่ตรวจพบ: </span>
                              <span>{sd.detectedCondition}</span>
                            </div>
                          </div>
                        )}

                        <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/70 text-xs space-y-1">
                          <span className="font-bold text-purple-950 dark:text-purple-200 block">
                            จุดที่ต้องส่งให้เจ้าหน้าที่ตรวจต้นฉบับ / หน้างานจริง
                          </span>
                          <p className="text-purple-900 dark:text-purple-200 leading-relaxed">
                            {sd.originalCheckPoints}
                          </p>
                        </div>

                        <div className="p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-[11px] text-amber-950 dark:text-amber-200 flex items-start gap-2">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">
                            {sd.limitationNote ||
                              'ระบบช่วยตรวจร่องรอยการติดอากรแสตมป์ ข้อความลักษณะการมอบอำนาจ และจุดที่ต้องดูเพิ่มจากไฟล์ได้เท่านั้น ไม่สามารถรับรองความแท้ของดวงอากรแสตมป์ต้นฉบับ สีหมึก/การขีดฆ่าจริง หรือตีความข้อกฎหมาย/ระเบียบแทนเจ้าหน้าที่ ซึ่งต้องตรวจจากต้นฉบับเอกสารหน้างานจริงก่อนเสนอลงนาม'}
                          </span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* SECTION 4: รายการที่ต้องส่งให้เจ้าหน้าที่ตรวจซ้ำก่อนเสนอลงนาม */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200/80 dark:border-rose-900/60 shadow-xs p-5 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <FileWarning className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        <span>ส่วนที่ 4 · รายการที่ต้องส่งให้เจ้าหน้าที่ตรวจซ้ำก่อนเสนอลงนาม</span>
                      </h3>
                      <span className="text-xs font-mono font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                        {report.section4_officerReviewList.length} รายการ
                      </span>
                    </div>

                    {report.section4_officerReviewList.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        ไม่พบจุดผิดปกติเพิ่มเติม นอกเหนือจากการตรวจยืนยันเอกสารต้นฉบับตามคู่มือ กฟภ.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {report.section4_officerReviewList.map((item, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs flex items-start gap-3"
                          >
                            <div className="w-6 h-6 rounded-lg bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold font-mono flex items-center justify-center shrink-0">
                              {idx + 1}
                            </div>
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-white">
                                  {item.issueTitle}
                                </span>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                    item.priority === 'สูง'
                                      ? 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                                      : item.priority === 'กลาง'
                                      ? 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                                      : 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800'
                                  }`}
                                >
                                  ระดับ: {item.priority}
                                </span>
                              </div>
                              <div className="text-slate-600 dark:text-slate-400">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">พบที่:</span> {item.foundAt}
                              </div>
                              <div className="text-slate-700 dark:text-slate-200">
                                <span className="font-semibold text-rose-700 dark:text-rose-400">สิ่งที่ต้องตรวจ:</span> {item.actionRequired}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* SECTION 5: ข้อความสำหรับแจ้งกลับผู้ส่งเรื่อง / หน้างาน */}
                  <div className="bg-white dark:bg-slate-900 rounded-2xl border border-sky-200 dark:border-sky-900/60 shadow-xs p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Send className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                        <span>ส่วนที่ 5 · ข้อความสำหรับแจ้งกลับผู้ส่งเรื่อง / หน้างาน</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handleCopy('feedback')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {copiedKey === 'feedback' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'feedback' ? 'คัดลอกข้อความแล้ว' : 'คัดลอกข้อความแจ้งกลับ'}</span>
                      </button>
                    </div>
                    <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-slate-800/80 border border-sky-100 dark:border-slate-700 text-xs sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                      {report.section5_feedbackMessage}
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* Session History (compact grid when available) */}
        {history.length > 0 && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                <span>ประวัติการ Pre-screen ล่าสุด ({history.length})</span>
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setReport(item.report);
                    setCheckedAt(item.createdAt);
                    setMatrixFilter('all');
                    setTimeout(() => {
                      reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 50);
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-purple-50/60 dark:hover:bg-slate-800 transition-colors flex items-center justify-between gap-2 cursor-pointer text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                      {item.createdAt} · สัญญา {item.contractFileNames.length} / แนบ {item.attachmentFileNames.length}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0 whitespace-nowrap ${
                      item.report.section1_status.status === 'ผ่านเบื้องต้น'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                        : item.report.section1_status.status === 'ต้องตรวจซ้ำบางจุด'
                        ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                        : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                    }`}
                  >
                    {item.report.section1_status.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Preliminary Inspection Criteria Box (Default: Collapsed, tucked neatly below main workspace) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-hidden">
          <button
            type="button"
            onClick={() => setIsCriteriaExpanded((prev) => !prev)}
            aria-expanded={isCriteriaExpanded}
            className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-[#702d8a] dark:text-purple-300 flex items-center justify-center shrink-0 border border-purple-200 dark:border-purple-800">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  รายการเงื่อนไขการตรวจสอบสัญญาและเอกสารประกอบเบื้องต้น
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  (คัดกรองเบื้องต้นจากเอกสารที่แนบ ก่อนส่งตรวจที่แผนกและตรวจต้นฉบับจริง)
                </p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-semibold shrink-0 whitespace-nowrap">
              <span>{isCriteriaExpanded ? 'พับเก็บ' : 'ดูเงื่อนไข (5 ข้อ)'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  isCriteriaExpanded ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {isCriteriaExpanded && (
            <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3.5">
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                {[
                  {
                    num: '1',
                    title: 'ความครบถ้วนของเอกสาร:',
                    desc: 'เช็กเอกสารตามประเภทผู้ขอใช้ (บุคคลธรรมดา นิติบุคคล นิติบุคคลอาคารชุด) และเอกสารมอบอำนาจ',
                  },
                  {
                    num: '2',
                    title: 'ข้อความสำคัญและจุดบังคับ:',
                    desc: 'เช็กความสอดคล้องของข้อมูล จุดบังคับตามแบบสัญญา (ข้อยกเว้น: ช่องประเภทอัตราในข้อ 1.1 ใส่ "-" ได้หากประเภทระบุว่า "ไฟสำรอง") และข้อความรับทราบประกาศละเมิดฯ',
                  },
                  {
                    num: '3',
                    title: 'การขีดฆ่าและแก้ไขเพิ่มเติม:',
                    desc: 'เช็กร่องรอยการขีดฆ่า/แก้ไขข้อความ และการลงนามกำกับรวมถึงอำนาจผู้แก้ไข',
                  },
                  {
                    num: '4',
                    title: 'ลายเซ็นและการมอบอำนาจ:',
                    desc: 'เช็กลายเซ็น ชื่อกำกับ ตำแหน่ง พยาน ความสอดคล้องเบื้องต้น (≥ 80%) ขอบเขต POA และอากรแสตมป์ (10 หรือ 30 บาท)',
                  },
                  {
                    num: '5',
                    title: 'หลักประกันการใช้ไฟฟ้า:',
                    desc: 'เทียบวงเงิน ผู้วางหลักประกัน และประเภทหลักประกัน ระหว่างสัญญา/คำร้องกับเอกสารแนบ (ใบเสร็จหรือหนังสือค้ำประกันธนาคาร)',
                  },
                ].map((item) => (
                  <li
                    key={item.num}
                    className={`flex items-start gap-2.5 p-3 rounded-xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/80 ${
                      item.num === '5' ? 'md:col-span-2' : ''
                    }`}
                  >
                    <span className="w-5 h-5 rounded-md bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 font-mono font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      {item.num}
                    </span>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">{item.title} </span>
                      <span>{item.desc}</span>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2 leading-relaxed">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">ข้อควรทราบ: </span>
                  <span>
                    ผลลัพธ์เป็นการคัดกรองเบื้องต้นเท่านั้น ต้องตรวจต้นฉบับเอกสาร ลายมือเซ็นจริง สีหมึก/อากรแสตมป์/ตราประทับจริง และการตีความกฎหมาย/ระเบียบหน้างานจริงก่อนเสนอลงนาม
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ขอบเขตและข้อจำกัดการทำงานของระบบผู้ช่วย Pre-screen */}
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/80 rounded-2xl p-4 sm:p-5 text-xs text-amber-950 dark:text-amber-200 space-y-2.5 shadow-2xs">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-100">
            <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>ขอบเขตและข้อจำกัดการทำงานของระบบผู้ช่วย Pre-screen</span>
          </div>
          <ol className="list-decimal pl-5 space-y-1.5 leading-relaxed">
            <li>
              ระบบดำเนินการตรวจสอบเฉพาะข้อมูลและข้อความที่ปรากฏในไฟล์ร่างสัญญาและเอกสารประกอบที่ผู้ใช้งานนำส่งเข้าสู่ระบบเท่านั้น
            </li>
            <li>
              ผลลัพธ์ที่ได้เป็นการตรวจสอบและคัดกรองเบื้องต้นโดยระบบอัตโนมัติ เพื่ออำนวยความสะดวกในการชี้จุดสังเกตหรือความไม่สอดคล้องของข้อมูลเบื้องต้น
            </li>
            <li>
              ระบบไม่มีอำนาจในการอนุมัติ ตีความข้อกฎหมายเชิงลึก หรือรับรองความสมบูรณ์ของนิติกรรมสัญญา การพิจารณาให้ความเห็นชอบและการลงนามขั้นสุดท้ายยังคงเป็นดุลยพินิจและความรับผิดชอบของผู้มีอำนาจตามระเบียบที่เกี่ยวข้อง
            </li>
          </ol>
        </div>
      </div>

      {/* Modal: คลังแบบฟอร์มสัญญาซื้อขายไฟฟ้าเปล่าของ กฟภ. (รองรับหลายแบบฟอร์ม) */}
      {showBlankFormModal && (() => {
        const activeTemplate =
          PEA_CONTRACT_TEMPLATES.find((t) => t.id === activeBlankFormId) ||
          PEA_CONTRACT_TEMPLATES[0];
        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
            onClick={() => setShowBlankFormModal(false)}
          >
            <div
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 space-y-3 shrink-0">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 flex items-center justify-center shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {activeTemplate.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {activeTemplate.subtitle}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBlankFormModal(false)}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label="ปิดหน้าต่างแบบฟอร์ม"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Template Switcher Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                  {PEA_CONTRACT_TEMPLATES.map((tpl) => {
                    const isActive = tpl.id === activeTemplate.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => setActiveBlankFormId(tpl.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#702d8a] text-white border-[#702d8a]'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-purple-50 dark:hover:bg-slate-700'
                        }`}
                      >
                        {tpl.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
                {/* Left 8 cols: Official Blank PDF Preview (iframe-safe canvas renderer) */}
                <div className="lg:col-span-8 bg-slate-100 dark:bg-slate-950 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 h-full min-h-[340px] flex flex-col">
                  <PdfCanvasViewer
                    key={activeTemplate.id}
                    url={activeTemplate.pdfPath}
                    initialPage={1}
                    fileName={`${activeTemplate.shortLabel}.pdf`}
                  />
                </div>

                {/* Right 4 cols: Real Page-by-Page Mandatory Map */}
                <div className="lg:col-span-4 p-4 overflow-y-auto space-y-3 text-xs bg-white dark:bg-slate-900">
                  <div className="font-bold text-slate-900 dark:text-white">
                    แผนผังจุดตรวจตามแบบฟอร์มจริง ({activeTemplate.pageCountLabel})
                  </div>
                  {activeTemplate.checklist.map((sec) => (
                    <div
                      key={sec.page}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1"
                    >
                      <div className="font-bold text-[#702d8a] dark:text-purple-300">{sec.page}</div>
                      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{sec.points}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: เปิดดูไฟล์สัญญาหรือเอกสารแนบจริง (In-app PDF/Image Preview) */}
      {previewFileState && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          onClick={closeFilePreview}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl w-full max-w-7xl h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-950/70 text-[#702d8a] dark:text-purple-300 flex items-center justify-center shrink-0">
                  {previewFileState.file.mimeType.startsWith('image/') ? (
                    <ImageIcon className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {previewFileState.file.name}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {previewFileState.file.fileGroup === 'contract'
                      ? 'ไฟล์สัญญาที่รอลงนาม (กลุ่ม A)'
                      : 'ไฟล์เอกสารแนบประกอบสัญญา (กลุ่ม B)'}
                    {previewFileState.pageNumber ? ` · เปิดไปยังหน้า ${previewFileState.pageNumber}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {contractFiles.length + attachmentFiles.length > 1 && (
                  <select
                    value={previewFileState.file.id}
                    onChange={(e) => {
                      const found = [...contractFiles, ...attachmentFiles].find(
                        (f) => f.id === e.target.value
                      );
                      if (found) openFilePreview(found, 1);
                    }}
                    className="text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-2.5 py-1.5 max-w-[230px] truncate"
                  >
                    {contractFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        [สัญญา] {f.name}
                      </option>
                    ))}
                    {attachmentFiles.map((f) => (
                      <option key={f.id} value={f.id}>
                        [แนบ] {f.name}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={closeFilePreview}
                  className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="ปิดหน้าต่างดูไฟล์"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-slate-100 dark:bg-slate-950 flex flex-col lg:flex-row overflow-hidden">
              {previewFileState.file.mimeType.startsWith('image/') ? (
                <>
                  <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-4">
                    <img
                      src={previewFileState.url}
                      alt={previewFileState.file.name}
                      className="max-w-full max-h-full object-contain rounded-lg shadow-md"
                    />
                  </div>
                  {(() => {
                    const imgAnns =
                      previewFileState.file.fileGroup === 'contract'
                        ? contractAnnotations
                        : attachmentAnnotations;
                    if (imgAnns.length === 0) return null;
                    return (
                      <div className="w-full lg:w-[350px] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 overflow-y-auto space-y-2 max-h-[38vh] lg:max-h-none shrink-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white pb-1 border-b border-slate-100 dark:border-slate-800">
                          จุดที่ตรวจพบในไฟล์ ({imgAnns.length})
                        </div>
                        {imgAnns.map((ann, ai) => {
                          const isErr = ann.severity === 'error';
                          return (
                            <div
                              key={ann.id}
                              className={`rounded-xl border border-l-4 p-2.5 text-[11px] space-y-1 ${
                                isErr
                                  ? 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/70 border-l-rose-600'
                                  : 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/70 border-l-amber-500'
                              }`}
                            >
                              <div className="font-bold text-slate-900 dark:text-white">
                                {ai + 1}. {ann.title}
                              </div>
                              {ann.searchText && (
                                <div
                                  className={`underline decoration-2 underline-offset-2 font-semibold ${
                                    isErr ? 'decoration-rose-600 text-rose-900 dark:text-rose-200' : 'decoration-amber-500 text-amber-950 dark:text-amber-200'
                                  }`}
                                >
                                  {ann.searchText}
                                </div>
                              )}
                              <div className="text-slate-700 dark:text-slate-300">
                                <strong>{isErr ? 'ผิดยังไง: ' : 'เหตุผล: '}</strong>
                                {ann.reason}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </>
              ) : previewFileState.file.textContent ? (
                <pre className="w-full h-full overflow-auto p-5 text-xs text-slate-800 dark:text-slate-100 whitespace-pre-wrap font-sans bg-white dark:bg-slate-900">
                  {previewFileState.file.textContent}
                </pre>
              ) : (
                <PdfCanvasViewer
                  key={`${previewFileState.file.id}-${previewFileState.pageNumber || 1}`}
                  base64Data={previewFileState.file.base64Data}
                  initialPage={previewFileState.pageNumber || 1}
                  fileName={previewFileState.file.name}
                  annotations={
                    previewFileState.file.fileGroup === 'contract'
                      ? contractAnnotations
                      : attachmentAnnotations
                  }
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
