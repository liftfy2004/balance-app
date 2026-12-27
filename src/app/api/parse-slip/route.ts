import { NextRequest, NextResponse } from 'next/server';

const SYSTEM_PROMPT = `คุณคือระบบอ่านสลิปโอนเงิน/ชำระเงินของธนาคารไทยทุกธนาคาร (เช่น กสิกร KBank, ไทยพาณิชย์ SCB, กรุงไทย KTB, กรุงเทพ BBL, กรุงศรี BAY, ttb, ออมสิน GSB, PromptPay, TrueMoney Wallet ฯลฯ)

จงอ่านรูปภาพสลิปนี้แล้วตอบกลับเป็น JSON Object เพียงอย่างเดียว ห้ามมีข้อความอื่น ห้ามมี markdown code fence โดยมีโครงสร้างดังนี้:
{
  "amount": number | null,
  "date": "YYYY-MM-DD" | null,
  "time": "HH:mm" | null,
  "merchant": string | null,
  "bank_name": string | null,
  "ref_no": string | null,
  "type_guess": "expense" | "income" | "transfer",
  "note": string | null,
  "raw_summary": string | null
}

กฎการแปลงข้อมูล:
- amount: จำนวนเงินเป็นตัวเลขทศนิยม (เช่น 150.50) ห้ามมีคอมมาหรือสัญลักษณ์บาท
- date: แปลงปี พ.ศ. เป็น ค.ศ. เสมอ (เช่น 2569 -> 2026) ในรูปแบบ YYYY-MM-DD
- time: รูปแบบ 24 ชั่วโมง HH:mm (เช่น 14:35)
- merchant: ชื่อผู้รับเงิน / ร้านค้า / ผู้โอนที่เกี่ยวข้อง
- bank_name: ชื่อธนาคารต้นทางหรือแอป (เช่น KBank, SCB, KTB, BBL, TrueMoney)
- ref_no: เลขที่รายการ / รหัสอ้างอิง / Transaction ID
- type_guess: โดยทั่วไปสลิปโอนออก/จ่ายบิลเป็น "expense" ถ้าเป็นสลิปรับเงินชัดเจนเป็น "income"
- note: บันทึกช่วยจำหรือข้อความที่ปรากฏบนสลิป (ถ้ามี)
- raw_summary: สรุปสั้นๆ 1 บรรทัดภาษาไทย`;

export async function POST(req: NextRequest) {
  try {
    const headerKey = req.headers.get('x-gemini-api-key')?.trim();
    const apiKey = headerKey || process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'ไม่พบ GEMINI_API_KEY กรุณาตั้งค่าใน .env.local หรือหน้าตั้งค่าแอป' },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { imageBase64, mimeType } = body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: 'กรุณาส่งรูปภาพสลิป' },
        { status: 400 }
      );
    }

    const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
    const candidateModels = Array.from(
      new Set([
        primaryModel,
        'gemini-2.5-flash',
        'gemini-2.5-flash-lite',
        'gemini-flash-latest',
        'gemini-flash-lite-latest',
      ])
    );

    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            { text: SYSTEM_PROMPT },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    });

    let response: Response | null = null;
    let lastErrText = '';
    for (const model of candidateModels) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`;

      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: requestBody,
      });

      if (response.ok) break;
      lastErrText = await response.text();
      console.error(`Gemini API error (${model}):`, response.status, lastErrText);
      const retryable = [404, 429, 500, 502, 503, 504].includes(response.status);
      if (!retryable) break;
    }

    if (!response || !response.ok) {
      return NextResponse.json(
        {
          error: `Gemini API ตอบกลับผิดพลาด (${response?.status ?? 'unknown'}) กรุณาตรวจสอบ API Key หรือรูปภาพ`,
        },
        { status: 502 }
      );
    }

    const data = await response.json();
    const text: string =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';

    const cleaned = text
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    const parsed = JSON.parse(cleaned);
    return NextResponse.json({
      amount: typeof parsed.amount === 'number' ? parsed.amount : parsed.amount ? Number(parsed.amount) : null,
      date: parsed.date || null,
      time: parsed.time || null,
      merchant: parsed.merchant || null,
      bank_name: parsed.bank_name || null,
      ref_no: parsed.ref_no ? String(parsed.ref_no).trim() : null,
      type_guess:
        parsed.type_guess === 'income' || parsed.type_guess === 'transfer'
          ? parsed.type_guess
          : 'expense',
      note: parsed.note || null,
      raw_summary: parsed.raw_summary || null,
    });
  } catch (err) {
    console.error('Parse slip error:', err);
    return NextResponse.json(
      { error: 'ไม่สามารถอ่านข้อมูลจากสลิปได้ กรุณาลองใหม่อีกครั้งหรือกรอกข้อมูลเอง' },
      { status: 500 }
    );
  }
}
