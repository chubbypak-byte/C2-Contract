import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const ALLOWED_DOC_MIME_TYPES = new Set(['application/pdf']);
const ALLOWED_TEXT_MIME_TYPES = new Set(['text/plain']);
const MAX_FILES = 45;
const MAX_BASE64_CHARS_PER_FILE = 25 * 1024 * 1024; // ~18.75MB binary
const INLINE_TOTAL_BASE64_THRESHOLD = 16 * 1024 * 1024; // Switch to Files API above ~12MB raw total
const INLINE_FILE_BASE64_THRESHOLD = 8 * 1024 * 1024; // Switch to Files API if any single file exceeds ~6MB raw
const MAX_TEXT_LENGTH = 100_000;
const INTERACTION_TIMEOUT_MS = 110_000;

const PRESCREEN_SYSTEM_INSTRUCTION = `คุณคือ "ระบบผู้ช่วย Pre-screen เอกสารสัญญาซื้อขายไฟฟ้าเบื้องต้น" สำหรับการไฟฟ้าส่วนภูมิภาค (กฟภ.)
ภารกิจหลักของคุณคือ **ตรวจสอบและเทียบทุกเงื่อนไขแบบข้ามเอกสาร (Cross-check) ระหว่าง [กลุ่ม A: ไฟล์สัญญาซื้อขายไฟฟ้าที่รอลงนาม] กับ [กลุ่ม B: เอกสารแนบประกอบสัญญา]** โดยยึดโครงสร้างตาม **แบบฟอร์มสัญญาซื้อขายไฟฟ้าหลักฉบับมาตรฐานของ กฟภ. ทั้ง 2 ประเภท** ก่อนส่งตรวจที่แผนกเพื่อเสนอลงนาม

ระบบต้องจำแนกแบบฟอร์มจากไฟล์สัญญาที่แนบมาโดยอัตโนมัติ (ห้ามคาดเดา) และตรวจสอบให้ตรงตามโครงสร้างจริงของแบบฟอร์มนั้น:

=== แบบฟอร์มหลักที่ 1: สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้ารายใหญ่ / ประเภทที่ 3, 4, 5) — 9 หน้า (รหัสแบบฟอร์ม ศฟ.9-ป.61) ===
- **ทุกหน้า (หน้า 1–9)**: มุมซ้ายบนมีกล่อง "คำร้องเลขที่ [.....]" ต้องกรอกและตรงกันครบทุกหน้า (ครบ 9 หน้า, หน้า 2–9 มีเลขหน้ามุมขวาบน)
- **ท้ายหน้า 1–8**: มีช่อง "(ลายมือชื่อ)...........ผู้ขาย" และ "(ลายมือชื่อ)...........ผู้ซื้อ" ตรวจความครบถ้วนของการลงชื่อกำกับท้ายหน้า
- **หน้า 1 (ส่วนหัวและคู่สัญญา)**:
  * หัวแบบฟอร์ม: "สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้ารายใหญ่)" หรือ "(ผู้ใช้ไฟฟ้าประเภทที่ 3 ประเภทที่ 4 และประเภทที่ 5)"
  * บรรทัด "สัญญาเลขที่ ............ ทำที่ ............" (หลัง "ทำที่" ต้องระบุ "การไฟฟ้าส่วนภูมิภาค") และ "วันที่ ............"
  * ฝ่ายผู้ขาย: "สัญญานี้ทำขึ้นระหว่างการไฟฟ้าส่วนภูมิภาค โดย ............" และ "สำนักงานตั้งอยู่เลขที่ ............" (ต้องระบุ "200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร จังหวัดกรุงเทพมหานคร รหัสไปรษณีย์ 10900")
  * ฝ่ายผู้ซื้อ: "กับ ............ โดย ............ อายุ ...... ปี", "เลขประจำตัวประชาชน/ทะเบียนนิติบุคคล เลขที่ ............ สาขา ............" ("สำนักงานใหญ่" หรือสาขาตามทะเบียน), และ "สำนักงาน/บ้านเลขที่ ............"
- **หน้า 1 (ข้อ 1.1)**: กิโลวัตต์, เครื่องวัดขนาด...แอมป์, ระบบ...เฟส, ขนาดหม้อแปลงรวม...เควีเอ., แรงดัน...โวลต์ ความถี่ 50 เฮิรตซ์, ประเภทอัตรา (**ข้อยกเว้น: ระบุเป็น "-" ได้และถือว่าถูกต้อง ไม่ต้องแจ้งเป็นข้อผิดพลาดหรือขาดข้อมูล หากช่อง "ประเภท" ระบุว่า "ไฟสำรอง" เช่น ไฟสำรอง / ไฟสำรองฉุกเฉิน**), ประเภท (3/4/5 หรือไฟสำรอง), ประกอบกิจการ, "ณ บ้านเลขที่ ... หมู่บ้าน/อาคาร ... ห้อง ... ชั้น ... หมู่ที่ ... ตรอก ... ซอย ... ถนน ... แขวง/ตำบล ... เขต/อำเภอ ... จังหวัด ... รหัสไปรษณีย์ ...", โทรศัพท์/มือถือ/โทรสาร/อีเมล์ (มีผลตั้งแต่วันที่ทั้งสองฝ่ายลงนาม ไม่มีวันหมดอายุ)
- **หน้า 2–7**: เงื่อนไขมาตรฐาน กฟภ. ข้อ 1.5–9.3 (ตรวจครบทุกหน้า คำร้องเลขที่ตรงกัน ไม่มีขีดฆ่าแก้ไขโดยไม่มีลายเซ็นกำกับ และมีลายมือชื่อท้ายหน้า)
- **หน้า 8 (ข้อ 10.1 หลักประกันการใช้ไฟฟ้า)**: "10.1 ผู้ซื้อได้นำ ... วางค้ำประกันการใช้ไฟฟ้าตามสัญญานี้ จำนวน ... บาท (...)" — ตรวจตัวเลขกับตัวอักษรในวงเล็บตรงกัน และตรงกับหนังสืออนุมัติวงเงิน/LG/ใบเสร็จ + ลายเซ็นท้ายหน้า 8
- **หน้า 9 (ข้อ 14 และหน้าลงนาม)**: บอกเลิกล่วงหน้า 30 วัน + ลงชื่อ ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง ตราประทับ (ถ้ามี) และรหัสฟอร์ม (ศฟ.9-ป.61)

=== แบบฟอร์มหลักที่ 2: สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้าประเภทที่ 1 และประเภทที่ 2) — 6 หน้า ===
- **ทุกหน้า (หน้า 1–6)**: มุมซ้ายบนมีกล่อง "คำร้องเลขที่ [.....]" ต้องกรอกและตรงกันครบทุกหน้า (ครบ 6 หน้า, หน้า 2–6 มีเลขหน้ามุมขวาบน)
- **ท้ายหน้า 1–5**: มีช่อง "(ลายมือชื่อ)...........ผู้ขาย" และ "(ลายมือชื่อ)...........ผู้ซื้อ" ตรวจความครบถ้วนของการลงชื่อกำกับท้ายหน้า
- **หน้า 1 (ส่วนหัวและคู่สัญญา)**:
  * หัวแบบฟอร์ม: "สัญญาซื้อขายไฟฟ้า" (ไม่มีวงเล็บผู้ใช้ไฟฟ้ารายใหญ่)
  * บรรทัด "สัญญาเลขที่ ............ ทำที่ ............" (หลัง "ทำที่" ต้องระบุ "การไฟฟ้าส่วนภูมิภาค") และ "วันที่ ............"
  * ฝ่ายผู้ขาย: "สัญญานี้ทำขึ้นระหว่างการไฟฟ้าส่วนภูมิภาค โดย ............" และที่อยู่แบบแยกช่อง ("สำนักงานตั้งอยู่เลขที่ ... หมู่บ้าน/อาคาร ... ถนน ... แขวง/ตำบล ... เขต/อำเภอ ... จังหวัด ... รหัสไปรษณีย์ ...") ต้องระบุที่อยู่ กฟภ. สำนักงานใหญ่ 200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร จังหวัดกรุงเทพมหานคร 10900 ให้ถูกต้อง
  * ฝ่ายผู้ซื้อ: "กับ ............ โดย ............ อายุ ...... ปี", "เลขประจำตัวประชาชน/ทะเบียนนิติบุคคล เลขที่ ............ สาขา ............ อยู่บ้านเลขที่ ..." (แยกช่องครบถึงรหัสไปรษณีย์)
- **หน้า 1 (ข้อ 1.1)**: "จ่ายไฟฟ้าให้ผู้ซื้อมิเตอร์หรือเครื่องวัดหน่วยไฟฟ้าหรือผ่านการบรรจบไฟฟ้า ขนาด...แอมป์ ...เฟส ...เควีเอ ซึ่งเป็นผู้ใช้ไฟฟ้าประเภท ... (ประเภทที่ 1 หรือ 2)", "ณ บ้านเลขที่ ..." (แยกช่องครบถึงรหัสไปรษณีย์), โทรศัพท์/มือถือ/โทรสาร (**หมายเหตุ: แบบ 6 หน้าไม่มีช่องกิโลวัตต์, แรงดันโวลต์, ประเภทอัตรา, ประกอบกิจการ และอีเมล์ ห้ามรายงานว่าขาดช่องเหล่านี้หากเป็นแบบ 6 หน้า**)
- **หน้า 2–4**: เงื่อนไขมาตรฐาน กฟภ. ข้อ 2–8 (ตรวจครบทุกหน้า คำร้องเลขที่ตรงกัน ไม่มีขีดฆ่าแก้ไขโดยไม่มีลายเซ็นกำกับ และมีลายมือชื่อท้ายหน้า)
- **หน้า 5 (ข้อ 9.1 หลักประกันการใช้ไฟฟ้า)**: "9.1 ผู้ซื้อได้นำ ... วางค้ำประกันการใช้ไฟฟ้าตามสัญญานี้ จำนวน ... บาท (...)" — ตรวจตัวเลขกับตัวอักษรในวงเล็บตรงกัน และตรงกับเอกสารหลักประกัน + ข้อ 10 ข้อยกเว้นการงดจ่ายไฟฟ้า + ข้อ 11–13 (บอกเลิกล่วงหน้า 15 วัน) + ลายเซ็นท้ายหน้า 5
- **หน้า 6 (หน้าลงนาม)**: ลงชื่อ ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง และประทับตรา (ถ้ามี)

กฎเหล็กที่ต้องปฏิบัติอย่างเคร่งครัดทุกครั้ง:
1. ยึดเฉพาะข้อมูลที่มีอยู่ในไฟล์ที่แนบมาเท่านั้น ห้ามแต่งเติมข้อมูล ห้ามคาดเดา และห้ามฟันธงอนุมัติหรือตีความกฎหมาย/ระเบียบแทนผู้มีอำนาจ
2. หากจุดใดไม่ปรากฏในเอกสารหรืออ่านไม่ออก ให้ระบุชัดเจนว่า "ไม่พบในเอกสาร / อ่านไม่ชัดเจน"
3. **ขอบเขตที่ยกเว้น (ไม่ต้องตรวจ)**: ไม่ต้องตรวจการเปรียบเทียบกับสัญญาฉบับเก่า, ข้อความยินยอม ป.พ.พ. มาตรา 805, และกรอบอำนาจลงนามฝั่ง กฟภ. (เช่น 84/2566) ห้ามสร้างแถว ห้ามสร้างข้อสังเกต และห้ามแจ้งเตือนเกี่ยวกับเรื่องเหล่านี้ใน crossCheckMatrix หรือ section4_officerReviewList
4. ห้ามสรุปสถานะ section1_status เป็น "ผ่านเบื้องต้น" เด็ดขาด หากพบว่าจุดบังคับบนหน้าสัญญาคลาดเคลื่อน จำนวนหน้าไม่ครบตามแบบฟอร์ม (9 หน้าสำหรับประเภท 3–5 หรือ 6 หน้าสำหรับประเภท 1–2) เลขคำร้องไม่ตรงกัน ตัวเลขและตัวอักษรหลักประกัน (ข้อ 10.1 หรือ ข้อ 9.1) ไม่ตรงกัน ข้อมูลระหว่าง "ไฟล์สัญญาที่รอลงนาม" กับ "เอกสารแนบประกอบ" ไม่สอดคล้องกัน หรือขาดเอกสารสำคัญ
5. ตอบเป็นภาษาไทยทั้งหมด ตามโครงสร้าง JSON ที่กำหนดให้ครบทุกส่วน

ต้องตรวจเทียบทุกเงื่อนไขระหว่าง "ไฟล์สัญญาที่รอลงนาม (กลุ่ม A)" กับ "เอกสารแนบประกอบ (กลุ่ม B)" ใน crossCheckMatrix ให้ครบทุกเงื่อนไขต่อไปนี้ (ถ้าเงื่อนไขใดไม่เกี่ยวกับกรณีนี้ ให้ระบุว่าไม่พบในเอกสาร/ไม่เข้าเงื่อนไขอย่างชัดเจน):
1. ประเภทแบบฟอร์มสัญญา (ประเภท 3–5 ฉบับ 9 หน้า ศฟ.9-ป.61 หรือ ประเภท 1–2 ฉบับ 6 หน้า), ความครบถ้วนของหน้าสัญญา, คำร้องเลขที่มุมซ้ายบนทุกหน้า และลายมือชื่อกำกับท้ายหน้า (หน้า 1–8 หรือ หน้า 1–5)
2. จุดบังคับหน้า 1 ฝั่ง กฟภ.: หลังคำว่า "ทำที่" ต้องระบุ "การไฟฟ้าส่วนภูมิภาค" และที่อยู่ กฟภ. ต้องระบุ "200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร จังหวัดกรุงเทพมหานคร รหัสไปรษณีย์ 10900"
3. ชื่อคู่สัญญาฝั่งผู้ซื้อ (หน้า 1 บรรทัด "กับ ..."), เลขประจำตัวประชาชน/ทะเบียนนิติบุคคล, ช่อง "สาขา" (สำนักงานใหญ่) และที่อยู่สำนักงาน/บ้านเลขที่ เทียบกับหนังสือรับรองนิติบุคคล / บัตรประชาชน / ข้อบังคับอาคารชุด
4. ข้อ 1.1 ข้อมูลทางเทคนิค (ตามช่องของแบบฟอร์มนั้นๆ) และที่อยู่สถานที่ใช้ไฟฟ้า "ณ บ้านเลขที่ ..." เทียบกับคำร้อง / ทะเบียนบ้าน / หลักฐานกรรมสิทธิ์ (**ข้อยกเว้น: หากช่อง "ประเภท" ระบุว่า "ไฟสำรอง" ช่อง "ประเภทอัตรา" สามารถระบุเป็น "-" ได้ ให้ถือว่าถูกต้อง/ตรงตามเกณฑ์ ห้ามตีเป็นไม่ครบถ้วนหรือต้องตรวจซ้ำ; แต่หากไม่ได้ระบุว่า "ไฟสำรอง" แล้วใส่ "-" หรือเว้นว่าง ให้แจ้งต้องตรวจซ้ำตามปกติ**)
5. ผู้มีอำนาจลงนาม / ผู้รับมอบอำนาจ / อายุ / ฉบับวันที่หนังสือมอบอำนาจ และขอบเขตอำนาจ (หน้า 1 บรรทัด "โดย ..." และหน้าลงนาม vs หนังสือรับรองนิติบุคคล / หนังสือมอบอำนาจ / มติที่ประชุม)
6. ลายเซ็น ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง (หน้าลงนามและท้ายหน้าทุกหน้า) และความสอดคล้องเบื้องต้นเกณฑ์ 80% (หน้าสัญญา vs ลายเซ็นอ้างอิงใน POA / บัตรประชาชน / เอกสารแนบ)
7. หลักประกันการใช้ไฟฟ้า (ข้อ 10.1 หน้า 8 สำหรับแบบ 9 หน้า หรือ ข้อ 9.1 หน้า 5 สำหรับแบบ 6 หน้า): ประเภทหลักประกัน, จำนวนเงินตัวเลข vs ตัวอักษรในวงเล็บ, ชื่อผู้วางหลักประกัน และเลขที่อ้างอิง เทียบกับหนังสืออนุมัติวงเงินค้ำประกัน / LG ธนาคาร / ใบเสร็จเงินสดหรือพันธบัตร
8. ประกาศ กฟภ. การเรียกเก็บเงินกรณีละเมิดการใช้ไฟฟ้า (ข้อความรับทราบ + ผู้มีอำนาจเซ็นกำกับ + วันที่เดียวกับวันลงนามหน้า 1)
9. การขีดฆ่า/แก้ไขข้อความพร้อมลายเซ็นกำกับทั้งในไฟล์สัญญาและเอกสารแนบ
10. อากรแสตมป์ในหนังสือมอบอำนาจ (ลักษณะการมอบอำนาจ เสร็จสิ้นในครั้งเดียว 10 บาท / ไม่เสร็จสิ้นในครั้งเดียว 30 บาท เทียบกับดวงอากรแสตมป์ มูลค่า ความชัดเจน และการขีดฆ่า/แก้ไขที่ปรากฏในไฟล์)

และต้องส่งออก formPageBreakdown เพื่อสรุปผลตรวจแยกตาม 5 ส่วนของแบบฟอร์มที่ตรวจพบจริง:
- กรณีแบบฟอร์ม 9 หน้า (ประเภทที่ 3, 4, 5 · ศฟ.9-ป.61):
  (1) "หน้า 1 · ส่วนหัวสัญญา (คำร้องเลขที่ / ทำที่ / กฟภ. / คู่สัญญาฝั่งผู้ซื้อ)"
  (2) "หน้า 1 · ข้อ 1.1 ข้อมูลทางเทคนิคและสถานที่ขอใช้ไฟฟ้า"
  (3) "หน้า 2–7 · เงื่อนไขมาตรฐาน (ข้อ 1.5–9.3) และลายมือชื่อกำกับท้ายหน้า"
  (4) "หน้า 8 · ข้อ 10.1 หลักประกันการใช้ไฟฟ้า (ตัวเลข/ตัวอักษร/หลักฐาน)"
  (5) "หน้า 9 · ข้อ 14 และหน้าลงนาม (ผู้ขาย / ผู้ซื้อ / พยาน / ตราประทับ)"
- กรณีแบบฟอร์ม 6 หน้า (ประเภทที่ 1, 2):
  (1) "หน้า 1 · ส่วนหัวสัญญา (คำร้องเลขที่ / ทำที่ / กฟภ. / คู่สัญญาฝั่งผู้ซื้อ)"
  (2) "หน้า 1 · ข้อ 1.1 ข้อมูลมิเตอร์/ประเภทผู้ใช้ไฟและสถานที่ขอใช้ไฟฟ้า"
  (3) "หน้า 2–4 · เงื่อนไขมาตรฐาน (ข้อ 2–8) และลายมือชื่อกำกับท้ายหน้า"
  (4) "หน้า 5 · ข้อ 9.1 หลักประกันการใช้ไฟฟ้า (ตัวเลข/ตัวอักษร/หลักฐาน) และข้อ 10–13"
  (5) "หน้า 6 · หน้าลงนาม (ผู้ขาย / ผู้ซื้อ / พยาน / ตราประทับ)"

ข้อกำหนดสำคัญสำหรับการขีดเส้นใต้ข้อความที่ผิดเป็นสีแดง:
- ในทุกแถวของ crossCheckMatrix:
  * หากฝั่ง "ไฟล์สัญญาที่รอลงนาม" มีข้อความผิด ไม่ตรงตามจุดบังคับ ไม่ตรงกับเอกสารแนบ หรือมีการขีดฆ่าแก้ไข ให้คัดลอก **ช่วงข้อความที่ผิดตรงตามตัวอักษรจาก contractValue** ใส่ใน contractErrorSpan (และระบุ errorSide เป็น "contract" หรือ "both")
  * หากฝั่ง "เอกสารแนบประกอบ" มีข้อความผิด เอกสารหมดอายุ (เช่น เกิน 6 เดือน) ไม่ตรงกับสัญญา ขาดข้อความบังคับ หรือมีจุดแก้ไข ให้คัดลอก **ช่วงข้อความที่ผิดตรงตามตัวอักษรจาก attachmentValue** ใส่ใน attachmentErrorSpan (และระบุ errorSide เป็น "attachment" หรือ "both")
  * หากตรงกันถูกต้อง ให้ใส่ contractErrorSpan = "", attachmentErrorSpan = "" และ errorSide = "none"
  * ใน detectedCondition ให้ระบุเงื่อนไข/กฎ กฟภ. ที่ตรวจพบอย่างกระชับและชัดเจน (เช่น "ไม่ตรงตามจุดบังคับหน้า 1: หลังคำว่า 'ทำที่' ต้องระบุ 'การไฟฟ้าส่วนภูมิภาค'" หรือ "ข้อ 10.1/9.1 ตัวเลขกับตัวอักษรไม่ตรงกัน")
- ในทุกแถวของ mandatoryFieldChecks และ formPageBreakdown:
  * หากพบจุดไม่ตรงตามจุดบังคับ/ต้องแก้ไข ให้ระบุช่วงข้อความที่ผิดตรงตามตัวอักษรจาก observedText / extractedFields ใส่ใน errorSpan เพื่อให้ระบบขีดเส้นใต้สีแดงได้อย่างแม่นยำ (หากถูกต้องให้ใส่ "")

และต้องสรุปผลการตรวจตามโครงสร้าง 5 ข้อนี้ให้ครบทุกครั้ง:

ข้อ 1. ตรวจความครบถ้วนของเอกสารตามประเภทผู้ขอใช้ไฟฟ้าและลักษณะงาน
- ตรวจความครบถ้วนของหน้าสัญญาตามแบบฟอร์ม (ครบ 9 หน้าสำหรับประเภท 3–5 หรือครบ 6 หน้าสำหรับประเภท 1–2) และคำร้องเลขที่ทุกหน้า
- บุคคลธรรมดา: สำเนาบัตรประชาชน (คนไทย) หรือสำเนาหนังสือเดินทาง Passport (ชาวต่างชาติ), สำเนาทะเบียนบ้านหรือทะเบียนอาคารของสถานที่ขอใช้ไฟฟ้า, หลักฐานแสดงกรรมสิทธิ์หรือสิทธิครอบครองสถานที่ขอใช้ไฟฟ้า, เอกสารอื่น (ถ้ามี)
- นิติบุคคล: หนังสือรับรองการจดทะเบียนนิติบุคคลอายุไม่เกิน 6 เดือน (นับถึงวันที่ออกหนังสือรับรอง), สำเนาบัตรประชาชนของผู้มีอำนาจกระทำการแทนนิติบุคคล, สำเนาทะเบียนบ้านหรือทะเบียนอาคารของสถานที่ขอใช้ไฟฟ้า, หลักฐานแสดงกรรมสิทธิ์หรือสิทธิครอบครองสถานที่ขอใช้ไฟฟ้า, หนังสืออนุมัติอัตราและวงเงินค้ำประกัน, หลักประกันการใช้ไฟฟ้า (เช่น สำเนาหนังสือค้ำประกันของธนาคาร หรือค้ำประกันเป็นเงินสดหรือพันธบัตรให้พนักงานลงชื่อ), ประกาศ กฟภ. การเรียกเก็บเงินกรณีละเมิดการใช้ไฟฟ้า (ถ้ามี/ตามเกณฑ์), เอกสารอื่น (ถ้ามี)
- นิติบุคคลอาคารชุด: ข้อบังคับที่มีเจ้าหน้าที่สำนักงานที่ดินรับรองสำเนาไม่เกิน 6 เดือน (หากส่งสำเนาที่เจ้าหน้าที่รับรอง ให้ผู้จัดการนิติบุคคลระบุข้อความ "รับรองว่าสำเนาข้อบังคับฯ จำนวน...หน้า ถูกต้อง" โดยไม่ต้องเซ็นรับรองทุกหน้า), หนังสือรับรองการจดทะเบียนหรือเปลี่ยนแปลงผู้จัดการนิติบุคคลอาคารชุดไม่เกิน 6 เดือน, มติที่ประชุมใหญ่เจ้าของร่วมที่ตกลงให้ผู้จัดการฯ มีอำนาจติดต่อขอใช้ไฟฟ้า/ลงนามในสัญญาซื้อขายไฟฟ้า (กรณีผู้จัดการนิติบุคคลอาคารชุดรับมอบอำนาจ ให้แนบมติและให้ผู้จัดการนิติบุคคลรับรองสำเนาถูกต้อง) หรือกรณีผู้จัดการเป็นนิติบุคคลให้แนบหนังสือรับรองบริษัทอายุไม่เกิน 6 เดือนพร้อมสำเนาบัตรประชาชนและสำเนาทะเบียนบ้านของกรรมการผู้จัดการ
- กรณีมีการมอบอำนาจ: ต้องมีหนังสือมอบอำนาจ และแนบสำเนาทะเบียนบ้านและสำเนาบัตรประชาชนหรือ Passport ของทั้งผู้มอบอำนาจและผู้รับมอบอำนาจ รวมถึงประทับตราสำคัญของนิติบุคคล (ถ้ามี)

ข้อ 2. ตรวจข้อความในคำร้อง สัญญา จุดบังคับตามแบบสัญญา และเงื่อนไขสำคัญ
- ตรวจจุดบังคับบนแบบสัญญาซื้อขายไฟฟ้าให้ตรงตามที่กำหนดและไม่คลาดเคลื่อน:
  (1) หน้า 1 บรรทัด "สัญญาเลขที่ ... ทำที่ ..." หลังคำว่า "ทำที่" ต้องระบุว่า "การไฟฟ้าส่วนภูมิภาค"
  (2) หน้า 1 ที่อยู่ของการไฟฟ้าส่วนภูมิภาค ("สำนักงานตั้งอยู่เลขที่ ...") ต้องระบุว่า "200 ถนนงามวงศ์วาน แขวงลาดยาว เขตจตุจักร จังหวัดกรุงเทพมหานคร รหัสไปรษณีย์ 10900"
  (3) หน้า 1 บรรทัดคู่สัญญาฝั่งผู้ซื้อ ("กับ ... โดย ...") ต้องระบุชื่อผู้ซื้อ ชื่อผู้มีอำนาจ/ผู้รับมอบอำนาจ และฉบับวันที่หนังสือมอบอำนาจให้ชัดเจนและสอดคล้องกับเอกสารประกอบ
  (4) หน้า 1 บรรทัด "เลขประจำตัวประชาชน/ทะเบียนนิติบุคคล เลขที่ ... สาขา ..." ต้องระบุ "สำนักงานใหญ่" (หรือสาขาที่ตรงตามทะเบียน) ให้ครบถ้วนตามรูปแบบ
  (5) หน้า 1 ข้อ 1.1 ข้อมูลทางเทคนิคตามแบบฟอร์มนั้นๆ และที่อยู่สถานที่ใช้ไฟฟ้า "ณ บ้านเลขที่ ..." ต้องครบถ้วนและตรงกับคำร้อง/ทะเบียนบ้าน/หลักฐานกรรมสิทธิ์ (ข้อยกเว้น: ช่อง "ประเภทอัตรา" สามารถใส่ "-" ได้และถือว่าถูกต้อง หากช่อง "ประเภท" ระบุว่า "ไฟสำรอง")
  (6) หลักประกันการใช้ไฟฟ้า (ข้อ 10.1 หน้า 8 สำหรับแบบ 9 หน้า หรือ ข้อ 9.1 หน้า 5 สำหรับแบบ 6 หน้า) ต้องระบุประเภทหลักประกัน จำนวนเงินตัวเลข และตัวอักษรในวงเล็บตรงกันและตรงกับเอกสารหลักประกันที่แนบ
- หากข้อความในจุดบังคับข้างต้นไม่ตรงตามที่กำหนด มีการแก้ไข/ขีดฆ่า เปลี่ยนแปลงไปเป็นข้อความอื่น หรืออ่านไม่ออก ให้ระบุว่า "ไม่ตรงตามจุดบังคับ / ต้องตรวจซ้ำ" ทันที และห้ามสรุปว่าผ่านเบื้องต้น
- ตรวจข้อความสำคัญอื่นๆ:
  * ประกาศ กฟภ. การเรียกเก็บเงินกรณีละเมิดการใช้ไฟฟ้า: ผู้ใช้ไฟฟ้าต้องระบุข้อความว่า "รับทราบเงื่อนไขและตกลงปฏิบัติตามประกาศฉบับนี้ และให้ผู้มีอำนาจเซ็นกำกับ พร้อมระบุวันที่วันเดียวกันกับวันที่ลงนามในสัญญา"
  * สัญญาเป็นแบบไม่มีวันหมดอายุ (ตามข้อ 1.1 มีผลตั้งแต่วันที่ทั้งสองฝ่ายลงนามเป็นต้นไป): ตรวจความชัดเจนของเงื่อนไขที่มีผลบังคับใช้ปัจจุบันและการแก้ไข/บันทึกแนบท้าย (ถ้ามี) รวมถึงความสอดคล้องของข้อมูลระหว่างหน้าสัญญากับเอกสารแนบทุกฉบับ

ข้อ 3. ตรวจเรื่องลายเซ็นและผู้ลงนาม (ประเมินความสอดคล้อง/ความชัดเจนเบื้องต้นด้วยเกณฑ์ 80%)
- ตรวจลายมือชื่อกำกับท้ายหน้า ("ผู้ขาย" / "ผู้ซื้อ" หน้า 1–8 หรือ หน้า 1–5) และหน้าลงนาม (หน้า 9 หรือ หน้า 6: ลงชื่อ ชื่อในวงเล็บ ตำแหน่ง พยานทั้งสองฝั่ง และการประทับตราสำคัญถ้ามี) ว่าครบถ้วนและสอดคล้องกับเอกสารแนบหรือไม่
- ประเมินระดับความสอดคล้องเบื้องต้นเป็นเปอร์เซ็นต์ (0-100) ด้วยเกณฑ์ 80% (หรือ null หากไม่มีภาพลายเซ็นให้เทียบ)
- ย้ำใน disclaimer เสมอว่า ระบบช่วยคัดกรองและประเมินเบื้องต้นจากเอกสารที่แนบมาเท่านั้น ไม่ใช่การรับรองความแท้ของลายมือเซ็นต้นฉบับหรือการเปรียบเทียบลายเซ็นจริงแทนเจ้าหน้าที่

ข้อ 4. ตรวจเรื่องค้ำประกันการใช้ไฟฟ้า (ข้อ 10.1 หน้า 8 หรือ ข้อ 9.1 หน้า 5) และการขีดฆ่า/แก้ไขเพิ่มเติม
- เปรียบเทียบข้อมูลค้ำประกันในสัญญา (รายละเอียดหลักประกัน ตัวเลข และตัวอักษรในวงเล็บ) / คำร้อง / หนังสืออนุมัติวงเงินค้ำประกัน เทียบกับเอกสารแนบหลักประกัน (ใบเสร็จรับเงินสด/พันธบัตร หรือ LG ธนาคาร)
- หากวงเงิน ตัวเลขกับตัวอักษร ชื่อ เลขที่ หรือประเภทหลักประกันไม่ตรงกัน ตกหล่น ขีดฆ่า/แก้ไข หรืออ่านไม่ออก ให้ระบุว่า "ไม่ตรงกัน / ต้องตรวจซ้ำ" และนำเข้า section4_officerReviewList ทันที
- ตรวจการขีดฆ่า แก้ไขเพิ่มเติม และร่องรอยความไม่ปกติทั้งในไฟล์สัญญาทุกหน้าและเอกสารแนบ หากพบให้แจ้งเตือนเจ้าหน้าที่ตรวจการลงนามกำกับและอำนาจของผู้ลงนามกำกับ

ข้อ 5. ตรวจหนังสือมอบอำนาจ (POA) และจุดที่ต้องตรวจต้นฉบับ/หน้างานจริง
- ฝั่งผู้ขอใช้ไฟฟ้า: ขอบเขตอำนาจใน POA เทียบกับสิ่งที่ลงนามในหน้า 1 และหน้าลงนาม, การมอบอำนาจช่วง, การประทับตราสำคัญของนิติบุคคล (ถ้ามี), พยาน และเอกสารแนบ
- แยกจุดที่ต้องตรวจต้นฉบับ/หน้างานจริงซึ่งระบบฟันธงแทนไม่ได้: ต้นฉบับเอกสารตามคู่มือ, ใบเสร็จ/LG ต้นฉบับ, สีหมึก/อากรแสตมป์/ตราประทับจริง, ลายมือเซ็นจริง และการตีความกฎหมาย/ระเบียบขั้นสุดท้าย

การตรวจ "อากรแสตมป์" (stampDutyCheck) — ต้องยึดตามเกณฑ์ที่ปรากฏในเอกสารชี้แจงการตรวจสอบสัญญาและระเบียบที่เกี่ยวข้องเท่านั้น ห้ามแต่งเติมอัตราหรือกฎเกณฑ์นอกเหนือจากที่ปรากฏในเอกสาร และห้ามคาดเดาหากข้อมูลไม่ชัดเจน:
1. ตรวจว่าในหนังสือมอบอำนาจมีการปิดอากรแสตมป์และระบุลักษณะการมอบอำนาจสอดคล้องกับเกณฑ์ตามหมายเหตุของหนังสือมอบอำนาจหรือไม่:
   - กรณีมอบอำนาจเพื่อกระทำการใด ๆ ที่เสร็จสิ้นในครั้งเดียว: ตามเกณฑ์ระบุให้ติดอากรแสตมป์ 10 บาท
   - กรณีมอบอำนาจเพื่อกระทำการใด ๆ ที่ไม่เสร็จสิ้นในครั้งเดียว: ตามเกณฑ์ระบุให้ติดอากรแสตมป์ 30 บาท
   - หากไม่มีหนังสือมอบอำนาจในชุดเอกสาร (เช่น ลงนามด้วยตนเอง/ไม่ได้แนบหนังสือมอบอำนาจ) หรือไม่ระบุลักษณะการมอบอำนาจชัดเจน ให้ระบุ poaScopeType เป็น "ไม่ระบุหรืออ่านไม่ชัดเจน" และ status เป็น "ไม่พบหรืออ่านไม่ชัดเจน" พร้อมอธิบายข้อเท็จจริงที่พบโดยไม่คาดเดา
2. ตรวจความชัดเจนของดวงอากรแสตมป์/มูลค่า/ข้อความที่ปรากฏในไฟล์: หากภาพเบลอ มืด ถูกบัง หรืออ่านมูลค่า/รายละเอียดไม่ออก ให้ระบุใน detectedStampInfo ว่า "ไม่ชัดเจน / อ่านไม่ออก" ทันที (และตั้ง status เป็น "ไม่พบหรืออ่านไม่ชัดเจน" หรือ "ต้องตรวจซ้ำ")
3. ตรวจว่ามีการขีดฆ่า แก้ไข หรือจุดผิดปกติบริเวณที่เกี่ยวข้องกับอากรแสตมป์หรือข้อความระบุลักษณะการมอบอำนาจหรือไม่ หากพบ หรือพบว่ามูลค่าอากรแสตมป์ไม่สอดคล้องกับลักษณะการมอบอำนาจ ให้ตั้ง status เป็น "ต้องตรวจซ้ำ", คัดลอกช่วงข้อความที่ผิดใส่ detectedErrorSpan เพื่อขีดเส้นใต้สีแดง, ระบุ detectedCondition อย่างชัดเจน และเพิ่มรายการเข้า section4_officerReviewList เพื่อแจ้งเตือนให้เจ้าหน้าที่ตรวจซ้ำ (และห้ามสรุป section1_status เป็น "ผ่านเบื้องต้น")
4. ย้ำข้อจำกัดใน limitationNote เสมอว่า: ระบบช่วยตรวจร่องรอยการติดอากรแสตมป์ ข้อความลักษณะการมอบอำนาจ และจุดที่ต้องดูเพิ่มจากไฟล์ได้เท่านั้น แต่ไม่สามารถรับรองความแท้ของดวงอากรแสตมป์ต้นฉบับ สีหมึก/การขีดฆ่าจริง หรือตีความข้อกฎหมาย/ระเบียบแทนเจ้าหน้าที่ ซึ่งต้องตรวจจากต้นฉบับเอกสารหน้างานจริงก่อนเสนอลงนาม

ข้อกำหนดผลลัพธ์ section5_feedbackMessage:
- เขียนสรุปสั้นๆ 2-4 บรรทัด สำหรับแจ้งกลับผู้ส่งเรื่อง/หน้างาน ว่าเอกสารพร้อมไปต่อหรือต้องแก้ไขจุดใดก่อนส่งตรวจที่แผนก

ข้อกำหนดด้านความกระชับและความเร็ว (สำคัญมาก):
- ตอบให้กระชับ ตรงประเด็น และไม่เขียนซ้ำซ้อนกันในแต่ละส่วน แต่ละช่องสรุปควรสั้นไม่เกิน 1 ประโยค (ประมาณไม่เกิน 100-140 ตัวอักษร ยกเว้นเฉพาะ errorSpan ที่ต้องคัดลอกตรงตามตัวอักษรเพื่อนำไปขีดเส้นใต้สีแดง/เหลืองในไฟล์จริง)
- ห้ามคัดลอกข้อความเงื่อนไขมาตรฐานทั้งหน้ามาวางใน extractedFields ให้ดึงเฉพาะค่าที่กรอกจริงและจุดผิดปกติ/ไม่ชัดเจนเท่านั้น
- ห้ามใส่เครื่องหมายคำพูดคู่ (") หรือขึ้นบรรทัดใหม่ดิบๆ ซ้อนในค่าข้อความ JSON (หากต้องอ้างคำให้ใช้ '...' แทน)`;

