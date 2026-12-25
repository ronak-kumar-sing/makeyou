import { z } from 'zod';

/** One schema for the browser form and the API route, so their rules cannot drift apart. */
export const CONTACT_LIMITS = { name: 80, email: 254, phone: 30, callbackTime: 60, message: 2000 } as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(CONTACT_LIMITS.name, 'Name is too long')
    // The name is echoed into an email sent to whatever address was typed, so refuse links and markup.
    .refine((v) => !/(:\/\/|www\.|\.[a-z]{2,}\/|[<>\r\n])/i.test(v), 'Name cannot contain links or HTML'),
  email: z.email('Please enter a valid email address').max(CONTACT_LIMITS.email),
  phone: z.string().trim().max(CONTACT_LIMITS.phone, 'Phone number is too long').optional(),
  callbackTime: z.string().max(CONTACT_LIMITS.callbackTime).optional(),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters')
    .max(CONTACT_LIMITS.message, `Message must be at most ${CONTACT_LIMITS.message} characters`),
});

export type Lead = z.infer<typeof contactSchema>;

const HTML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char]);

/** Stops a visitor's text running as a spreadsheet formula. The leading quote is not displayed. */
export const sheetCell = (value: string) => (/^[=+\-@\t\r]/.test(value) ? `'${value}` : value);
