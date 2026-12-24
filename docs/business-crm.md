# Business CRM

The Business CRM uses the existing Savitri Livings accounts, Express API and MongoDB connection. It adds workspace-scoped records alongside the existing personal CRM.

## Getting started

1. Sign in to Savitri Livings and open **My CRM → Business CRM**.
2. Create a workspace. Recruitment is the default template. Sales, real estate and custom templates provide alternative starting stages.
3. In **Team**, add registered Savitri accounts as recruiters or reviewers and customize stages.
4. In **Jobs**, save and publish roles. In **Forms**, edit questions, save a draft, publish and copy the public link.
5. In **Website**, arrange sections, preview the draft and publish the career site. Published jobs and forms appear on it. Draft saves leave the live version unchanged.
6. Use **Pipeline** to move records and log notes, interviews and follow-ups. **Import** accepts a CSV with a title column and optional email, description and location columns. **Overview** downloads workspace records as XLSX.
7. Career Growth lists published employer jobs and the curated professional directory. Signed-in users can save directory entries for outreach and track applications submitted while signed in.

## Platform administration

Open **Business CRM management** in the admin panel. Administrators can view workspace counts, pause or resume workspaces, and curate directory profiles with public source and official contact links. Directory entries are unpublished by default.

## Deployment and verification

Deploy the existing backend, frontend and admin services together. No additional service or environment variable is required for these features. The frontend and admin use their existing API URL configuration.

Run `node --test tests/businessCRM.test.js` from `backend`. The workflow tests use mocked persistence. Run `npm run build` in both `frontend` and `admin`.

Before a production rollout, verify workspace creation, member access, publishing, application submission and XLSX download against a staging MongoDB database and real test accounts. Public links use the frontend origin.

## Current scope

The workspace website editor uses reusable sections and revision restoration. It does not yet provide the full visual Savitri Pages canvas, arbitrary code blocks, or automatic third-party job feeds. Forms support standard input types and dropdowns. File uploads, conditional branching, automated reminders and calendar integration remain future work. Professional profiles are curated from public sources by administrators.