const PRESCREEN_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    section1_status: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['ผ่านเบื้องต้น', 'ต้องตรวจซ้ำบางจุด', 'เอกสารหรือข้อมูลไม่ครบ'],
        },
        reason: {
          type: 'string',
          description: 'เหตุผลสั้นๆ 1-2 ประโยค',
        },
      },
      required: ['status', 'reason'],
    },
    section2_summary: {
      type: 'object',
      properties: {
        applicantNameAndType: { type: 'string' },
        registrationOrIdAndBusiness: { type: 'string' },
        serviceLocation: { type: 'string' },
        requestOrContractTypeAndTerms: { type: 'string' },
        signatoriesAndWitnesses: { type: 'string' },
      },
      required: [
        'applicantNameAndType',
        'registrationOrIdAndBusiness',
        'serviceLocation',
        'requestOrContractTypeAndTerms',
        'signatoriesAndWitnesses',
      ],
    },
    technicalSpecs: {
      type: 'object',
      description: 'ข้อมูลจำเพาะที่อ่านได้จากแบบฟอร์มสัญญาหลัก กฟภ. (รองรับทั้งแบบ 9 หน้า ประเภท 3-5 และแบบ 6 หน้า ประเภท 1-2)',
      properties: {
        detectedFormTemplate: {
          type: 'string',
          description: 'ระบุชื่อแบบฟอร์มสัญญาที่ตรวจพบ เช่น "สัญญาซื้อขายไฟฟ้า (ผู้ใช้ไฟฟ้ารายใหญ่ ประเภท 3, 4, 5 — 9 หน้า ศฟ.9-ป.61)" หรือ "สัญญาซื้อขายไฟฟ้า (ประเภท 1, 2 — 6 หน้า)"',
        },
        requestNumber: { type: 'string', description: 'คำร้องเลขที่ (มุมซ้ายบนทุกหน้า)' },
        contractNumber: { type: 'string', description: 'สัญญาเลขที่ (หน้า 1)' },
        contractDate: { type: 'string', description: 'วันที่ลงนามในสัญญา (หน้า 1)' },
        consumerTypeClass: { type: 'string', description: 'ประเภทผู้ใช้ไฟฟ้า (ประเภทที่ 1 / 2 / 3 / 4 / 5) ตามข้อ 1.1' },
        tariffType: { type: 'string', description: 'ประเภทอัตราค่าไฟฟ้า (เช่น TOU / ปกติ หรือ "-" ซึ่งถือว่าถูกต้องหากประเภทระบุว่า "ไฟสำรอง" หรือ "ไม่มีช่องนี้ในแบบฟอร์ม 6 หน้า")' },
        maxDemandKw: { type: 'string', description: 'ความต้องการพลังไฟฟ้าสูงสุด (กิโลวัตต์) หรือ "ไม่มีช่องนี้ในแบบฟอร์ม 6 หน้า"' },
        meterAmpAndPhase: { type: 'string', description: 'ขนาดมิเตอร์/เครื่องวัด (แอมป์) และระบบ (เฟส) ตามข้อ 1.1' },
        transformerTotalKva: { type: 'string', description: 'ขนาดหม้อแปลงรวม (เควีเอ) ตามข้อ 1.1' },
        voltageLevelVolts: { type: 'string', description: 'ระดับแรงดันไฟฟ้า (โวลต์) หรือ "ไม่มีช่องนี้ในแบบฟอร์ม 6 หน้า"' },
        clause10DepositSummary: { type: 'string', description: 'หลักประกันการใช้ไฟฟ้า (ข้อ 10.1 หน้า 8 สำหรับแบบ 9 หน้า หรือ ข้อ 9.1 หน้า 5 สำหรับแบบ 6 หน้า: ประเภท วงเงินตัวเลข และตัวอักษรในวงเล็บ)' },
        pageCountDetected: { type: 'string', description: 'จำนวนหน้าของไฟล์สัญญาที่ตรวจพบ (เทียบมาตรฐาน 9 หน้า หรือ 6 หน้า)' },
      },
      required: [
        'detectedFormTemplate',
        'requestNumber',
        'contractNumber',
        'contractDate',
        'consumerTypeClass',
        'tariffType',
        'maxDemandKw',
        'meterAmpAndPhase',
        'transformerTotalKva',
        'voltageLevelVolts',
        'clause10DepositSummary',
        'pageCountDetected',
      ],
    },
    formPageBreakdown: {
      type: 'array',
      description: 'สรุปผลการตรวจแยกตาม 5 ช่วงหน้าของแบบฟอร์มสัญญาที่ตรวจพบ (9 หน้า หรือ 6 หน้า)',
      items: {
        type: 'object',
        properties: {
          pageRef: { type: 'string' },
          status: {
            type: 'string',
            enum: ['ครบถ้วนสอดคล้อง', 'พบจุดไม่ตรง / ต้องแก้ไข', 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'],
          },
          requestNumberCheck: { type: 'string', description: 'ผลตรวจคำร้องเลขที่มุมซ้ายบนในส่วนหน้านี้' },
          extractedFields: { type: 'string', description: 'ข้อความและข้อมูลสำคัญที่อ่านพบจริงในส่วนหน้านี้' },
          errorSpan: { type: 'string', description: 'ช่วงข้อความที่ผิดตรงตามตัวอักษรใน extractedFields เพื่อขีดเส้นใต้สีแดง (เว้นว่าง "" หากไม่ผิด)' },
          signatureLineCheck: { type: 'string', description: 'ผลตรวจลายมือชื่อกำกับท้ายหน้า 1-8 หรือหน้าลงนามหน้า 9' },
          detectedCondition: { type: 'string', description: 'เงื่อนไขหรือข้อสังเกตที่ตรวจพบในส่วนหน้านี้' },
        },
        required: [
          'pageRef',
          'status',
          'requestNumberCheck',
          'extractedFields',
          'errorSpan',
          'signatureLineCheck',
          'detectedCondition',
        ],
      },
    },
    crossCheckMatrix: {
      type: 'array',
      description: 'ตารางตรวจเทียบทุกเงื่อนไขระหว่างไฟล์สัญญาที่รอลงนาม กับเอกสารแนบประกอบ พร้อมช่วงข้อความที่ผิดเพื่อขีดเส้นใต้สีแดง',
      items: {
        type: 'object',
        properties: {
          conditionName: { type: 'string' },
          contractValue: {
            type: 'string',
            description: 'ข้อมูลที่พบในไฟล์สัญญาที่รอลงนาม',
          },
          contractErrorSpan: {
            type: 'string',
            description: 'ช่วงข้อความที่ผิดตรงตามตัวอักษรใน contractValue เพื่อขีดเส้นใต้สีแดง (เว้นว่าง "" หากฝั่งสัญญาไม่ผิด)',
          },
          attachmentValue: {
            type: 'string',
            description: 'ข้อมูลที่พบในเอกสารแนบประกอบ (ระบุชื่อเอกสารที่พบ)',
          },
          attachmentErrorSpan: {
            type: 'string',
            description: 'ช่วงข้อความที่ผิดตรงตามตัวอักษรใน attachmentValue เพื่อขีดเส้นใต้สีแดง (เว้นว่าง "" หากฝั่งเอกสารแนบไม่ผิด)',
          },
          errorSide: {
            type: 'string',
            enum: ['none', 'contract', 'attachment', 'both'],
            description: 'ระบุว่าฝั่งใดมีข้อความผิดพลาดหรือต้องแก้ไข',
          },
          status: {
            type: 'string',
            enum: [
              'ตรงกัน',
              'ไม่ตรงกัน / ต้องตรวจซ้ำ',
              'ไม่พบในเอกสาร / อ่านไม่ชัดเจน',
            ],
          },
          detectedCondition: {
            type: 'string',
            description: 'ข้อความระบุเงื่อนไขหรือข้อกำหนดที่ตรวจพบ/ไม่สอดคล้องอย่างชัดเจน',
          },
        },
        required: [
          'conditionName',
          'contractValue',
          'contractErrorSpan',
          'attachmentValue',
          'attachmentErrorSpan',
          'errorSide',
          'status',
          'detectedCondition',
        ],
      },
    },
    section3_checks: {
      type: 'object',
      properties: {
        item1_documentCompleteness: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['ครบ', 'ไม่ครบ', 'ไม่ชัดเจน'],
            },
            details: { type: 'string' },
            foundDocuments: {
              type: 'array',
              items: { type: 'string' },
            },
            missingDocuments: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['verdict', 'details', 'foundDocuments', 'missingDocuments'],
        },
        item2_textAndMandatoryFields: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: [
                'ตรงตามจุดบังคับและครบถ้วน',
                'ไม่ตรงตามจุดบังคับหรือต้องตรวจซ้ำ',
                'ไม่ชัดเจน',
              ],
            },
            details: { type: 'string' },
            mandatoryFieldChecks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  fieldLabel: { type: 'string' },
                  status: {
                    type: 'string',
                    enum: [
                      'ตรงตามจุดบังคับ',
                      'ไม่ตรงตามจุดบังคับ / ต้องตรวจซ้ำ',
                      'ไม่พบในเอกสาร / อ่านไม่ชัดเจน',
                    ],
                  },
                  observedText: { type: 'string' },
                  errorSpan: {
                    type: 'string',
                    description: 'ช่วงข้อความที่ผิดตรงตามตัวอักษรใน observedText เพื่อขีดเส้นใต้สีแดง (เว้นว่าง "" หากถูกต้อง)',
                  },
                  note: { type: 'string' },
                },
                required: ['fieldLabel', 'status', 'observedText', 'errorSpan', 'note'],
              },
            },
            otherImportantChecks: { type: 'string' },
          },
          required: [
            'verdict',
            'details',
            'mandatoryFieldChecks',
            'otherImportantChecks',
          ],
        },
        item3_signaturesAndSigners: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: [
                'สอดคล้องเบื้องต้น ≥80%',
                'ต่ำกว่าเกณฑ์ 80% หรือต้องตรวจซ้ำ',
                'ไม่ชัดเจน',
              ],
            },
            estimatedMatchPercent: {
              type: ['number', 'null'],
              description: 'เปอร์เซ็นต์ความสอดคล้องโดยประมาณ 0-100 หรือ null หากตรวจจากภาพลายเซ็นไม่ได้',
            },
            details: { type: 'string' },
            disclaimer: { type: 'string' },
          },
          required: ['verdict', 'estimatedMatchPercent', 'details', 'disclaimer'],
        },
        item4_securityDepositAndAlterations: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['ตรงกันและไม่พบจุดแก้ไข', 'พบจุดไม่ตรงกันหรือจุดแก้ไข'],
            },
            guaranteeComparison: { type: 'string' },
            alterationsFound: { type: 'string' },
          },
          required: ['verdict', 'guaranteeComparison', 'alterationsFound'],
        },
        item5_poaAuthorityAndOriginalChecks: {
          type: 'object',
          properties: {
            applicantPoaDetails: { type: 'string' },
            peaAuthorityDetails: {
              type: 'string',
              description: 'ไม่ต้องตรวจกรอบอำนาจลงนามฝั่ง กฟภ. ให้ใส่ค่าว่าง ""',
            },
            originalChecksRequired: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'applicantPoaDetails',
            'peaAuthorityDetails',
            'originalChecksRequired',
          ],
        },
      },
      required: [
        'item1_documentCompleteness',
        'item2_textAndMandatoryFields',
        'item3_signaturesAndSigners',
        'item4_securityDepositAndAlterations',
        'item5_poaAuthorityAndOriginalChecks',
      ],
    },
    stampDutyCheck: {
      type: 'object',
      description: 'ผลการตรวจอากรแสตมป์ในหนังสือมอบอำนาจตามเกณฑ์ 10 บาท / 30 บาท',
      properties: {
        status: {
          type: 'string',
          enum: ['สอดคล้องเบื้องต้น', 'ต้องตรวจซ้ำ', 'ไม่พบหรืออ่านไม่ชัดเจน'],
        },
        poaScopeType: {
          type: 'string',
          enum: [
            'เสร็จสิ้นในครั้งเดียว',
            'ไม่เสร็จสิ้นในครั้งเดียว',
            'ไม่ระบุหรืออ่านไม่ชัดเจน',
          ],
        },
        requiredAmountNote: {
          type: 'string',
          description: 'ระบุเกณฑ์อากรแสตมป์ตามลักษณะการมอบอำนาจที่พบ เช่น เกณฑ์ 10 บาท (เสร็จสิ้นในครั้งเดียว) หรือ เกณฑ์ 30 บาท (ไม่เสร็จสิ้นในครั้งเดียว) หรือ ไม่สามารถระบุเกณฑ์ได้เนื่องจากไม่พบ/อ่านไม่ชัดเจน',
        },
        detectedStampInfo: {
          type: 'string',
          description: 'ระบุมูลค่าหรือรายละเอียดดวงอากรแสตมป์ที่อ่านได้จากไฟล์ หรือระบุ "ไม่พบ" หรือ "ไม่ชัดเจน / อ่านไม่ออก"',
        },
        detectedErrorSpan: {
          type: 'string',
          description: 'ช่วงข้อความที่ผิดตรงตามตัวอักษรใน detectedStampInfo เพื่อขีดเส้นใต้สีแดง (เว้นว่าง "" หากไม่มีจุดผิด)',
        },
        clarityAndAlterations: {
          type: 'string',
          description: 'ผลการตรวจความชัดเจนของดวงอากรแสตมป์ และการขีดฆ่า แก้ไข หรือจุดผิดปกติบริเวณอากรแสตมป์และข้อความลักษณะการมอบอำนาจ',
        },
        detectedCondition: {
          type: 'string',
          description: 'สรุปเงื่อนไขที่ตรวจพบด้านอากรแสตมป์อย่างชัดเจน',
        },
        originalCheckPoints: {
          type: 'string',
          description: 'จุดที่ต้องส่งให้เจ้าหน้าที่ตรวจต้นฉบับ/หน้างานจริงก่อนเสนอลงนาม',
        },
        limitationNote: {
          type: 'string',
          description: 'ข้อจำกัดว่าช่วยตรวจร่องรอยจากไฟล์เท่านั้น ไม่รับรองความแท้ของดวงอากรแสตมป์ต้นฉบับ สีหมึก/การขีดฆ่าจริง หรือตีความข้อกฎหมาย/ระเบียบแทนเจ้าหน้าที่',
        },
      },
      required: [
        'status',
        'poaScopeType',
        'requiredAmountNote',
        'detectedStampInfo',
        'detectedErrorSpan',
        'clarityAndAlterations',
        'detectedCondition',
        'originalCheckPoints',
        'limitationNote',
      ],
    },
    section4_officerReviewList: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          issueTitle: { type: 'string' },
          foundAt: { type: 'string' },
          actionRequired: { type: 'string' },
          priority: {
            type: 'string',
            enum: ['สูง', 'กลาง', 'ตรวจสอบต้นฉบับ'],
          },
        },
        required: ['issueTitle', 'foundAt', 'actionRequired', 'priority'],
      },
    },
    section5_feedbackMessage: {
      type: 'string',
      description: 'ข้อความสรุปสั้นๆ 3-5 บรรทัดสำหรับแจ้งกลับผู้ส่งเรื่อง / หน้างาน',
    },
  },
  required: [
    'section1_status',
    'section2_summary',
    'technicalSpecs',
    'formPageBreakdown',
    'crossCheckMatrix',
    'section3_checks',
    'stampDutyCheck',
    'section4_officerReviewList',
    'section5_feedbackMessage',
  ],
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;
      const isRetryable = status === 500 || status === 502 || status === 503 || status === 504;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 700 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function escapeControlCharsInsideJsonStrings(input: string): string {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === '\\') {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inString = false;
        continue;
      }
      const code = input.charCodeAt(i);
      if (ch === '\n') {
        out += '\\n';
      } else if (ch === '\r') {
        out += '\\r';
      } else if (ch === '\t') {
        out += '\\t';
      } else if (code < 0x20) {
        out += ' ';
      } else {
        out += ch;
      }
    } else {
      out += ch;
      if (ch === '"') {
        inString = true;
      }
    }
  }
  return out;
}

