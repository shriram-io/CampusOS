# CampusOS

A unified, role-based **Academic & Attendance Operating System** for colleges, schools, and coaching institutes. Replaces scattered paper registers, WhatsApp groups, and manual eligibility tracking with a single clean web workspace.

## Core Features

- **Role-Isolated Workspaces:** Separate dashboards for **HOD / Admin**, **Faculty / Staff**, and **Students** via a dedicated sign-in gate.
- **Multi-Institute Mode:** Instant toggle for **College**, **School**, and **Coaching** workflows.
- **Theory & Practical Attendance Engine:** Supports three live calculation policies—Combined, Weighted (Theory + Practical), and Separate Thresholds.
- **What-If Attendance Simulator:** Students can project future percentages by simulating upcoming Theory lectures and Practicals attended or missed.
- **Leave / OD Approval Workflow:** Students submit Medical/OD requests; Faculty/HOD approve or reject them with automatic live attendance updates.
- **Batch CSV Export:** One-click export of attendance percentages, eligibility status, and pending fee ledgers for HOD reporting.
- **Document Vault & Notices Feed:** Centralized admission PDFs, receipts, circulars, and assignment deadlines.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Backend (Ready to Wire):** Supabase (PostgreSQL, Auth, Storage, Row Level Security)
- **Schema:** See supabase/schema.sql for the full multi-institute schema and RLS policies.

## Local Setup

    npm install
    npm run dev

Copy .env.example to .env and add your Supabase credentials when connecting a live database.

## License

MIT — see LICENSE for details.
