# HydroNexus — Campus Water Conservation Portal

**Institution:** GLA University, Mathura · Department of Computer Engineering and Applications  
**Event:** Super 300 Promptathon — Water Conservation Awareness Portal

HydroNexus is a role-based web portal that teaches campus residents practical water-saving actions, tracks pledges and quizzes, and routes reported hostel leaks to wardens and maintenance staff.

---

## Setup & Seed Instructions

1. Install dependencies:
   ```bash
   npm install
   ```
2. Seed (or reset) the SQLite database (`hydronexus.db`) from scratch:
   ```bash
   npm run seed
   ```
   *(The server also seeds automatically on first boot if `users` is empty.)*
3. Configure environment variables (optional for AI Assistant):
   - `GEMINI_API_KEY`: Server-side Gemini API key (configured via Secrets panel or `.env`).
4. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
5. Build for production:
   ```bash
   npm run build
   npm start
   ```

---

## Seeded Demo Accounts (GLA University)

| Main Role | Sub-Role | College / Admin ID | Email | Hostel / Dept / Club | Temporary Password |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Hostel Resident | Student | `2615000101` | `aarav.sharma_cs26@gla.ac.in` | Boy's Hostel F-Block | `Student@123` |
| Hostel Resident | Student | `2615000102` | `ambuj.gupta_cs26@gla.ac.in` | Boy's Hostel F-Block | `Student@123` |
| Hostel Resident | Faculty | `FAC2041` | `priya.verma@gla.ac.in` | Computer Engineering & Applications | `Faculty@123` |
| Warden and Maintenance | Warden | `WRD101` | `rakesh.tiwari@gla.ac.in` | Boy's Hostel F-Block | `Warden@123` |
| Warden and Maintenance | Maintenance | `MNT301` | `mohan.lal@gla.ac.in` | Boy's Hostel F-Block | `Maint@1234` |
| Campus Sustainability Volunteer | Volunteer | `2515000405` | `ananya.singh_cs25@gla.ac.in` | Jal Rakshak Club | `Volunt@123` |
| Administrator | Admin | `ADM001` | `admin@gla.ac.in` | All Campus | `Admin@1234` |

*(Additional seeded records exist for Boy's Hostel F-Block: Warden `WRD102`, Maintenance `MNT302`, Student `2615000188`.)*

---

## How Tips Are Stored

- Water-saving tips are stored in the SQLite `tips` table (`id, title, action, source, category, hostel_area, litres_saved_per_day`) in `hydronexus.db`.
- Initial tips (18 total across `tap`, `shower`, `flush`, `laundry`, and `garden`) are populated from `src/server/seedData.ts` when running `npm run seed`.
- Only **Administrators** can add or delete tips via `/api/admin/tips`.

---

## How Authentication & Permissions Work

1. **Pre-Seeded Login & Hashing**: Login validates `college_id` against `valid_college_ids`, checks the role and sub-role match, validates the `@gla.ac.in` domain (`ALLOWED_EMAIL_DOMAIN` in `src/server/config.ts`), and verifies passwords against `bcryptjs` hashes (`password_hash`).
2. **Signed Session Tokens & Role Guards**: Upon login, the server issues an HMAC-SHA256 signed Bearer token (`src/server/auth.ts`). Every protected `/api/*` route runs `requireAuth` (re-checking `is_active` in SQLite) and `requireRoles(...)` before reading or mutating records:
   - **Student**: Reads tips/quizzes, manages own `pledges` and `quiz_answers`, submits `leaks`, views own leaks.
   - **Faculty**: Reads tips/quizzes, monitors department student engagement, submits/views permitted `leaks`.
   - **Warden**: Views `leaks` in their assigned hostel and assigns them (`Pending` -> `Assigned`) to Maintenance Staff.
   - **Maintenance**: Views only tasks assigned to them and updates status (`Assigned` -> `In Progress` -> `Resolved`) with repair notes and optional after-repair photo.
   - **Volunteer**: Creates campaigns/challenges/events (submitted as `Pending Approval` until Admin approval), plus resident Learn/Quiz/Pledge/Leak tools.
   - **Admin**: Full access to User Management, Role Matrix, all Leaks, Tips & Quiz CRUD, Campaign Approval, Reward Rules, and Announcements.

---

## AI Assistant Disclosure

The **AI Assistant** in the Student dashboard uses **Option A (Real API)**: the backend route `POST /api/ai-assistant` calls the `@google/genai` SDK (`gemini-4-hydrogen`) using the server-side `process.env.GEMINI_API_KEY` secret. The API key is never exposed to browser code, and responses are scoped strictly to campus water-conservation guidance.
