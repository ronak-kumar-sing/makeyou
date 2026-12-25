import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMail, append } = vi.hoisted(() => ({ sendMail: vi.fn(), append: vi.fn() }));

vi.mock('nodemailer', () => ({ default: { createTransport: () => ({ sendMail, close: () => {} }) } }));
vi.mock('googleapis', () => ({
  google: {
    auth: { GoogleAuth: class {} },
    sheets: () => ({ spreadsheets: { values: { append } } }),
  },
}));

import { POST } from '@/app/api/contact/route';

const lead = { name: 'Asha', email: 'asha@example.com', message: 'I need a website for my cafe.' };
let visitors = 0;

// Each request gets its own IP so the rate limit does not leak between tests.
const post = (body: unknown, ip = `10.0.0.${++visitors}`) =>
  POST(
    new NextRequest('http://localhost/api/contact', {
      method: 'POST',
      headers: { 'x-forwarded-for': ip },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  sendMail.mockReset().mockResolvedValue({});
  append.mockReset().mockResolvedValue({});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubEnv('SMTP_HOST', 'smtp.test');
  vi.stubEnv('SMTP_USER', 'owner@example.com');
  vi.stubEnv('SMTP_PASS', 'x');
  vi.stubEnv('ADMIN_EMAIL', 'owner@example.com');
  vi.stubEnv('GOOGLE_SHEETS_CLIENT_EMAIL', 'bot@example.com');
  vi.stubEnv('GOOGLE_SHEETS_PRIVATE_KEY', 'fake');
  vi.stubEnv('GOOGLE_SHEET_ID', 'sheet');
});

describe('POST /api/contact', () => {
  it('saves the lead and emails the owner and the visitor', async () => {
    const res = await post(lead);
    expect(res.status).toBe(200);
    expect(append).toHaveBeenCalledOnce();
    expect(sendMail.mock.calls.map(([mail]) => mail.to)).toEqual(['owner@example.com', 'asha@example.com']);
  });

  it('rejects a body that is not JSON with 400, not 500', async () => {
    expect((await post('{oops')).status).toBe(400);
  });

  it.each([
    ['an oversized message', { ...lead, message: 'a'.repeat(2001) }],
    ['a bad email', { ...lead, email: 'nope' }],
    ['a link in the name', { ...lead, name: 'Win at https://evil.example' }],
  ])('rejects %s', async (_label, body) => {
    expect((await post(body)).status).toBe(400);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('escapes visitor HTML in emails and never echoes the message to the visitor', async () => {
    await post({ ...lead, message: 'Hello <a href="https://evil.example">click</a>', phone: '"><img src=x>' });
    const [owner, visitor] = sendMail.mock.calls.map(([mail]) => mail);
    expect(owner.html).toContain('&lt;a href=&quot;https://evil.example&quot;&gt;');
    expect(owner.html).not.toContain('<a href="https://evil.example">');
    expect(owner.html).not.toContain('<img src=x>');
    expect(owner.replyTo).toBe('asha@example.com');
    expect(visitor.html).not.toContain('evil.example');
    expect(visitor.text).not.toContain('evil.example');
  });

  it('stops a spreadsheet formula from being stored as one', async () => {
    await post({ ...lead, message: '=HYPERLINK("https://evil.example","open")' });
    const row = append.mock.calls[0][0].requestBody.values[0];
    expect(row[4]).toBe(`'=HYPERLINK("https://evil.example","open")`);
  });

  it('succeeds when only one delivery route works', async () => {
    append.mockRejectedValue(new Error('sheet down'));
    expect((await post(lead)).status).toBe(200);
  });

  it('tells the visitor when the lead could not be delivered anywhere', async () => {
    append.mockRejectedValue(new Error('sheet down'));
    sendMail.mockRejectedValue(new Error('smtp down'));
    const res = await post(lead);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toContain('could not receive');
  });

  it('does not claim success when nothing is configured', async () => {
    for (const name of ['SMTP_HOST', 'GOOGLE_SHEET_ID']) vi.stubEnv(name, '');
    expect((await post(lead)).status).toBe(503);
  });

  it('rate limits one address', async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post(lead, '10.9.9.9')).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});
