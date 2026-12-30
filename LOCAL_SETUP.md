# Savitri Livings local setup

This repository contains separate storefront, admin and backend applications.
Use each existing package-lock.json to install its exact dependency versions.
Node.js and npm are already installed. This computer was checked with Node.js
v24.22.3 and npm 11.14.1.

## Install the main apps

Open PowerShell in C:\Users\priya\Desktop\savitri-livings and run:

    cd backend
    npm ci
    cd ..\frontend
    npm ci
    cd ..\admin
    npm ci

Savitri Pages, the Website Builder and BuildHub are integrated into the main
frontend and backend. They do not need separate running servers.

## Environment files

Set app configuration in the .env file next to the app that reads it.

- Backend settings: backend\.env, based on backend\.env.example
- Storefront and builder settings: frontend\.env, based on frontend\.env.example
- Admin settings: admin\.env, based on admin\.env.example

This checkout already has local .env files in all three folders. Secret values
are intentionally kept out of this guide and should never be pasted into GitHub.
The root .gitignore already ignores .env files.

To make a copy when an .env file is missing, run these commands from the
repository root. Copy-Item will fail if a destination already exists, which
helps preserve existing settings.

    Copy-Item backend\.env.example backend\.env
    Copy-Item frontend\.env.example frontend\.env
    Copy-Item admin\.env.example admin\.env

### Minimum backend settings

The backend needs a MongoDB connection string and a private JWT signing key.
The template uses a local MongoDB service. Replace it with your Atlas connection
string if MongoDB is hosted there.

    PORT=8081
    MONGO_URI=mongodb://127.0.0.1:27017/savitri-livings
    JWT_SECRET=replace-with-a-long-random-value

Create a fresh local JWT secret with:

    node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

Paste the result after JWT_SECRET= in backend\.env. Start MongoDB before the
backend. A MongoDB installation or local MongoDB service is only necessary when
using a local connection string.

### Frontend and admin API

Both apps can use their built-in local API default, or explicitly set this in
frontend\.env and admin\.env:

    VITE_API_URL=http://localhost:8081

In frontend\.env you can also set:

    VITE_ADMIN_URL=http://localhost:5175

Values beginning VITE_ are visible to browser users after building the app.
Keep MongoDB URLs, JWT keys, payment secrets, SMTP passwords, Cloudinary secrets
and private push keys exclusively in backend\.env.

### Optional integrations

Only set credentials for features you plan to use. The backend template lists
each integration, including:

- Livings AI: GEMINI_API_KEY, or a key for the selected alternate provider.
- Media uploads: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and
  CLOUDINARY_API_SECRET.
- Email delivery: SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS.
- Push notifications: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT.
  Run npm run generate:vapid from the backend directory to create a local pair.
- Razorpay: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.
- Google sign in: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET.
- YouTube and social features: optional keys listed in backend\.env.example.

Storefront display settings and a public payment key, if needed, use VITE_
variables in frontend\.env. Keep their corresponding private credentials in the
backend environment.

For Render and Vercel, configure deployment variables in the host dashboard.
Local .env files do not get uploaded automatically.

## Start Savitri Livings

Open three PowerShell windows.

Backend:

    cd C:\Users\priya\Desktop\savitri-livings\backend
    npm run dev

Storefront, tools and Website Builder:

    cd C:\Users\priya\Desktop\savitri-livings\frontend
    npm run dev

Admin:

    cd C:\Users\priya\Desktop\savitri-livings\admin
    npm run dev

Then open:

- Storefront and Website Builder: http://localhost:5176
- Admin: http://localhost:5175
- Backend API: http://localhost:8081

The backend needs MongoDB. AI, uploads, email, payment and push features also
need their own provider settings.

## Other projects in this folder

Directories including buildhub, thikana, savitri-kolkata, savinexa-site,
gangabhog and portfolio contain separate apps with separate dependencies. They
are independent deployments and are not required for the integrated Savitri
Livings storefront, admin, Website Builder and BuildHub.
