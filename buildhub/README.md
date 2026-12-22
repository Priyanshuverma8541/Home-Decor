# BuildHub inside Savitri Livings

The active integrated customer experience is served at `/buildhub` by the parent Savitri Livings frontend. The active management workspace is `/buildhub` in the parent Admin, using the shared backend and database. The standalone folders below are retained as the legacy implementation and should not be deployed as separate services for the integrated platform.

See the parent repository guide at `../docs/buildhub-integration.md` for current routes and one-time data migration instructions.

---

# BuildHub 🚀

**Real projects. Real code. Real mentorship.**

A complete platform with two audiences in one site:
- **`/students`** — Sell production-ready MERN projects to college students (₹499 - ₹4999 tiers)
- **`/services`** — Offer custom website development to businesses (lead capture)

Built with the same MERN stack you're selling — eat your own dog food.

---

## 📦 What's in the box

```
buildhub/
├── backend/         # Node + Express + MongoDB API (port 8083)
├── frontend/        # Customer site — students & businesses (port 5180)
├── admin/           # Admin panel — orders, leads, projects, settings (port 5179)
└── README.md        # This file
```

---

## 🏗 Architecture

| Component | Tech | Port | Purpose |
|-----------|------|------|---------|
| Backend | Node, Express, MongoDB, Cloudinary, Nodemailer | 8083 | REST API |
| Frontend | React, Vite, Tailwind, Framer Motion | 5180 | Public site |
| Admin | React, Vite, Tailwind, Recharts | 5179 | Internal CMS + CRM |

**Database:** MongoDB Atlas (`buildhub` database — separate from Savitri Livings & IntegroHub)
**Image hosting:** Cloudinary (folder: `buildhub`)
**Email:** Gmail SMTP (free, 500/day limit — enough for early days)
**Payments:** UPI/QR + WhatsApp confirmation (no Razorpay needed)

---

## 🚀 Local Setup (Step-by-step)

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
cd ../admin && npm install
```

### 2. Set up Gmail App Password (one-time)

1. Go to https://myaccount.google.com/security
2. Turn on 2-Factor Authentication
3. Search "App passwords" → create one for "Mail"
4. Copy the 16-character password
5. Open `backend/.env` → replace `YOUR_APP_PASSWORD_HERE` with that password

### 3. Create your admin account

```bash
cd backend
node scripts/createAdmin.js
```

This creates:
- **Email:** priyanshuverma8541@gmail.com
- **Password:** BuildHubAdmin@2026

Change these in `scripts/createAdmin.js` before running if you want.

### 4. Seed the 3 projects you've already built

```bash
node scripts/seedProjects.js
```

This pre-fills:
- 3 sellable projects: Savitri Livings, Savitri Jewellers, IntegroHub
- 2 portfolio entries: Savitri Livings (live), IntegroHub (live)

The thumbnails will be placeholders — replace them via the admin Projects page.

### 5. Run all three apps

In **3 separate terminals**:

```bash
# Terminal 1 — Backend
cd backend && npm run dev
# → http://localhost:8083

# Terminal 2 — Frontend
cd frontend && npm run dev
# → http://localhost:5180

# Terminal 3 — Admin
cd admin && npm run dev
# → http://localhost:5179
```

### 6. Open & test

- Customer site: http://localhost:5180
- Admin panel: http://localhost:5179 → log in with credentials from step 3

---

## 📸 First-day checklist (do these before launching)

### In admin Projects page
- [ ] Edit each of the 3 sellable projects → upload real screenshot as thumbnail
- [ ] Add gallery images (3-5 per project)
- [ ] Set `Private GitHub URL` (the repo you'll invite buyers to)
- [ ] Set `Docs PDF URL` (Google Drive link to your project documentation)
- [ ] Add a YouTube/Loom demo video URL
- [ ] Verify pricing for each tier (default: 499/999/1999/4999)

### In admin Settings page
- [ ] Upload your founder photo
- [ ] Tweak founder bio if needed
- [ ] Confirm UPI ID is correct (`6207855397@ybl`)
- [ ] Optionally upload a custom QR image (or auto-generated works fine)
- [ ] Update Instagram handle (`buildhub.in` is the default)
- [ ] Update SEO title/description

### Test the flow
- [ ] Open http://localhost:5180/students
- [ ] Click any project → click any tier → fill checkout form
- [ ] You should see UPI QR + WhatsApp confirmation step
- [ ] Check admin → Orders → your test order should appear with "pending" status
- [ ] Mark order as "delivered" → verify email arrives in your inbox

---

## 📧 How orders & emails work

```
┌─────────────────┐
│ Student visits  │
│ /students/:slug │
└────────┬────────┘
         ↓ picks tier
┌─────────────────┐
│  Checkout form  │ ← name, email, phone, college, notes
└────────┬────────┘
         ↓ submit
┌─────────────────┐
│ Order created   │ → email YOU at supportEmail with order details
│ (pending)       │ → also auto-creates a CRM lead
└────────┬────────┘
         ↓ shows
