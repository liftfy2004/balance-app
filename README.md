# Balance — แอปรายรับรายจ่าย (PWA สำหรับ iOS / Android / PC)

แอปรายรับรายจ่ายแบบ Progressive Web App (PWA) รองรับการใช้งานหลายเครื่อง อ่านสลิปธนาคารไทยด้วย Gemini Vision API แยกบัญชีได้หลายบัญชี จัดการหมวดหมู่/หมวดหมู่ย่อยสลับตำแหน่งได้ วิเคราะห์ Dashboard แบบรวมและแยกบัญชี สร้างกลุ่มหมวดหมู่เองได้ และ Export Excel (.xlsx) 5 Sheets

## วิธีเริ่มต้นใช้งาน

### 1. ตั้งค่าฐานข้อมูล Supabase (ฟรี)
1. สร้างโปรเจกต์ใหม่ที่ [supabase.com](https://supabase.com)
2. เปิดเมนู **SQL Editor** แล้วนำโค้ดทั้งหมดจากไฟล์ `supabase/schema.sql` ไปวางและกด **Run**
3. ไปที่ **Project Settings → API** แล้วคัดลอก:
   - `Project URL` → ใส่ใน `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public key` → ใส่ใน `NEXT_PUBLIC_SUPABASE_ANON_KEY`

### 2. ตั้งค่าไฟล์ `.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-2.0-flash
```

### 3. รันบนเครื่อง
```bash
npm install
npm run dev
```
เปิดเบราว์เซอร์ไปที่ `http://localhost:3000`

### 4. Deploy ขึ้น Vercel เพื่อใช้งานบน iOS หลายเครื่อง
1. Push โค้ดขึ้น GitHub Repository (ไฟล์ `.env.local` ถูกกันไว้ใน `.gitignore` แล้ว)
2. Import โปรเจกต์เข้า [vercel.com](https://vercel.com)
3. ใส่ Environment Variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`)
4. กด Deploy แล้วเปิด URL บน Safari ใน iPhone/iPad
5. กด **แชร์ (Share) → เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)** เพื่อติดตั้งเหมือนแอปจริง

## โครงสร้างฟีเจอร์หลัก
- `/` — Dashboard (รวมทุกบัญชี / แยกบัญชี, รายวัน/รายเดือน/รายปี/กำหนดเอง, Pie Chart เจาะดูหมวดย่อย, Bar Chart, Top Spending, กลุ่มหมวดหมู่ที่ตั้งชื่อเอง, Export Excel)
- `/scan` — สแกนสลิปทีละรูปหรือหลายรูปด้วย Gemini Vision API (แก้ไขได้ทุกช่อง, ตรวจสลิปซ้ำจากเลขอ้างอิง, ไม่เก็บรูปลงระบบ)
- `/transactions` — รายการทั้งหมด ค้นหา/กรอง/เพิ่ม/แก้ไข/ลบ และ Export Excel
- `/categories` — หมวดหมู่รายจ่าย 49 หมวด + รายรับ 15 หมวด พร้อมหมวดหมู่ย่อย สลับตำแหน่งได้ทั้งปุ่มขึ้น/ลง และ Drag & Drop
- `/settings` — จัดการหลายบัญชี/กระเป๋าเงิน, ใส่ Gemini API Key ส่วนตัวทับได้, Light/Dark Mode, Export ข้อมูลทั้งหมด
