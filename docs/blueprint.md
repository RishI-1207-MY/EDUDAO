# **App Name**: EduDAO Governance Kit

## Core Features:

- DAO Creation Wizard: A guided setup process to create a new DAO, configure its settings (name, type, description), and set up initial members and roles using Firestore.
- Proposal System: Manages the lifecycle of proposals, from creation to voting and closure, using Firestore to store proposal details (title, description, status, votes, start/end dates). Includes state transitions and automated closing of proposals via Firebase Functions.
- Multi-Signature Treasury: Enables secure management of DAO funds using a multi-signature system, tracking transactions and requiring approvals from multiple designated members (faculty/admin/auditor) before releasing funds, all managed via Firestore and Firebase Functions.
- Role & Reputation Management: Assigns roles, tracks reputation points, and manages badges for DAO members. Reputation is incremented after voting or proposal creation via Cloud Functions. Badges are stored in Firestore with metadata in Storage.
- Consent & Compliance Workflow: Manages consent workflows with statuses (pending, approved, rejected), auto-expiring consents, and support for partial approvals. Firestore stores consent documents and their statuses, with Firebase Functions automating expiry.
- Institutional Marketplace: Allows institutions to propose projects, set funding goals, track supporters, and issue NFTs upon achieving full funding. Firestore manages project details, funding progress, and supporter lists.
- Analytics Dashboard: A tool that provides visualizations of proposals, votes, and treasury statistics. The dashboard aggregates metrics (weekly) using Cloud Functions and stores audit logs (immutable entries) in Firestore.

## Style Guidelines:

- Primary color: Deep blue (#3F51B5) to convey trust and authority.
- Background color: Light gray (#F0F2F5) for a clean and modern look.
- Accent color: Orange (#FF9800) for CTAs and important notifications.
- Body text: 'PT Sans' (sans-serif) for readability and a modern feel.
- Headline font: 'Space Grotesk' (sans-serif) for headings and titles.
- Use consistent, professional icons for each module to enhance usability.
- Modular and responsive design with clear separation between modules.