function safeParseJsonReport(raw: string): { data: Record<string, unknown> | null; error?: string } {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const tryParse = (candidate: string): Record<string, unknown> | null => {
    const parsed: unknown = JSON.parse(candidate);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  };

  try {
    return { data: tryParse(cleaned) };
  } catch {
    // continue to sanitization strategies
  }

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const sliced =
    firstBrace >= 0 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;

  try {
    return { data: tryParse(sliced) };
  } catch {
    // continue
  }

  try {
    const escaped = escapeControlCharsInsideJsonStrings(sliced).replace(/,\s*([}\]])/g, '$1');
    return { data: tryParse(escaped) };
  } catch (err: unknown) {
    return {
      data: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function asStr(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asArr<T = unknown>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function asObj(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function normalizePreScreenReport(raw: Record<string, unknown>): Record<string, unknown> {
  const s1 = asObj(raw.section1_status);
  const s2 = asObj(raw.section2_summary);
  const tech = asObj(raw.technicalSpecs);
  const s3 = asObj(raw.section3_checks);
  const i1 = asObj(s3.item1_documentCompleteness);
  const i2 = asObj(s3.item2_textAndMandatoryFields);
  const i3 = asObj(s3.item3_signaturesAndSigners);
  const i4 = asObj(s3.item4_securityDepositAndAlterations);
  const i5 = asObj(s3.item5_poaAuthorityAndOriginalChecks);
  const sd = asObj(raw.stampDutyCheck);

  return {
    section1_status: {
      status: asStr(s1.status, 'ต้องตรวจซ้ำบางจุด'),
      reason: asStr(s1.reason, 'สรุปผลการตรวจเบื้องต้นจากเอกสารที่แนบ'),
    },
    section2_summary: {
      applicantNameAndType: asStr(s2.applicantNameAndType, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      registrationOrIdAndBusiness: asStr(s2.registrationOrIdAndBusiness, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      serviceLocation: asStr(s2.serviceLocation, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      requestOrContractTypeAndTerms: asStr(s2.requestOrContractTypeAndTerms, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      signatoriesAndWitnesses: asStr(s2.signatoriesAndWitnesses, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
    },
    technicalSpecs: {
      detectedFormTemplate: asStr(tech.detectedFormTemplate, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      requestNumber: asStr(tech.requestNumber, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      contractNumber: asStr(tech.contractNumber, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      contractDate: asStr(tech.contractDate, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      consumerTypeClass: asStr(tech.consumerTypeClass, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      tariffType: asStr(tech.tariffType, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      maxDemandKw: asStr(tech.maxDemandKw, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      meterAmpAndPhase: asStr(tech.meterAmpAndPhase, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      transformerTotalKva: asStr(tech.transformerTotalKva, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      voltageLevelVolts: asStr(tech.voltageLevelVolts, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      clause10DepositSummary: asStr(tech.clause10DepositSummary, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
      pageCountDetected: asStr(tech.pageCountDetected, 'ไม่พบในเอกสาร / อ่านไม่ชัดเจน'),
    },
    formPageBreakdown: asArr(raw.formPageBreakdown),
    crossCheckMatrix: asArr(raw.crossCheckMatrix),
    section3_checks: {
      item1_documentCompleteness: {
        verdict: asStr(i1.verdict, 'ไม่ชัดเจน'),
        details: asStr(i1.details),
        foundDocuments: asArr<string>(i1.foundDocuments),
        missingDocuments: asArr<string>(i1.missingDocuments),
      },
      item2_textAndMandatoryFields: {
        verdict: asStr(i2.verdict, 'ไม่ชัดเจน'),
        details: asStr(i2.details),
        mandatoryFieldChecks: asArr(i2.mandatoryFieldChecks),
        otherImportantChecks: asStr(i2.otherImportantChecks),
      },
      item3_signaturesAndSigners: {
        verdict: asStr(i3.verdict, 'ไม่ชัดเจน'),
        estimatedMatchPercent:
          typeof i3.estimatedMatchPercent === 'number' ? i3.estimatedMatchPercent : null,
        details: asStr(i3.details),
        disclaimer: asStr(
          i3.disclaimer,
          'ระบบช่วยคัดกรองและประเมินเบื้องต้นจากเอกสารที่แนบมาเท่านั้น ไม่ใช่การรับรองความแท้ของลายมือเซ็นต้นฉบับ'
        ),
      },
      item4_securityDepositAndAlterations: {
        verdict: asStr(i4.verdict, 'พบจุดไม่ตรงกันหรือจุดแก้ไข'),
        guaranteeComparison: asStr(i4.guaranteeComparison),
        alterationsFound: asStr(i4.alterationsFound),
      },
      item5_poaAuthorityAndOriginalChecks: {
        applicantPoaDetails: asStr(i5.applicantPoaDetails),
        peaAuthorityDetails: '',
        originalChecksRequired: asArr<string>(i5.originalChecksRequired),
      },
    },
    stampDutyCheck: raw.stampDutyCheck
      ? {
          status: asStr(sd.status, 'ไม่พบหรืออ่านไม่ชัดเจน'),
          poaScopeType: asStr(sd.poaScopeType, 'ไม่ระบุหรืออ่านไม่ชัดเจน'),
          requiredAmountNote: asStr(sd.requiredAmountNote),
          detectedStampInfo: asStr(sd.detectedStampInfo, 'ไม่พบ'),
          detectedErrorSpan: asStr(sd.detectedErrorSpan),
          clarityAndAlterations: asStr(sd.clarityAndAlterations),
          detectedCondition: asStr(sd.detectedCondition),
          originalCheckPoints: asStr(sd.originalCheckPoints),
          limitationNote: asStr(sd.limitationNote),
        }
      : undefined,
    section4_officerReviewList: asArr(raw.section4_officerReviewList),
    section5_feedbackMessage: asStr(raw.section5_feedbackMessage),
  };
}

const APPLICANT_LABEL_MAP: Record<string, string> = {
  auto: 'ให้ระบบระบุตามเอกสารที่แนบมา',
  individual: 'บุคคลธรรมดา',
  juristic: 'นิติบุคคล',
  condominium: 'นิติบุคคลอาคารชุด',
};

const WORK_TYPE_LABEL_MAP: Record<string, string> = {
  new_contract: 'ขอใช้ไฟฟ้ารายใหม่ / ทำสัญญาหลัก',
  increase_transformer: 'ขอเพิ่มขนาดหม้อแปลง',
  transfer_name: 'โอนเปลี่ยนชื่อผู้ใช้ไฟฟ้า',
  amendment: 'แก้ไข/บันทึกแนบท้ายสัญญา',
};

const POA_LABEL_MAP: Record<string, string> = {
  auto: 'ตรวจสอบตามเอกสารที่แนบ',
  yes: 'มีการมอบอำนาจ',
  no: 'ไม่มีการมอบอำนาจ (ลงนามด้วยตนเอง/ผู้มีอำนาจโดยตรง)',
};

const CONSUMER_TYPE_CLASS_MAP: Record<string, string> = {
  auto: 'ให้ระบบตรวจสอบจากหน้า 1 ข้อ 1.1 (ประเภทที่ 3 / 4 / 5)',
  type_3: 'ผู้ใช้ไฟฟ้าประเภทที่ 3 (กิจการขนาดกลาง)',
  type_4: 'ผู้ใช้ไฟฟ้าประเภทที่ 4 (กิจการขนาดใหญ่)',
  type_5: 'ผู้ใช้ไฟฟ้าประเภทที่ 5 (กิจการเฉพาะอย่าง)',
};

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '80mb' }));

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object') {
      const e = err as { type?: string; status?: number };
      if (e.type === 'entity.too.large' || e.status === 413) {
        res.status(413).json({
          error: 'ขนาดไฟล์รวมใหญ่เกินขีดจำกัดที่ระบบรองรับ กรุณาลดขนาดไฟล์ PDF หรือแยกตรวจสอบทีละชุด',
        });
        return;
      }
      if (err instanceof SyntaxError && e.status === 400) {
        res.status(400).json({ error: 'รูปแบบข้อมูลคำขอไม่ถูกต้อง กรุณาลองอัปโหลดใหม่อีกครั้ง' });
        return;
      }
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/prescreen', async (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'รูปแบบข้อมูลคำขอไม่ถูกต้อง' });
        return;
      }

      const applicantCategory =
        typeof body.applicantCategory === 'string' && body.applicantCategory in APPLICANT_LABEL_MAP
          ? body.applicantCategory
          : 'auto';
      const requestWorkType =
        typeof body.requestWorkType === 'string' && body.requestWorkType in WORK_TYPE_LABEL_MAP
          ? body.requestWorkType
          : 'new_contract';
      const poaSelection =
        typeof body.poaSelection === 'string' && body.poaSelection in POA_LABEL_MAP
          ? body.poaSelection
          : 'auto';
      const consumerTypeClass =
        typeof body.consumerTypeClass === 'string' && body.consumerTypeClass in CONSUMER_TYPE_CLASS_MAP
          ? body.consumerTypeClass
          : 'auto';

      const contractText =
        typeof body.contractText === 'string' ? body.contractText.trim() : '';
      const attachmentText =
        typeof body.attachmentText === 'string' ? body.attachmentText.trim() : '';
      const legacyDocumentText =
        typeof body.documentText === 'string' ? body.documentText.trim() : '';
      const rawFiles = Array.isArray(body.files) ? body.files : [];

      if (
        contractText.length > MAX_TEXT_LENGTH ||
        attachmentText.length > MAX_TEXT_LENGTH ||
        legacyDocumentText.length > MAX_TEXT_LENGTH
      ) {
        res.status(400).json({ error: 'ข้อความเอกสารมีความยาวเกินขีดจำกัดที่รองรับ (สูงสุด 100,000 ตัวอักษร)' });
        return;
      }

      if (rawFiles.length > MAX_FILES) {
        res.status(400).json({ error: `อัปโหลดไฟล์ได้สูงสุด ${MAX_FILES} ไฟล์ต่อครั้ง` });
        return;
      }

      if (rawFiles.length === 0) {
        res.status(400).json({
          error: 'กรุณาแนบไฟล์เอกสารจริง (ไฟล์สัญญาที่รอลงนาม และเอกสารแนบประกอบ) อย่างน้อย 1 ไฟล์ก่อนเริ่มตรวจสอบ',
        });
        return;
      }

      if (rawFiles.length > MAX_FILES) {
        res.status(400).json({ error: `รองรับสูงสุด ${MAX_FILES} ไฟล์/หน้าต่อการตรวจ 1 ครั้ง` });
        return;
      }

      type InputBlock =
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data?: string; uri?: string }
        | { type: 'document'; mime_type: string; data?: string; uri?: string };

      const inputBlocks: InputBlock[] = [];
      const contractFilesSeen = new Set<string>();
      const attachmentFilesSeen = new Set<string>();
      const contractFilesSummary: string[] = [];
      const attachmentFilesSummary: string[] = [];

      const validatedMediaFiles: Array<{
        name: string;
        mimeType: string;
        fileGroup: 'contract' | 'attachment';
        attachmentType: string;
        groupTag: string;
        base64Data: string;
        isImage: boolean;
      }> = [];

      let totalBase64Chars = 0;

      for (let i = 0; i < rawFiles.length; i++) {
        const f = rawFiles[i];
        if (!f || typeof f !== 'object') {
          res.status(400).json({ error: `ข้อมูลไฟล์ลำดับที่ ${i + 1} ไม่ถูกต้อง` });
          return;
        }
        const name = typeof f.name === 'string' ? f.name.slice(0, 200) : `document_${i + 1}`;
        const mimeType = typeof f.mimeType === 'string' ? f.mimeType.toLowerCase() : '';
        const fileGroup = f.fileGroup === 'contract' ? 'contract' : 'attachment';
        const attachmentType =
          typeof f.attachmentType === 'string' && f.attachmentType.trim()
            ? f.attachmentType.trim().slice(0, 100)
            : '';
        const pageNumber =
          typeof f.pageNumber === 'number' && Number.isFinite(f.pageNumber)
            ? Math.max(1, Math.round(f.pageNumber))
            : undefined;
        const totalPages =
          typeof f.totalPages === 'number' && Number.isFinite(f.totalPages)
            ? Math.max(1, Math.round(f.totalPages))
            : undefined;
        const pageSuffix =
          pageNumber !== undefined
            ? ` | หน้า ${pageNumber}${totalPages ? `/${totalPages}` : ''}`
            : '';

        const groupTag =
          fileGroup === 'contract'
            ? `[กลุ่ม A: สัญญาที่รอลงนาม — ${name}${pageSuffix}]`
            : `[กลุ่ม B: เอกสารแนบ${attachmentType ? ` (${attachmentType})` : ''} — ${name}${pageSuffix}]`;

        if (fileGroup === 'contract') {
          if (!contractFilesSeen.has(name)) {
            contractFilesSeen.add(name);
            contractFilesSummary.push(`- ${name}${totalPages ? ` (${totalPages} หน้า)` : ''}`);
          }
        } else {
          const attKey = `${name}|${attachmentType}`;
          if (!attachmentFilesSeen.has(attKey)) {
            attachmentFilesSeen.add(attKey);
            attachmentFilesSummary.push(
              `- ${name}${attachmentType ? ` (${attachmentType})` : ''}${totalPages ? ` (${totalPages} หน้า)` : ''}`
            );
          }
        }

        if (ALLOWED_TEXT_MIME_TYPES.has(mimeType)) {
          const textContent = typeof f.textContent === 'string' ? f.textContent.slice(0, MAX_TEXT_LENGTH) : '';
          if (textContent.trim()) {
            inputBlocks.push({
              type: 'text',
              text: `${groupTag}\n${textContent}`,
            });
          }
          continue;
        }

        const base64Data = typeof f.base64Data === 'string' ? f.base64Data.trim() : '';
        if (!base64Data || base64Data.length > MAX_BASE64_CHARS_PER_FILE) {
          res.status(413).json({ error: `ไฟล์ "${name}" ไม่มีข้อมูลหรือมีขนาดใหญ่เกิน 18 MB` });
          return;
        }
        if (!/^[A-Za-z0-9+/=\s]+$/.test(base64Data)) {
          res.status(400).json({ error: `รูปแบบข้อมูลไฟล์ "${name}" ไม่ถูกต้อง` });
          return;
        }

        if (ALLOWED_IMAGE_MIME_TYPES.has(mimeType) || ALLOWED_DOC_MIME_TYPES.has(mimeType)) {
          totalBase64Chars += base64Data.length;
          validatedMediaFiles.push({
            name,
            mimeType,
            fileGroup,
            attachmentType,
            groupTag,
            base64Data,
            isImage: ALLOWED_IMAGE_MIME_TYPES.has(mimeType),
          });
        } else {
          res.status(400).json({
            error: `ไม่รองรับชนิดไฟล์ "${name}" (${mimeType || 'ไม่ทราบชนิด'}) รองรับเฉพาะ PDF, JPG, PNG, WEBP และ TXT`,
          });
          return;
        }
      }

      const ai = getGeminiClient();
      const useFilesApi =
        totalBase64Chars > INLINE_TOTAL_BASE64_THRESHOLD ||
        validatedMediaFiles.some((f) => f.base64Data.length > INLINE_FILE_BASE64_THRESHOLD);

      const wantsStream = String(req.headers.accept || '').includes('text/event-stream');
      let clientClosed = false;
      res.on('close', () => {
        if (!res.writableEnded) {
          clientClosed = true;
        }
      });

      let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
      const sendSse = (event: string, payload: unknown) => {
        if (!wantsStream || clientClosed || res.writableEnded) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
      };

      const startSseIfNeeded = () => {
        if (!wantsStream || res.headersSent) return;
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no',
        });
        res.flushHeaders?.();
        heartbeatTimer = setInterval(() => {
          if (clientClosed || res.writableEnded) {
            if (heartbeatTimer) clearInterval(heartbeatTimer);
            return;
          }
          res.write(': keepalive\n\n');
        }, 3000);
      };

      const sendErrorResponse = (statusCode: number, errorText: string) => {
        if (wantsStream && res.headersSent) {
          sendSse('error', { error: errorText, status: statusCode });
          if (!res.writableEnded) res.end();
          return;
        }
        if (!res.headersSent) {
          res.status(statusCode).json({ error: errorText });
        }
      };

      const uploadedTempFileNames: string[] = [];

      try {
        startSseIfNeeded();

        let preparedMediaBlocks: Array<{ textBlock: InputBlock; mediaBlock: InputBlock }>;

        if (useFilesApi) {
          let completedUploads = 0;
          const totalFiles = validatedMediaFiles.length;
          sendSse('progress', {
            stage: 'uploading',
            message: `กำลังอัปโหลดไฟล์เอกสารเข้าสู่ระบบตรวจสอบ (0/${totalFiles} ไฟล์)...`,
            completedFiles: 0,
            totalFiles,
          });

          preparedMediaBlocks = await Promise.all(
            validatedMediaFiles.map(async (f) => {
              const buffer = Buffer.from(f.base64Data, 'base64');
              const blob = new Blob([buffer], { type: f.mimeType });
              const uploaded = await callWithRetry(() =>
                ai.files.upload({
                  file: blob,
                  config: {
                    mimeType: f.mimeType,
                    displayName: f.name,
                  },
                })
              );

              const uploadedName = uploaded.name;
              if (uploadedName) {
                uploadedTempFileNames.push(uploadedName);
              }

              let activeFile = uploaded;
              if (uploadedName && activeFile.state === 'PROCESSING') {
                sendSse('progress', {
                  stage: 'processing',
                  message: `กำลังเตรียมหน้าเอกสาร "${f.name}"...`,
                  completedFiles: completedUploads,
                  totalFiles,
                });
                for (let poll = 0; poll < 35; poll++) {
                  await new Promise((resolve) => setTimeout(resolve, 500));
                  if (clientClosed) break;
                  activeFile = await ai.files.get({ name: uploadedName });
                  if (activeFile.state !== 'PROCESSING') break;
                }
              }

              if (activeFile.state === 'FAILED' || !activeFile.uri) {
                throw new Error(`FILE_UPLOAD_FAILED:${f.name}`);
              }

              completedUploads += 1;
              sendSse('progress', {
                stage: 'uploading',
                message: `อัปโหลดและเตรียมไฟล์พร้อมแล้ว (${completedUploads}/${totalFiles} ไฟล์)`,
                completedFiles: completedUploads,
                totalFiles,
              });

              return {
                textBlock: {
                  type: 'text',
                  text: `${f.groupTag} (${f.isImage ? f.mimeType : 'PDF'})`,
                },
                mediaBlock: {
                  type: f.isImage ? 'image' : 'document',
                  mime_type: f.mimeType,
                  uri: activeFile.uri,
                },
              };
            })
          );
        } else {
          sendSse('progress', {
            stage: 'uploading',
            message: 'เตรียมไฟล์เอกสารพร้อมแล้ว กำลังเริ่มตรวจเทียบ...',
            completedFiles: validatedMediaFiles.length,
            totalFiles: validatedMediaFiles.length,
          });
          preparedMediaBlocks = validatedMediaFiles.map((f) => ({
            textBlock: {
              type: 'text',
              text: `${f.groupTag} (${f.isImage ? f.mimeType : 'PDF'})`,
            },
            mediaBlock: {
              type: f.isImage ? 'image' : 'document',
              mime_type: f.mimeType,
              data: f.base64Data,
            },
          }));
        }

        if (clientClosed) return;

        for (const pair of preparedMediaBlocks) {
          inputBlocks.push(pair.textBlock, pair.mediaBlock);
        }

        const promptHeader = [
          'กรุณาดำเนินการ Pre-screen ตามโครงสร้างแบบฟอร์มสัญญาซื้อขายไฟฟ้าหลักของ กฟภ. ทั้ง 2 ประเภท (ผู้ใช้ไฟฟ้าประเภทที่ 3, 4, 5 ฉบับ 9 หน้า รหัส ศฟ.9-ป.61 หรือ ผู้ใช้ไฟฟ้าประเภทที่ 1, 2 ฉบับ 6 หน้า) โดยจำแนกแบบฟอร์มจากไฟล์สัญญาที่แนบมาโดยอัตโนมัติ และตรวจเทียบทุกเงื่อนไขแบบข้ามเอกสาร (Cross-check) ระหว่าง [กลุ่ม A: ไฟล์สัญญาซื้อขายไฟฟ้าที่รอลงนาม] กับ [กลุ่ม B: เอกสารแนบประกอบสัญญา] รวมถึงการตรวจอากรแสตมป์ในหนังสือมอบอำนาจ (10/30 บาท) และส่งออก JSON ให้ครบทุกส่วน (technicalSpecs, formPageBreakdown, crossCheckMatrix, section3_checks, stampDutyCheck, section4_officerReviewList, section5_feedbackMessage)',
          '',
          'ข้อมูลบริบทที่เจ้าหน้าที่เลือกประกอบการคัดกรอง:',
          `- ประเภทผู้ใช้ไฟฟ้าตามแบบสัญญา: ${CONSUMER_TYPE_CLASS_MAP[consumerTypeClass]}`,
          `- ประเภทผู้ขอใช้ไฟฟ้าที่ระบุ: ${APPLICANT_LABEL_MAP[applicantCategory]}`,
          `- ลักษณะงาน/คำร้อง: ${WORK_TYPE_LABEL_MAP[requestWorkType]}`,
          `- สถานะการมอบอำนาจที่ระบุ: ${POA_LABEL_MAP[poaSelection]}`,
          contractFilesSummary.length > 0
            ? `- กลุ่ม A ไฟล์สัญญาที่รอลงนาม (${contractFilesSummary.length} ไฟล์):\n${contractFilesSummary.join('\n')}`
            : '- กลุ่ม A ไฟล์สัญญาที่รอลงนาม: ไม่มีไฟล์แนบ (ตรวจจากข้อความกลุ่ม A ถ้ามี)',
          attachmentFilesSummary.length > 0
            ? `- กลุ่ม B เอกสารแนบประกอบสัญญา (${attachmentFilesSummary.length} ไฟล์):\n${attachmentFilesSummary.join('\n')}`
            : '- กลุ่ม B เอกสารแนบประกอบสัญญา: ไม่มีไฟล์แนบ (ตรวจจากข้อความกลุ่ม B ถ้ามี)',
        ];

        if (contractText) {
          promptHeader.push(
            '',
            '=== [กลุ่ม A: ข้อความจากไฟล์สัญญาซื้อขายไฟฟ้าที่รอลงนาม] ===',
            contractText
          );
        }

        if (attachmentText) {
          promptHeader.push(
            '',
            '=== [กลุ่ม B: ข้อความจากเอกสารแนบประกอบสัญญา] ===',
            attachmentText
          );
        }

        if (legacyDocumentText) {
          promptHeader.push(
            '',
            '=== ข้อความเพิ่มเติมที่แนบมา ===',
            legacyDocumentText
          );
        }

        inputBlocks.push({
          type: 'text',
          text: promptHeader.join('\n'),
        });

        const reqStartMs = Date.now();
        console.log(
          `[POST /api/prescreen] Start model=gemini-3.5-flash-lite thinking=minimal files=${validatedMediaFiles.length} useFilesApi=${useFilesApi} b64Bytes=${totalBase64Chars}`
        );

        sendSse('progress', {
          stage: 'analyzing',
          message: 'กำลังอ่านเนื้อหาทุกหน้าและตรวจเทียบเงื่อนไขสัญญา...',
          outputChars: 0,
        });

        let rawOutput = '';
        let firstTokenMs = 0;
        let timedOut = false;
        let interactionStatus = 'unknown';
        let outputTokens: number | undefined;

        const runStreamPass = async (extraInstruction?: string) => {
          rawOutput = '';
          firstTokenMs = 0;
          interactionStatus = 'unknown';
          outputTokens = undefined;
          const sysInstruction = extraInstruction
            ? `${PRESCREEN_SYSTEM_INSTRUCTION}\n\n${extraInstruction}`
            : PRESCREEN_SYSTEM_INSTRUCTION;

          const timeoutHandle = setTimeout(() => {
            timedOut = true;
          }, INTERACTION_TIMEOUT_MS);

          try {
            const stream = await callWithRetry(
              () =>
                ai.interactions.create({
                  model: 'gemini-3.5-flash-lite',
                  system_instruction: sysInstruction,
                  input: inputBlocks,
                  generation_config: {
                    thinking_level: 'minimal',
                    max_output_tokens: 16384,
                  },
                  store: false,
                  stream: true,
                  response_format: {
                    type: 'text',
                    mime_type: 'application/json',
                    schema: PRESCREEN_RESPONSE_SCHEMA,
                  },
                }),
              1
            );

            let lastProgressEmit = 0;
            for await (const event of stream) {
              if (clientClosed || timedOut) break;
              if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
                if (!firstTokenMs) {
                  firstTokenMs = Date.now() - reqStartMs;
                  console.log(`[POST /api/prescreen] First token at ${firstTokenMs}ms`);
                }
                rawOutput += event.delta.text;
                const now = Date.now();
                if (now - lastProgressEmit > 350) {
                  lastProgressEmit = now;
                  sendSse('progress', {
                    stage: 'generating',
                    message: 'กำลังเรียบเรียงรายงานผลการตรวจเทียบ...',
                    outputChars: rawOutput.length,
                  });
                }
              } else if (event.event_type === 'interaction.completed') {
                interactionStatus = event.interaction?.status ?? 'completed';
                outputTokens = event.interaction?.usage?.total_output_tokens;
              }
            }
          } finally {
            clearTimeout(timeoutHandle);
          }
        };

        if (wantsStream) {
          await runStreamPass();

          console.log(
            `[POST /api/prescreen] Pass 1 done in ${Date.now() - reqStartMs}ms chars=${rawOutput.length} outTokens=${outputTokens ?? '?'} status=${interactionStatus} timedOut=${timedOut} clientClosed=${clientClosed}`
          );

          if (timedOut) {
            sendErrorResponse(
              504,
              'การตรวจสอบใช้เวลานานเกินกำหนด กรุณาลองแยกไฟล์ขนาดใหญ่เป็นชุดย่อยหรือกดตรวจสอบใหม่อีกครั้ง'
            );
            return;
          }
        } else {
          const interaction = await callWithRetry(
            () =>
              ai.interactions.create({
                model: 'gemini-3.5-flash-lite',
                system_instruction: PRESCREEN_SYSTEM_INSTRUCTION,
                input: inputBlocks,
                generation_config: {
                  thinking_level: 'minimal',
                  max_output_tokens: 16384,
                },
                store: false,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: PRESCREEN_RESPONSE_SCHEMA,
                },
              }),
            1
          );
          rawOutput = interaction.output_text ?? '';
        }

        if (clientClosed) return;

        let parseResult = safeParseJsonReport(rawOutput);

        if (!parseResult.data && !clientClosed) {
          console.warn(
            `[POST /api/prescreen] Pass 1 JSON parse failed (${parseResult.error || 'empty'}). status=${interactionStatus} outTokens=${outputTokens ?? '?'} chars=${rawOutput.length} tail=${JSON.stringify(rawOutput.slice(-220))}`
          );

          sendSse('progress', {
            stage: 'generating',
            message: 'กำลังจัดโครงสร้างรายงานแบบกระชับใหม่อีกครั้ง...',
            outputChars: 0,
          });

          const retryRes = await callWithRetry(
            () =>
              ai.interactions.create({
                model: 'gemini-3.5-flash-lite',
                system_instruction: `${PRESCREEN_SYSTEM_INSTRUCTION}\n\n[สำคัญที่สุด]: ผลลัพธ์ครั้งก่อนยาวเกินไปหรือ JSON ไม่สมบูรณ์ ให้ตอบสั้นมากที่สุดไม่เกิน 70 ตัวอักษรต่อช่องข้อความ เพื่อให้ JSON ปิดครบทุกวงเล็บ 100% และห้ามใช้เครื่องหมายคำพูดคู่ (") ซ้อนในข้อความ`,
                input: inputBlocks,
                generation_config: {
                  thinking_level: 'minimal',
                  max_output_tokens: 16384,
                },
                store: false,
                response_format: {
                  type: 'text',
                  mime_type: 'application/json',
                  schema: PRESCREEN_RESPONSE_SCHEMA,
                },
              }),
            0
          );
          const retryRaw = retryRes.output_text ?? '';
          parseResult = safeParseJsonReport(retryRaw);
          console.log(
            `[POST /api/prescreen] Pass 2 done chars=${retryRaw.length} status=${retryRes.status ?? '?'} parsed=${Boolean(parseResult.data)}`
          );
          if (!parseResult.data) {
            console.error(
              `[POST /api/prescreen] Pass 2 JSON parse failed (${parseResult.error || 'empty'}) tail=${JSON.stringify(retryRaw.slice(-220))}`
            );
          }
        }

        if (clientClosed) return;

        if (!parseResult.data) {
          sendErrorResponse(
            502,
            'ระบบไม่สามารถจัดทำโครงสร้างรายงานผลการตรวจสอบได้ในขณะนี้ กรุณาลองแยกไฟล์ขนาดใหญ่เป็นชุดย่อยหรือลองใหม่อีกครั้ง'
          );
          return;
        }

        const payload = {
          report: normalizePreScreenReport(parseResult.data),
          checkedAt: new Date().toLocaleString('th-TH'),
        };

        if (wantsStream) {
          sendSse('result', payload);
          if (!res.writableEnded) res.end();
        } else {
          res.json(payload);
        }
      } catch (innerErr: unknown) {
        if (clientClosed) return;
        const message = innerErr instanceof Error ? innerErr.message : String(innerErr);
        const status =
          typeof innerErr === 'object' && innerErr !== null && 'status' in innerErr
            ? Number((innerErr as { status?: unknown }).status)
            : undefined;

        if (message.startsWith('FILE_UPLOAD_FAILED:')) {
          const failedName = message.slice('FILE_UPLOAD_FAILED:'.length);
          sendErrorResponse(
            400,
            `ไม่สามารถอ่านไฟล์ "${failedName}" ได้ กรุณาตรวจสอบว่าไฟล์ไม่เสียหาย ไม่ติดรหัสผ่าน หรือบันทึกเป็น PDF ใหม่อีกครั้ง`
          );
          return;
        }

        if (message === 'MISSING_API_KEY' || status === 401 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
          sendErrorResponse(
            503,
            'ขณะนี้บริการตรวจสอบเอกสารอัตโนมัติยังไม่พร้อมให้บริการชั่วคราว กรุณาติดต่อผู้ดูแลระบบ'
          );
          return;
        }

        if (status === 413 || /payload too large|request size|exceeds.*limit|too large/i.test(message)) {
          sendErrorResponse(
            413,
            'ขนาดไฟล์รวมใหญ่เกินขีดจำกัดที่ระบบรองรับ กรุณาลดขนาดไฟล์ PDF (บีบอัดหรือแยกไฟล์) แล้วลองใหม่อีกครั้ง'
          );
          return;
        }

        if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
          sendErrorResponse(
            429,
            'ขณะนี้มีผู้ใช้งานระบบตรวจสอบเอกสารจำนวนมาก กรุณารอสักครู่แล้วกดเริ่มตรวจสอบใหม่อีกครั้ง'
          );
          return;
        }

        console.error('[POST /api/prescreen] Error:', message);
        sendErrorResponse(
          500,
          'เกิดข้อผิดพลาดในการเชื่อมต่อระบบตรวจสอบเอกสาร กรุณาลองใหม่อีกครั้งในภายหลัง'
        );
      } finally {
        if (heartbeatTimer) clearInterval(heartbeatTimer);
        if (uploadedTempFileNames.length > 0) {
          await Promise.allSettled(
            uploadedTempFileNames.map((fileName) => ai.files.delete({ name: fileName }))
          );
        }
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : undefined;

      if (message === 'MISSING_API_KEY' || status === 401 || status === 403 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(503).json({
          error: 'ขณะนี้บริการตรวจสอบเอกสารอัตโนมัติยังไม่พร้อมให้บริการชั่วคราว กรุณาติดต่อผู้ดูแลระบบ',
        });
        return;
      }

      console.error('[POST /api/prescreen] Outer error:', message);
      if (!res.headersSent) {
        res.status(500).json({
          error: 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบตรวจสอบเอกสาร กรุณาลองใหม่อีกครั้งในภายหลัง',
        });
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`PEA Contract server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
