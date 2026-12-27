import type { CategoryType } from './types';

export interface DefaultCategorySeed {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  subcategories: string[];
}

export const DEFAULT_EXPENSE_CATEGORIES: DefaultCategorySeed[] = [
  { name: 'อาหารมื้อหลัก', type: 'expense', icon: '🍚', color: '#f97316', subcategories: ['มื้อเช้า', 'มื้อกลางวัน', 'มื้อเย็น', 'กับข้าว/ทำกินเอง'] },
  { name: 'เดลิเวอรี่', type: 'expense', icon: '🛵', color: '#fb923c', subcategories: ['GrabFood', 'LINE MAN', 'ShopeeFood', 'Robinhood'] },
  { name: 'กาแฟ & ชา', type: 'expense', icon: '☕', color: '#a16207', subcategories: ['กาแฟ', 'ชานมไข่มุก', 'มัทฉะ/ชา', 'น้ำผลไม้'] },
  { name: 'ขนม & ของว่าง', type: 'expense', icon: '🍰', color: '#ec4899', subcategories: ['เบเกอรี่', 'ไอศกรีม', 'ของหวาน', 'ขนมขบเคี้ยว'] },
  { name: 'บุฟเฟต์ & สังสรรค์', type: 'expense', icon: '🍲', color: '#ef4444', subcategories: ['ชาบู/หมูกระทะ', 'ปิ้งย่าง', 'ร้านอาหารพิเศษ', 'เลี้ยงข้าว'] },
  { name: 'เครื่องดื่มแอลกอฮอล์', type: 'expense', icon: '🍺', color: '#d97706', subcategories: ['เบียร์/ไวน์', 'บาร์/ผับ', 'ปาร์ตี้'] },
  { name: 'ซูเปอร์มาร์เก็ต', type: 'expense', icon: '🛒', color: '#22c55e', subcategories: ['7-Eleven', 'Lotus/Big C', 'Tops/Villa', 'ตลาดสด'] },
  { name: 'ของใช้ในบ้าน', type: 'expense', icon: '🧻', color: '#14b8a6', subcategories: ['น้ำยาซักผ้า/ล้างจาน', 'กระดาษทิชชู่', 'ของใช้ห้องน้ำ', 'อุปกรณ์ครัว'] },
  { name: 'ค่าเช่าบ้าน/คอนโด', type: 'expense', icon: '🏠', color: '#6366f1', subcategories: ['ค่าเช่า', 'ค่าผ่อนบ้าน', 'ค่าส่วนกลาง', 'ค่าที่จอดรถ'] },
  { name: 'ค่าน้ำ-ค่าไฟ', type: 'expense', icon: '💡', color: '#eab308', subcategories: ['ค่าไฟฟ้า', 'ค่าน้ำประปา', 'ค่าแก๊สหุงต้ม'] },
  { name: 'อินเทอร์เน็ต & มือถือ', type: 'expense', icon: '📱', color: '#0ea5e9', subcategories: ['เน็ตบ้าน', 'ค่ามือถือรายเดือน', 'เติมเงิน/แพ็กเสริม'] },
  { name: 'ซ่อมแซม & ตกแต่งบ้าน', type: 'expense', icon: '🛠️', color: '#78716c', subcategories: ['ช่างซ่อม', 'เฟอร์นิเจอร์', 'ต้นไม้/สวน', 'เครื่องใช้ไฟฟ้า'] },
  { name: 'ค่าเดินทางสาธารณะ', type: 'expense', icon: '🚇', color: '#3b82f6', subcategories: ['BTS/MRT/ARL', 'รถเมล์/เรือ', 'รถตู้/รถไฟ'] },
  { name: 'แท็กซี่ & เรียกรถ', type: 'expense', icon: '🚕', color: '#f59e0b', subcategories: ['Grab', 'Bolt', 'Taxi', 'วินมอเตอร์ไซค์'] },
  { name: 'ค่าน้ำมัน/ชาร์จ EV', type: 'expense', icon: '⛽', color: '#dc2626', subcategories: ['เบนซิน/แก๊สโซฮอล์', 'ดีเซล', 'ชาร์จไฟ EV'] },
  { name: 'ทางด่วน & จอดรถ', type: 'expense', icon: '🛣️', color: '#64748b', subcategories: ['Easy Pass/M-Flow', 'ค่าทางด่วน', 'ค่าที่จอดรถ'] },
  { name: 'ดูแลรถยนต์/มอเตอร์ไซค์', type: 'expense', icon: '🚗', color: '#475569', subcategories: ['ล้างรถ', 'เช็กระยะ/ซ่อม', 'ยาง/แบตเตอรี่', 'ภาษี/พ.ร.บ.'] },
  { name: 'ค่าผ่อนรถ', type: 'expense', icon: '🚘', color: '#334155', subcategories: ['งวดรถยนต์', 'งวดมอเตอร์ไซค์'] },
  { name: 'ช้อปปิ้งออนไลน์', type: 'expense', icon: '🛍️', color: '#f97316', subcategories: ['Shopee', 'Lazada', 'TikTok Shop', 'อื่นๆ'] },
  { name: 'เสื้อผ้า & แฟชั่น', type: 'expense', icon: '👕', color: '#a855f7', subcategories: ['เสื้อ/กางเกง', 'รองเท้า', 'กระเป๋า', 'เครื่องประดับ'] },
  { name: 'สกินแคร์ & เครื่องสำอาง', type: 'expense', icon: '💄', color: '#f43f5e', subcategories: ['สกินแคร์', 'เครื่องสำอาง', 'น้ำหอม', 'กันแดด'] },
  { name: 'ตัดผม & เสริมสวย', type: 'expense', icon: '💇', color: '#d946ef', subcategories: ['ตัดผม/ทำสี', 'ทำเล็บ', 'สปา/นวด', 'คลินิกความงาม'] },
  { name: 'แก็ดเจ็ต & อิเล็กทรอนิกส์', type: 'expense', icon: '💻', color: '#0284c7', subcategories: ['มือถือ/แท็บเล็ต', 'คอมพิวเตอร์', 'อุปกรณ์เสริม', 'ซ่อม'] },
  { name: 'สุขภาพ & ยา', type: 'expense', icon: '💊', color: '#10b981', subcategories: ['ค่ายา/ร้านยา', 'วิตามิน/อาหารเสริม', 'ตรวจสุขภาพ'] },
  { name: 'โรงพยาบาล & คลินิก', type: 'expense', icon: '🏥', color: '#059669', subcategories: ['หาหมอทั่วไป', 'ทันตกรรม/ทำฟัน', 'กายภาพบำบัด'] },
  { name: 'ฟิตเนส & กีฬา', type: 'expense', icon: '🏋️', color: '#84cc16', subcategories: ['สมาชิกยิม', 'เทรนเนอร์', 'อุปกรณ์กีฬา', 'ค่าสนาม'] },
  { name: 'ประกันสุขภาพ/ชีวิต', type: 'expense', icon: '🛡️', color: '#0d9488', subcategories: ['ประกันชีวิต', 'ประกันสุขภาพ', 'ประกันอุบัติเหตุ'] },
  { name: 'ประกันรถ & บ้าน', type: 'expense', icon: '📋', color: '#0f766e', subcategories: ['ประกันรถยนต์', 'ประกันอัคคีภัย', 'ประกันเดินทาง'] },
  { name: 'ดูหนัง & บันเทิง', type: 'expense', icon: '🎬', color: '#8b5cf6', subcategories: ['ตั๋วหนัง', 'คอนเสิร์ต/อีเวนต์', 'สวนสนุก/พิพิธภัณฑ์'] },
  { name: 'เกม & งานอดิเรก', type: 'expense', icon: '🎮', color: '#7c3aed', subcategories: ['ซื้อเกม/เติมเกม', 'ของสะสม', 'ถ่ายรูป/ศิลปะ'] },
  { name: 'Subscription & แอป', type: 'expense', icon: '📺', color: '#6366f1', subcategories: ['Netflix/YouTube', 'Spotify/Apple Music', 'iCloud/Google One', 'AI/SaaS'] },
  { name: 'ท่องเที่ยว & ที่พัก', type: 'expense', icon: '✈️', color: '#0ea5e9', subcategories: ['ตั๋วเครื่องบิน', 'โรงแรม/รีสอร์ท', 'ทัวร์/กิจกรรม', 'ของฝาก'] },
  { name: 'หนังสือ & การเรียนรู้', type: 'expense', icon: '📚', color: '#2563eb', subcategories: ['หนังสือ/E-book', 'คอร์สเรียนออนไลน์', 'เวิร์กชอป', 'สอบ/ใบรับรอง'] },
  { name: 'การศึกษา/ค่าเทอม', type: 'expense', icon: '🎓', color: '#1d4ed8', subcategories: ['ค่าเทอม', 'อุปกรณ์การเรียน', 'ค่าเรียนพิเศษ'] },
  { name: 'ครอบครัว & พ่อแม่', type: 'expense', icon: '👨‍👩‍👧', color: '#e11d48', subcategories: ['ให้เงินพ่อแม่', 'ของใช้ลูก', 'เลี้ยงดูครอบครัว'] },
  { name: 'สัตว์เลี้ยง', type: 'expense', icon: '🐶', color: '#f59e0b', subcategories: ['อาหารสัตว์', 'ทรายแมว/ของใช้', 'สัตวแพทย์/วัคซีน', 'กรูมมิ่ง'] },
  { name: 'ของขวัญ & โอกาสพิเศษ', type: 'expense', icon: '🎁', color: '#ec4899', subcategories: ['วันเกิด', 'งานแต่ง/ซอง', 'เทศกาล/ปีใหม่'] },
  { name: 'ทำบุญ & บริจาค', type: 'expense', icon: '🙏', color: '#facc15', subcategories: ['ทำบุญวัด', 'บริจาคมูลนิธิ', 'ช่วยเหลือสังคม'] },
  { name: 'สลาก/ลอตเตอรี่', type: 'expense', icon: '🎟️', color: '#ca8a04', subcategories: ['สลากกินแบ่ง', 'สลากออมสิน/ธ.ก.ส.'] },
  { name: 'ชำระหนี้/บัตรเครดิต', type: 'expense', icon: '💳', color: '#dc2626', subcategories: ['ชำระบัตรเครดิต', 'สินเชื่อส่วนบุคคล', 'หนี้ยืม'] },
  { name: 'ดอกเบี้ย & ค่าธรรมเนียม', type: 'expense', icon: '🏦', color: '#64748b', subcategories: ['ค่าธรรมเนียมธนาคาร', 'ค่าธรรมเนียมบัตร', 'ดอกเบี้ยเงินกู้'] },
  { name: 'ภาษี & ราชการ', type: 'expense', icon: '🏛️', color: '#475569', subcategories: ['ภาษีเงินได้', 'ประกันสังคม', 'ค่าธรรมเนียมราชการ'] },
  { name: 'ซักรีด & ทำความสะอาด', type: 'expense', icon: '🧺', color: '#06b6d4', subcategories: ['ร้านซักรีด', 'ซักแห้ง', 'จ้างแม่บ้าน'] },
  { name: 'ค่าส่งพัสดุ', type: 'expense', icon: '📦', color: '#d97706', subcategories: ['Kerry/Flash/J&T', 'ไปรษณีย์ไทย', 'Lalamove/ขนส่ง'] },
  { name: 'ค่าใช้จ่ายธุรกิจ/งาน', type: 'expense', icon: '💼', color: '#334155', subcategories: ['วัตถุดิบ/สต็อก', 'อุปกรณ์สำนักงาน', 'โฆษณา/การตลาด', 'รับรองลูกค้า'] },
  { name: 'อุปกรณ์งาน & ซอฟต์แวร์', type: 'expense', icon: '🖥️', color: '#4f46e5', subcategories: ['เครื่องเขียน', 'Hosting/Domain', 'Software License'] },
  { name: 'แม่บ้าน/พี่เลี้ยง/ผู้ช่วย', type: 'expense', icon: '🧑‍🔧', color: '#0891b2', subcategories: ['แม่บ้าน', 'พี่เลี้ยงเด็ก', 'ดูแลผู้สูงอายุ'] },
  { name: 'สังคม & ชมรม', type: 'expense', icon: '🤝', color: '#10b981', subcategories: ['ค่าสมาชิก', 'ออกทริปกลุ่ม', 'แชร์ค่าใช้จ่าย'] },
  { name: 'เบ็ดเตล็ด/อื่นๆ', type: 'expense', icon: '📌', color: '#71717a', subcategories: ['ฉุกเฉิน', 'จ่ายแทนเพื่อน', 'ทั่วไป'] },
];

