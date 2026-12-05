# Mock Madness AI

Next.js 15 App Router frontend for the Mock Madness exam-preparation workspace.

## Run locally

```bash
npm install
npm run dev
```

## Current frontend scope

- Overview dashboard with progress and performance visualizations.
- Mocks library and an interactive timed-practice prototype.
- Learning-unit syllabus navigation, lesson view, and manual completion action.
- Syllabus completion checklist with filters and bulk completion.
- Learner profile and multiple exam-enrolment preview.

## Backend integration status

The current pages use clearly labelled preview/sample content and client-side state. They are not yet connected to Supabase queries or persistent mock submission. The existing Supabase project and database schema should be integrated in a separate pass using the project's existing environment variables and schema contracts. No RLS or Supabase policies are modified by this frontend commit.