┌─────────────────┐
│  UPI QR screen  │ ← student pays via any UPI app
└────────┬────────┘
         ↓ student clicks
┌─────────────────┐
│ WhatsApp opens  │ ← pre-filled with order # + amount
│ with screenshot │
└────────┬────────┘
         ↓ YOU confirm payment
┌─────────────────┐
│ Admin → Orders  │ ← change paymentStatus to "paid"
└────────┬────────┘
         ↓ YOU set links
┌─────────────────┐
│ Add Zoom +      │ ← Calendly link, custom docs link if needed
│ confirm GitHub  │
└────────┬────────┘
         ↓ change deliveryStatus to "delivered"
┌─────────────────┐
│ EMAIL SENT      │ → student receives GitHub repo + docs + Zoom link
│ AUTOMATICALLY   │
└─────────────────┘
```

---

## 🌐 Deployment

### Backend → Render.com (free)

1. Push `backend/` folder to a GitHub repo
2. Go to render.com → New Web Service → connect repo
3. Settings:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: Node
4. Add **all** environment variables from `.env` (including SMTP_PASS!)
5. Deploy → get URL like `https://buildhub-backend.onrender.com`

### Frontend → Vercel (free)

1. Push `frontend/` folder to a GitHub repo
2. Go to vercel.com → New Project → import repo
3. Settings:
   - Framework: Vite
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Environment variable: `VITE_API_URL=https://buildhub-backend.onrender.com`
5. Deploy → get URL like `https://buildhub-frontend.vercel.app`

### Admin → Vercel (separate project)

Same as frontend. Use a different Vercel project, set `VITE_API_URL` to your Render URL.

### Custom domain

Buy `buildhub.in` from namecheap/godaddy → point to Vercel:
- `buildhub.in` → frontend project
- `admin.buildhub.in` → admin project

Update `backend/.env` ADMIN_URL and CLIENT_URL to use these production URLs, then redeploy backend.

---

## 🛠 Common tasks

### Add a new project

1. Admin → Projects → "New Project"
2. Choose type: `sellable` (for students) or `portfolio` (for businesses)
3. Fill in title, descriptions, upload thumbnail + gallery
4. List tech stack and features
5. For sellable: set 4 tier prices, private GitHub URL, docs PDF URL
6. For portfolio: add client name, industry, testimonial
7. Toggle "Feature on homepage" to show it in featured section

### Reply to a business inquiry

1. Admin → Leads
2. Click the lead → see all details + contact buttons
3. Click WhatsApp/Email button → reply directly
4. Update status: New → Contacted → Qualified → Won/Lost
5. When closed: set "Converted Amount" for revenue tracking

### Run a discount campaign

Open Settings → activeCoupons array (you'll need to edit via API or directly in MongoDB Atlas for now). Each coupon: `{ code: "FESTIVAL20", discountPct: 20, validUntil: "2026-12-31" }`.

In future iteration: add coupons UI in Settings page.

---

## 🐛 Troubleshooting

**"SMTP not configured" warning in backend logs**
→ You haven't set the Gmail app password. Edit `backend/.env`. Orders still work, just no emails.

**Images not uploading**
→ Check Cloudinary credentials in `backend/.env`. The free tier is 25GB/month — plenty.

**CORS error in browser**
→ Frontend/admin is calling backend from wrong port. Check `VITE_API_URL` in `.env` files.

**Login fails with "Invalid credentials"**
→ Run `node scripts/createAdmin.js` again. Check the email in the script matches what you're typing.

**Order shows "delivered" but email never arrives**
→ Check your Gmail "Sent" folder. If sent: the customer's inbox might have it as spam. If not sent: SMTP not configured (see first issue).

---

## 📊 What this codebase teaches you

This is a real platform. Studying this code teaches you:

- **Multi-audience product design** — one site, two distinct user journeys
- **Admin-first architecture** — admin built before public site = smoother launches
- **Email automation** — Nodemailer with templates triggered by status changes
- **CRM patterns** — leads auto-created from orders, manual notes, status pipeline
- **Cloudinary uploads** — multipart form data with Express + Multer
- **Auth with role separation** — admin role enforced by middleware
- **UPI payment flow** — QR generation, WhatsApp handoff, manual confirmation
- **Singleton settings pattern** — one document, edit-only, frontend reads on load

---

## 🚦 Next iterations to consider

After your first 10 sales, ask yourself:

1. **Razorpay integration** → automate payment confirmation (no more WhatsApp screenshots)
2. **Customer accounts** → buyers can re-download files anytime
3. **Reviews & testimonials** → social proof on each project page
4. **Email drip sequences** → educate students post-purchase, upsell to mentorship
5. **Affiliate program** → students refer friends for ₹100 credit
6. **Project bundles** → "All MERN projects" pack at discount
7. **Free preview** → first 30 minutes of demo video unlocked without signup

Don't build these now. Launch first. Get 10 paying customers. Then build what they ask for.

---

## 💪 You got this

— Built with care by Priyanshu Verma + Claude

Questions? WhatsApp the founder: +91 6207855397
