# Mock Madness AI

Next.js frontend for an exam-preparation workspace focused on SSC CHSL and other government exams.

## Stack
- Next.js App Router, React, TypeScript
- Tailwind CSS v4 with a custom CSS design system
- Recharts and Lucide React
- Supabase JS dependency (live data integration is the next phase)

## Run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

Populate the Supabase URL and anon key in `.env.local` when integrating live records.

## Current implementation
- Responsive application shell and collapsible sidebar
- Overview metrics, preparation trend, question breakdown, revision and strengths lists, recent mocks, subject performance
- Navigation placeholders for Mock, Learning, Analytics, Settings

**Note:** Overview values are illustrative until connected to the project's real Supabase schema.