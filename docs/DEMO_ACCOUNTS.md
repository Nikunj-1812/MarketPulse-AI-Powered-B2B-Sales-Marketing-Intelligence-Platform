# MarketPulse — Demo Accounts & Walkthrough Guide (`docs/DEMO_ACCOUNTS.md`)

> **Security & Deployment Notice:** All accounts and records below use fictional names and RFC 2606 reserved `example.com` email addresses for educational demonstration only. `npm run seed` refuses to run when `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true` is explicitly provided. Never use `Demo@12345` in a public production environment.

---

## 1. Seeded Role Accounts (`npm run seed`)

All demo accounts share the development-only password: **`Demo@12345`**

| Role | Name | Email | Password | Demonstrated Capabilities |
|---|---|---|---|---|
| **Admin** | Aarav Mehta | `admin@marketpulse.example.com` | `Demo@12345` | Manage users & roles (`/users`), full CRUD across companies, contacts, leads, campaigns, tasks, global analytics |
| **Sales Manager** | Neha Kapoor | `sales.manager@marketpulse.example.com` | `Demo@12345` | Add/edit/archive companies, assign leads & companies to reps, monitor pipeline conversions & rep performance |
| **Sales Representative (1)** | Rohan Desai | `sales.rep@marketpulse.example.com` | `Demo@12345` | View assigned companies (`Zaveri Heritage`, `Surat Diamond`, `Jaipur Kundan`, `Ahmedabad Silver`), update assigned leads, add notes, complete tasks, receive real-time alerts |
| **Sales Representative (2)** | Meera Nair | `meera.rep@marketpulse.example.com` | `Demo@12345` | Demonstrates horizontal RBAC isolation (sees only South India assigned accounts `Deccan Ornaments`, `Bengaluru Solitaire`, `Malabar Goldcraft`, `Chennai Bridal`) |
| **Marketing Manager** | Kavya Iyer | `marketing@marketpulse.example.com` | `Demo@12345` | Create ABM campaigns, preview & sync target audiences (`CampaignAccounts`), simulate labeled demo engagement, monitor campaign conversion rate |

---

## 2. End-to-End 5-Minute Live Evaluation Walkthrough

1. **Start all three applications:**
   ```powershell
   npm run seed
   npm run dev
   ```
   - MarketPulse Backend API: `http://localhost:5000/api`
   - MarketPulse SaaS Workspace: `http://localhost:5173`
   - AurumERP Demo Jewellery Website: `http://localhost:5174`

2. **Verify Real-Time Tracking → Intent Crossover → Live Socket.IO Alert:**
   - Sign in at `http://localhost:5173` as **Sales Representative** (`sales.rep@marketpulse.example.com`).
   - Open **Companies** → click **Jaipur Royal Kundan House** (seeded at **60 / 100 Medium Intent**).
   - Click **"Simulate Visits on Demo ERP Site"** (opens `http://localhost:5174/?demoCompany=jaipur-royal-kundan`).
   - On the AurumERP Demo Website, click **Download Brochure** (`+15`) or submit the **Contact** form (`+30`).
   - Watch the score cross from `60 (Medium)` → `75+ (High Intent)` in the top demo banner AND watch a live **Socket.IO toast notification** (`High-Intent Account Identified: Jaipur Royal Kundan House`) appear instantly in Rohan Desai's MarketPulse tab!

3. **Verify Marketing Campaign Targeting & Target-Reached Notification:**
   - Sign in as **Marketing Manager** (`marketing@marketpulse.example.com`).
   - Open **Campaigns** → create a campaign targeting `Industry: Jewellery`, `Location: India`, `Min Intent: 60`, `Sizes: Medium, Large`.
   - Click **Preview Matching Accounts**, launch the campaign, and inspect `CampaignAccounts` & conversion analytics.

4. **Verify Admin User & Role Control:**
   - Sign in as **Admin** (`admin@marketpulse.example.com`), open **User Management** (`/users`), create a user or toggle role/status, and verify database-backed analytics on **Dashboard** (`/dashboard`).
