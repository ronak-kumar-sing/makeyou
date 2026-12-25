import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import nodemailer from 'nodemailer';
import { contactSchema, sheetCell, type Lead } from '@/lib/contact';
import { ownerEmail, visitorEmail } from '@/lib/emails';
import { clientIp, rateLimited } from '@/lib/rateLimit';
import { CONTACT_EMAIL } from '@/lib/site';

const smtpConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransporter = () =>
  nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    // Short timeouts so a serverless request cannot hang on a dead mail server
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

async function saveToSheet(lead: Lead): Promise<boolean> {
  const { GOOGLE_SHEETS_CLIENT_EMAIL, GOOGLE_SHEETS_PRIVATE_KEY, GOOGLE_SHEET_ID } = process.env;
  if (!GOOGLE_SHEETS_CLIENT_EMAIL || !GOOGLE_SHEETS_PRIVATE_KEY || !GOOGLE_SHEET_ID) {
    console.warn('Google Sheets credentials missing, skipping sheet append.');
    return false;
  }
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: GOOGLE_SHEETS_CLIENT_EMAIL,
        private_key: GOOGLE_SHEETS_PRIVATE_KEY.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });
    await google.sheets({ version: 'v4', auth }).spreadsheets.values.append({
      spreadsheetId: GOOGLE_SHEET_ID,
      range: 'Sheet1!A1',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [
          [
            new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }),
            sheetCell(lead.name),
            sheetCell(lead.email),
            sheetCell(lead.phone || ''),
            sheetCell(lead.message),
            sheetCell(lead.callbackTime || 'Not specified'),
          ],
        ],
      },
    });
    return true;
  } catch (error) {
    console.error('Google Sheets Error:', errorText(error));
    return false;
  }
}

async function sendEmail(to: string, content: { subject: string; text: string; html: string }, from: string, replyTo?: string) {
  if (!smtpConfigured()) {
    console.warn('SMTP credentials missing, skipping email.');
    return false;
  }
  const transporter = createTransporter();
  try {
    await transporter.sendMail({
      from: `"${from}" <${process.env.SMTP_FROM || process.env.SMTP_USER}>`,
      to,
      replyTo,
      ...content,
    });
    return true;
  } catch (error) {
    console.error('Email Error:', errorText(error));
    return false;
  } finally {
    transporter.close();
  }
}

export async function POST(req: NextRequest) {
  if (rateLimited(`contact:${clientIp(req)}`, 5, 10 * 60_000)) {
    return NextResponse.json({ error: 'Too many messages. Please try again in a few minutes.' }, { status: 429 });
  }

  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid data' }, { status: 400 });
  }
  const lead = parsed.data;

  // The lead must reach the owner at least one way, or the visitor has to be told it did not.
  const [saved, notified] = await Promise.all([
    saveToSheet(lead),
    sendEmail(process.env.ADMIN_EMAIL || process.env.SMTP_USER || '', ownerEmail(lead), 'MakeYou Bot', lead.email),
  ]);
  if (!saved && !notified) {
    return NextResponse.json(
      { error: `We could not receive your message. Please email ${CONTACT_EMAIL} instead.` },
      { status: 503 },
    );
  }

  await sendEmail(lead.email, visitorEmail(lead), 'MakeYou Digital');
  return NextResponse.json({ success: true });
}
