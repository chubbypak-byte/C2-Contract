export type ApplicantCategory =
  | 'auto'
  | 'individual'
  | 'juristic'
  | 'condominium';

export type RequestWorkType =
  | 'new_contract'
  | 'increase_transformer'
  | 'transfer_name'
  | 'amendment';

export type PoaSelection = 'auto' | 'yes' | 'no';

export type PreScreenFileGroup = 'contract' | 'attachment';

export type PreScreenOverallStatus =
  | 'ผ่านเบื้องต้น'
  | 'ต้องตรวจซ้ำบางจุด'
  | 'เอกสารหรือข้อมูลไม่ครบ';

export interface PreScreenUploadedFile {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  base64Data: string;
  textContent?: string;
  fileGroup: PreScreenFileGroup;
  attachmentType?: string;
}

export interface MandatoryFieldCheck {
  fieldLabel: string;
  status: 'ตรงตามจุดบังคับ' | 'ไม่ตรงตามจุดบังคับ / ต้องตรวจซ้ำ' | 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
  observedText: string;
  errorSpan: string;
  note: string;
}

export interface CrossCheckComparisonItem {
  conditionName: string;
  contractValue: string;
  contractErrorSpan: string;
  attachmentValue: string;
  attachmentErrorSpan: string;
  errorSide: 'none' | 'contract' | 'attachment' | 'both';
  status: 'ตรงกัน' | 'ไม่ตรงกัน / ต้องตรวจซ้ำ' | 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
  detectedCondition: string;
}

export interface OfficerReviewItem {
  issueTitle: string;
  foundAt: string;
  actionRequired: string;
  priority: 'สูง' | 'กลาง' | 'ตรวจสอบต้นฉบับ';
}

export type ConsumerTypeClass = 'auto' | 'type_3' | 'type_4' | 'type_5';

export interface FormPageSectionCheck {
  pageRef: string;
  status: 'ครบถ้วนสอดคล้อง' | 'พบจุดไม่ตรง / ต้องแก้ไข' | 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน';
  requestNumberCheck: string;
  extractedFields: string;
  errorSpan: string;
  signatureLineCheck: string;
  detectedCondition: string;
}

export interface ContractTechnicalSpecs {
  detectedFormTemplate: string;
  requestNumber: string;
  contractNumber: string;
  contractDate: string;
  consumerTypeClass: string;
  tariffType: string;
  maxDemandKw: string;
  meterAmpAndPhase: string;
  transformerTotalKva: string;
  voltageLevelVolts: string;
  clause10DepositSummary: string;
  pageCountDetected: string;
}

export interface StampDutyCheck {
  status: 'สอดคล้องเบื้องต้น' | 'ต้องตรวจซ้ำ' | 'ไม่พบหรืออ่านไม่ชัดเจน';
  poaScopeType:
    | 'เสร็จสิ้นในครั้งเดียว'
    | 'ไม่เสร็จสิ้นในครั้งเดียว'
    | 'ไม่ระบุหรืออ่านไม่ชัดเจน';
  requiredAmountNote: string;
  detectedStampInfo: string;
  detectedErrorSpan: string;
  clarityAndAlterations: string;
  detectedCondition: string;
  originalCheckPoints: string;
  limitationNote: string;
}

export interface PreScreenReport {
  section1_status: {
    status: PreScreenOverallStatus;
    reason: string;
  };
  section2_summary: {
    applicantNameAndType: string;
    registrationOrIdAndBusiness: string;
    serviceLocation: string;
    requestOrContractTypeAndTerms: string;
    signatoriesAndWitnesses: string;
  };
  technicalSpecs: ContractTechnicalSpecs;
  formPageBreakdown: FormPageSectionCheck[];
  crossCheckMatrix: CrossCheckComparisonItem[];
  section3_checks: {
    item1_documentCompleteness: {
      verdict: 'ครบ' | 'ไม่ครบ' | 'ไม่ชัดเจน';
      details: string;
      foundDocuments: string[];
      missingDocuments: string[];
    };
    item2_textAndMandatoryFields: {
      verdict: 'ตรงตามจุดบังคับและครบถ้วน' | 'ไม่ตรงตามจุดบังคับหรือต้องตรวจซ้ำ' | 'ไม่ชัดเจน';
      details: string;
      mandatoryFieldChecks: MandatoryFieldCheck[];
      otherImportantChecks: string;
    };
    item3_signaturesAndSigners: {
      verdict: 'สอดคล้องเบื้องต้น ≥80%' | 'ต่ำกว่าเกณฑ์ 80% หรือต้องตรวจซ้ำ' | 'ไม่ชัดเจน';
      estimatedMatchPercent: number | null;
      details: string;
      disclaimer: string;
    };
    item4_securityDepositAndAlterations: {
      verdict: 'ตรงกันและไม่พบจุดแก้ไข' | 'พบจุดไม่ตรงกันหรือจุดแก้ไข';
      guaranteeComparison: string;
      alterationsFound: string;
    };
    item5_poaAuthorityAndOriginalChecks: {
      applicantPoaDetails: string;
      peaAuthorityDetails: string;
      originalChecksRequired: string[];
    };
  };
  stampDutyCheck: StampDutyCheck;
  section4_officerReviewList: OfficerReviewItem[];
  section5_feedbackMessage: string;
}

export interface PreScreenHistoryItem {
  id: string;
  createdAt: string;
  title: string;
  contractFileNames: string[];
  attachmentFileNames: string[];
  applicantCategory: ApplicantCategory;
  requestWorkType: RequestWorkType;
  linkedAccountNumber?: string;
  report: PreScreenReport;
}
