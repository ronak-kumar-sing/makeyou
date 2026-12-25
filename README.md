# MakeYou

The website of MakeYou, a small web development studio run by Ronak Kumar Singh. It shows past work, takes enquiries and has an experimental AI project planner.

**Live:** https://makeyou.vercel.app

![Home page](docs/home.png)

## Features

- **Work showcase** with device mock-ups that play a demo video on hover, plus a filterable `/gallery`.
- **Contact form** that stores each lead in Google Sheets and emails both the owner and the visitor.
- **AI project planner** at `/ai-todo` that turns a project description into a task list with Gemini, in English or Hindi.
- Project pages under `/portfolio/[id]`, generated sitemap and robots file, and a share image.

## Tech stack

Next.js 16 (App Router, React Compiler), React 19, TypeScript, Tailwind CSS 4, GSAP, Lenis, Three.js with React Three Fiber, React Hook Form, Zod, Nodemailer, Google Sheets API, Google Gemini API, Vitest and Playwright.

## Run it locally

You need Node.js 22 or newer (CI uses 24).

```bash
git clone https://github.com/ronak-kumar-sing/makeyou.git
cd makeyou
npm ci
cp .env.example .env.local   # then edit; delete the groups you do not use
npm run dev
```

Open http://localhost:3000. The pages work with no environment variables. The contact form and the AI planner need the variables described in [`.env.example`](.env.example).

## Test it

```bash
npm run lint
npm run typecheck
npm test                        # unit and API route tests, no network needed
npm run build
npx playwright install chromium # first time only
npm run test:e2e                # browser tests on desktop and mobile sizes
```

The browser tests blank the mail, Sheets and Gemini variables, so running them never sends a real message.

## Design decisions

- **A lead is never silently lost.** The API answers success only if the enquiry reached the sheet or the owner's inbox. Otherwise the visitor is told to email instead.
- **One validation schema** (`lib/contact.ts`) is shared by the browser form and the API route.
- **Visitor input is treated as hostile.** It is length-limited, HTML-escaped in emails and protected against spreadsheet formula injection. The confirmation email does not repeat the message, so the form cannot be used to send text to a stranger.
- **The AI route fails honestly.** It validates the model's JSON and returns an error, not a made-up quote, when the provider fails. Provider error details stay in the server log.

## Known limits

- Rate limiting is kept in memory per server instance. It slows abuse but is not a hard cap; use a shared store or a firewall rule if that matters.
- Anyone can submit any email address to the form and that address receives a confirmation. A CAPTCHA would close this.

## Deploy

The site is built for Vercel: import the repository, add the variables from `.env.example` in the project settings, and deploy. Set `NEXT_PUBLIC_SITE_URL` to the domain you serve it from.