export const DEFAULT_INCOME_CATEGORIES: DefaultCategorySeed[] = [
  { name: 'เงินเดือน', type: 'income', icon: '💰', color: '#10b981', subcategories: ['เงินเดือนประจำ', 'OT/ล่วงเวลา'] },
  { name: 'โบนัส & คอมมิชชั่น', type: 'income', icon: '🎉', color: '#059669', subcategories: ['โบนัสประจำปี', 'คอมมิชชั่น', 'อินเซนทีฟ'] },
  { name: 'ฟรีแลนซ์/รับจ้าง', type: 'income', icon: '🧑‍💻', color: '#14b8a6', subcategories: ['ค่าโปรเจกต์', 'ที่ปรึกษา', 'งานเสริม'] },
  { name: 'รายได้จากธุรกิจ/ขายของ', type: 'income', icon: '🏪', color: '#0ea5e9', subcategories: ['ขายออนไลน์', 'หน้าร้าน', 'กำไรธุรกิจ'] },
  { name: 'เงินปันผล & ดอกเบี้ย', type: 'income', icon: '📈', color: '#22c55e', subcategories: ['ปันผลหุ้น/กองทุน', 'ดอกเบี้ยเงินฝาก', 'ดอกเบี้ยพันธบัตร'] },
  { name: 'กำไรจากการลงทุน', type: 'income', icon: '🚀', color: '#16a34a', subcategories: ['หุ้นไทย/ต่างประเทศ', 'คริปโต', 'ทองคำ'] },
  { name: 'ค่าเช่าที่ได้รับ', type: 'income', icon: '🏢', color: '#3b82f6', subcategories: ['ค่าเช่าบ้าน/คอนโด', 'ค่าเช่าที่ดิน/รถ'] },
  { name: 'เงินคืน/Cashback', type: 'income', icon: '💸', color: '#06b6d4', subcategories: ['Cashback บัตร', 'Refund สินค้า', 'เคลมประกัน'] },
  { name: 'เงินคืนภาษี', type: 'income', icon: '🏛️', color: '#6366f1', subcategories: ['คืนภาษีประจำปี'] },
  { name: 'ขายของมือสอง', type: 'income', icon: '♻️', color: '#84cc16', subcategories: ['เสื้อผ้า/ของใช้', 'แก็ดเจ็ต'] },
  { name: 'ของขวัญ/แต๊ะเอีย/รับเงินช่วย', type: 'income', icon: '🧧', color: '#ef4444', subcategories: ['อั่งเปา/แต๊ะเอีย', 'เงินขวัญถุง', 'คนในครอบครัวให้'] },
  { name: 'คืนเงินยืม', type: 'income', icon: '🤝', color: '#10b981', subcategories: ['เพื่อนคืนเงิน', 'เคลียร์บิลหาร'] },
  { name: 'รางวัล/ถูกลอตเตอรี่', type: 'income', icon: '🏆', color: '#eab308', subcategories: ['สลากกินแบ่ง', 'รางวัล/จับฉลาก'] },
  { name: 'เบี้ยเลี้ยง/ค่าเดินทาง', type: 'income', icon: '🧾', color: '#0d9488', subcategories: ['เบิกบริษัท', 'ค่าอาหาร/น้ำมัน'] },
  { name: 'รายรับอื่นๆ', type: 'income', icon: '✨', color: '#8b5cf6', subcategories: ['ทั่วไป'] },
];

export const ALL_DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DEFAULT_INCOME_CATEGORIES,
];
