import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { generateContent, getGenerativeModel } = vi.hoisted(() => {
  const generateContent = vi.fn();
  return { generateContent, getGenerativeModel: vi.fn(() => ({ generateContent })) };
});

vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: class {
    getGenerativeModel = getGenerativeModel;
  },
}));

import { POST } from '@/app/api/ai/suggest/route';

let visitors = 0;
const post = (body: unknown) =>
  POST(
    new NextRequest('http://localhost/api/ai/suggest', {
      method: 'POST',
      headers: { 'x-forwarded-for': `10.1.0.${++visitors}` },
      body: JSON.stringify(body),
    }),
  );

const modelReplies = (text: string) => generateContent.mockResolvedValue({ response: { text: () => text } });

beforeEach(() => {
  generateContent.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
});

describe('POST /api/ai/suggest', () => {
  it('returns the suggestions from the model', async () => {
    modelReplies(JSON.stringify({ suggestions: [{ title: 'Menu page', description: 'List the dishes' }] }));
    const res = await post({ projectDescription: 'A cafe website' });
    expect(res.status).toBe(200);
    expect((await res.json()).suggestions[0].title).toBe('Menu page');
  });

  it.each([{}, { projectDescription: 'a'.repeat(2001) }, { projectDescription: 'x', language: 'fr' }])(
    'rejects invalid input without calling the model',
    async (body) => {
      expect((await post(body)).status).toBe(400);
      expect(generateContent).not.toHaveBeenCalled();
    },
  );

  it('says it is unavailable when there is no API key', async () => {
    vi.stubEnv('GEMINI_API_KEY', '');
    expect((await post({ projectDescription: 'A cafe website' })).status).toBe(503);
  });

  it('does not leak the provider error or invent a quote', async () => {
    generateContent.mockRejectedValue(new Error('403 API key AIza-secret is not valid'));
    const res = await post({ projectDescription: 'A cafe website' });
    expect(res.status).toBe(502);
    const body = await res.text();
    expect(body).not.toContain('AIza-secret');
    expect(body).not.toContain('suggestions');
  });

  it('treats a malformed model answer as a failure', async () => {
    modelReplies('Sure! Here are some ideas.');
    expect((await post({ projectDescription: 'A cafe website' })).status).toBe(502);
  });
});
