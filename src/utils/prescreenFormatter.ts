import { PreScreenReport } from '../types/prescreen';

export const ATTACHMENT_TYPE_OPTIONS: readonly string[] = [
  'อัตโนมัติ (ให้ระบบระบุจากเอกสาร)',
  'หนังสือรับรองการจดทะเบียนนิติบุคคล',
  'สำเนาบัตรประชาชน / Passport',
  'สำเนาทะเบียนบ้าน / ทะเบียนอาคาร',
  'หลักฐานแสดงกรรมสิทธิ์ / สิทธิครอบครอง',
  'หนังสือมอบอำนาจ (POA)',
  'หนังสืออนุมัติอัตราและวงเงินค้ำประกัน',
  'หลักประกันการใช้ไฟฟ้า (LG ธนาคาร / ใบเสร็จเงินสด / พันธบัตร)',
  'ประกาศ กฟภ. การเรียกเก็บเงินกรณีละเมิดการใช้ไฟฟ้า',
  'ข้อบังคับ / หนังสือรับรองผู้จัดการ / มติที่ประชุมอาคารชุด',
  'สำเนาสัญญาซื้อขายไฟฟ้าฉบับเก่า',
  'เอกสารประกอบอื่นๆ',
];

export function formatPreScreenReportAsText(report: PreScreenReport): string {
  const {
    section1_status,
    section2_summary,
    technicalSpecs,
    formPageBreakdown,
    crossCheckMatrix,
    section3_checks,
    stampDutyCheck,
    section4_officerReviewList,
    section5_feedbackMessage,
  } = report;

  const lines: string[] = [];

  lines.push('### 1. สถานะ Pre-screen');
  lines.push(`- [${section1_status.status}] ${section1_status.reason}`);
  lines.push('');

  lines.push('### 2. ข้อมูลสรุปจากเอกสาร');
  lines.push(`- ชื่อผู้ขอใช้ไฟฟ้า / ประเภทผู้ขอใช้: ${section2_summary.applicantNameAndType}`);
  lines.push(`- เลขทะเบียนหรือเลขประจำตัว / ประเภทกิจการ: ${section2_summary.registrationOrIdAndBusiness}`);
  lines.push(`- สถานที่ขอใช้ไฟฟ้า: ${section2_summary.serviceLocation}`);
  lines.push(`- ประเภทคำร้องหรือสัญญา / เงื่อนไขสำคัญ: ${section2_summary.requestOrContractTypeAndTerms}`);
  lines.push(`- ผู้ลงนาม / ผู้มอบอำนาจ / ผู้รับมอบอำนาจ / พยาน: ${section2_summary.signatoriesAndWitnesses}`);
  if (technicalSpecs) {
    if (technicalSpecs.detectedFormTemplate) {
      lines.push(`- แบบฟอร์มสัญญาที่ตรวจพบ: ${technicalSpecs.detectedFormTemplate}`);
    }
    lines.push(`- คำร้องเลขที่ / สัญญาเลขที่ / วันที่: ${technicalSpecs.requestNumber} | ${technicalSpecs.contractNumber} | ${technicalSpecs.contractDate}`);
    lines.push(`- ข้อมูลข้อ 1.1: ${technicalSpecs.consumerTypeClass} · อัตรา ${technicalSpecs.tariffType} · ${technicalSpecs.maxDemandKw} · เครื่องวัด ${technicalSpecs.meterAmpAndPhase} · หม้อแปลงรวม ${technicalSpecs.transformerTotalKva} · แรงดัน ${technicalSpecs.voltageLevelVolts}`);
    lines.push(`- หลักประกันการใช้ไฟฟ้า (ข้อ 10.1 / ข้อ 9.1): ${technicalSpecs.clause10DepositSummary}`);
    lines.push(`- จำนวนหน้าที่ตรวจพบในสัญญา: ${technicalSpecs.pageCountDetected}`);
  }
  lines.push('');

  if (formPageBreakdown && formPageBreakdown.length > 0) {
    lines.push('### ผลตรวจรายหน้าตามแบบฟอร์มสัญญา กฟภ.');
    formPageBreakdown.forEach((p) => {
      lines.push(`- ${p.pageRef}: [${p.status}]`);
      lines.push(`  • คำร้องเลขที่มุมซ้ายบน: ${p.requestNumberCheck}`);
      lines.push(`  • ข้อมูลที่อ่านพบ: ${p.extractedFields}`);
      lines.push(`  • ลายมือชื่อกำกับท้ายหน้า/หน้าลงนาม: ${p.signatureLineCheck}`);
      if (p.detectedCondition) {
        lines.push(`  • เงื่อนไขที่ตรวจพบ: ${p.detectedCondition}`);
      }
    });
    lines.push('');
  }

  if (crossCheckMatrix && crossCheckMatrix.length > 0) {
    lines.push('### ตารางตรวจเทียบทุกเงื่อนไข (ไฟล์สัญญาที่รอลงนาม vs เอกสารแนบประกอบ)');
    crossCheckMatrix.forEach((row, idx) => {
      lines.push(`${idx + 1}. ${row.conditionName}: [${row.status}]`);
      lines.push(`   - ในสัญญาที่รอลงนาม: ${row.contractValue}`);
      lines.push(`   - ในเอกสารแนบ: ${row.attachmentValue}`);
      if (row.detectedCondition) {
        lines.push(`   - เงื่อนไขที่ตรวจพบ: ${row.detectedCondition}`);
      }
    });
    lines.push('');
  }

  lines.push('### 3. รายการตรวจตาม 5 ข้อ');
  lines.push(
    `- ข้อ 1 (ความครบถ้วนของเอกสาร): [${section3_checks.item1_documentCompleteness.verdict}] — ${section3_checks.item1_documentCompleteness.details}`
  );
  if (section3_checks.item1_documentCompleteness.missingDocuments.length > 0) {
    lines.push(
      `  • เอกสารที่ขาด/ไม่ชัดเจน: ${section3_checks.item1_documentCompleteness.missingDocuments.join(', ')}`
    );
  }

  lines.push(
    `- ข้อ 2 (ข้อความ จุดบังคับตามแบบสัญญา และเงื่อนไขสำคัญ): [${section3_checks.item2_textAndMandatoryFields.verdict}] — ${section3_checks.item2_textAndMandatoryFields.details}`
  );
  for (const field of section3_checks.item2_textAndMandatoryFields.mandatoryFieldChecks) {
    lines.push(
      `  • ${field.fieldLabel}: [${field.status}] (ที่พบ: ${field.observedText}) ${field.note ? `- ${field.note}` : ''}`
    );
  }
  if (section3_checks.item2_textAndMandatoryFields.otherImportantChecks) {
    lines.push(`  • ข้อความสำคัญอื่นๆ: ${section3_checks.item2_textAndMandatoryFields.otherImportantChecks}`);
  }

  const pctText =
    section3_checks.item3_signaturesAndSigners.estimatedMatchPercent !== null
      ? `ประมาณ ${section3_checks.item3_signaturesAndSigners.estimatedMatchPercent}%`
      : 'ไม่พบภาพลายเซ็น / ประเมินเป็นเปอร์เซ็นต์ไม่ได้';
  lines.push(
    `- ข้อ 3 (ลายเซ็นและผู้ลงนาม): [${section3_checks.item3_signaturesAndSigners.verdict}] (${pctText}) — ${section3_checks.item3_signaturesAndSigners.details}`
  );
  lines.push(`  • หมายเหตุขอบเขตระบบ: ${section3_checks.item3_signaturesAndSigners.disclaimer}`);

  lines.push(
    `- ข้อ 4 (ค้ำประกันการใช้ไฟฟ้า และการขีดฆ่า/แก้ไข): [${section3_checks.item4_securityDepositAndAlterations.verdict}] — ค้ำประกัน: ${section3_checks.item4_securityDepositAndAlterations.guaranteeComparison} | การขีดฆ่า/แก้ไข: ${section3_checks.item4_securityDepositAndAlterations.alterationsFound}`
  );

  lines.push(
    `- ข้อ 5 (หนังสือมอบอำนาจ อำนาจลงนาม และจุดตรวจต้นฉบับ): ฝั่งผู้ขอใช้ไฟฟ้า: ${section3_checks.item5_poaAuthorityAndOriginalChecks.applicantPoaDetails} | ฝั่ง กฟภ.: ${section3_checks.item5_poaAuthorityAndOriginalChecks.peaAuthorityDetails}`
  );
  if (section3_checks.item5_poaAuthorityAndOriginalChecks.originalChecksRequired.length > 0) {
    lines.push(
      `  • จุดที่ต้องตรวจต้นฉบับ/หน้างานจริง: ${section3_checks.item5_poaAuthorityAndOriginalChecks.originalChecksRequired.join(', ')}`
    );
  }
  lines.push('');

  if (stampDutyCheck) {
    lines.push('### ผลการตรวจอากรแสตมป์ (หนังสือมอบอำนาจ)');
    lines.push(`- สถานะการตรวจอากรแสตมป์: [${stampDutyCheck.status}]`);
    lines.push(
      `- ลักษณะการมอบอำนาจที่พบในเอกสาร: [${stampDutyCheck.poaScopeType}]${
        stampDutyCheck.requiredAmountNote ? ` (${stampDutyCheck.requiredAmountNote})` : ''
      }`
    );
    lines.push(`- อากรแสตมป์ที่ตรวจพบในไฟล์: ${stampDutyCheck.detectedStampInfo}`);
    if (stampDutyCheck.clarityAndAlterations) {
      lines.push(`- ความชัดเจนและการขีดฆ่า/แก้ไข: ${stampDutyCheck.clarityAndAlterations}`);
    }
    if (stampDutyCheck.detectedCondition) {
      lines.push(`- เงื่อนไขที่ตรวจพบ: ${stampDutyCheck.detectedCondition}`);
    }
    lines.push(`- จุดที่ต้องส่งให้เจ้าหน้าที่ตรวจต้นฉบับ/หน้างานจริง: ${stampDutyCheck.originalCheckPoints}`);
    if (stampDutyCheck.limitationNote) {
      lines.push(`- ข้อจำกัดการตรวจอากรแสตมป์: ${stampDutyCheck.limitationNote}`);
    }
    lines.push('');
  }

  lines.push('### 4. รายการที่ต้องส่งให้เจ้าหน้าที่ตรวจซ้ำก่อนเสนอลงนาม');
  if (section4_officerReviewList.length === 0) {
    lines.push('- ไม่พบประเด็นเพิ่มเติม นอกเหนือจากการตรวจรับรองเอกสารต้นฉบับตามคู่มือ กฟภ.');
  } else {
    section4_officerReviewList.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. [${item.issueTitle}] | พบที่: ${item.foundAt} | สิ่งที่ต้องตรวจ: ${item.actionRequired}`
      );
    });
  }
  lines.push('');

  lines.push('### 5. ข้อความสำหรับแจ้งกลับผู้ส่งเรื่อง / หน้างาน');
  lines.push(section5_feedbackMessage);

  return lines.join('\n');
}
