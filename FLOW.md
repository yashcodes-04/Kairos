# Kairos - Application User & Data Flow Guide

This document outlines the complete user journeys, data flow, status lifecycles, Razorpay payment & refund flows, EmailJS decision emails, and cross-cutting event mechanisms across the Kairos platform.

---

## 1. High-Level System Flow Diagram

```mermaid
flowchart TD
    Start([Visitor Arrives]) --> Landing[Landing Page /]
    Landing -->|Click Get started / Create your account / Start with Kairos / Sign in| Login[Login /login]
    Login -->|Need an account| Register[Register /register]
    
    Login -->|Student Role| StudentDash[Student Workspace /student]
    Login -->|Recruiter Role| RecruiterDash[Recruiter Workspace /recruiter]
    Register -->|Student Role| StudentDash
    Register -->|Recruiter Role| RecruiterDash

    subgraph StudentFlow ["🎓 Student Workspace Journey"]
        StudentDash --> TabJobs[Job Discovery & Filters]
        StudentDash --> TabRecent[Recently Viewed Jobs]
        StudentDash --> TabApps[My Applications]
        StudentDash --> TabSkills[Peer Skill Exchange]
        StudentDash --> TabBooked[Booked Sessions & History]
        StudentDash --> TabMySess[My Hosted Sessions & Learners Modal]
        StudentDash --> TabEarnings[Session Earnings]
        StudentDash --> TabProfile[Portfolio & Resume /portfolio/edit]
    end

    subgraph RecruiterFlow ["🏢 Recruiter Workspace Journey"]
        RecruiterDash --> MergedView[Merged View: My Listings & Post Role]
        MergedView -->|Left Column| PostJobForm[Post Part-time Job Form]
        MergedView -->|Right Column| PostedListings[Paginated Posted Jobs]
        RecruiterDash --> TabApplicants[Candidate Review Pipeline]
        RecruiterDash --> TabWorkers[Recruited Workers]
        RecruiterDash --> TabAbout[About Us & Company Profile]
    end

    subgraph CrossCutting ["⚙️ Cross-Cutting Features"]
        Settings[Sidebar Settings: Profile, Theme Light/Dark, Log out]
        Notifs[Notification Popover & Toast Alerts]
        RazorpayModule[Razorpay Payment & Refund Tracker]
        EmailJSModule[EmailJS Decision Emails]
        Shortcuts[Keyboard Shortcut: Ctrl + B to Sign Out]
    end

    StudentDash -.-> CrossCutting
    RecruiterDash -.-> CrossCutting
```

---

## 2. Authentication & Authorization Flow

1. **Visitor Landing**:
   - The user visits the app root (`/#/`).
   - Clicking **Sign in**, **Get started**, **Create your account**, or **Start with Kairos** routes to `/#/login` (with `/#/register` available from the login screen and pillar cards).

2. **Login / Registration**:
   - Route: `/#/login` or `/#/register`.
   - Dual-role switch: `Student` or `Recruiter`.
   - **Demo Accounts Button**: Quick-fill dropdown on the login screen allows instant evaluation without typing credentials.
   - Upon verification in `api.login()`, the user session is persisted via cookie + `localStorage` fallback (`utils/authCookie.js`) in `AuthContext`.

3. **Role-Based Redirection (`ProtectedRoute.jsx`)**:
   - Not authenticated $\rightarrow$ redirects to `/login`.
   - Wrong role $\rightarrow$ redirects to the user's authorized workspace (`/student` or `/recruiter`).

---

## 3. Student Workflow Details

### A. Job Discovery & Application Flow
```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant UI as StudentDashboard
    participant Store as Redux (jobsSlice)
    participant API as api.js (Mock Service)
    participant Recruiter as RecruiterDashboard

    Student->>UI: Search & filter by type, location, salary, or status tab
    UI->>UI: Filter & sort jobs via utils/jobFilters.js
    Student->>UI: Click "View details" or "Apply"
    UI->>UI: Record in recentlyViewedJobs.js (max 5 per user)
    UI->>API: api.applyToJob(studentId, jobId)
    API-->>UI: Return updated application status ("Applied")
    UI->>Recruiter: Emit CustomEvent 'kairos_application_updated'
    
    alt Recruiter Accepts
        Recruiter->>API: api.updateApplicationStatus(appId, recruiterId, 'Accepted')
        API-->>UI: Student sees green "Accepted" badge & contact details
    else Recruiter Rejects
        Recruiter->>API: api.updateApplicationStatus(appId, recruiterId, 'Rejected')
        API-->>UI: Student sees red "Rejected" badge
    end
```

1. **Browse & Filter Roles**: Students filter roles by keyword, job type, location, minimum salary, sort order, or status tab (`All`, `Applied`, `Accepted`, `Rejected`, `Saved`).
2. **Recently Viewed**: Viewing a job records it in per-user history (`utils/recentlyViewedJobs.js`, up to 5 recent jobs) accessible in the **Recently viewed** sidebar tab.
3. **My Applications Tab**: Tracks submitted and saved roles with sorting (`Newest`, `Company`, `Highest pay`) and `"Positions Filled"` badges when a role closes due to filled vacancies.

---

### B. Peer Skill Exchange, Razorpay Payment & Refund Flow
```mermaid
sequenceDiagram
    autonumber
    actor Student
    participant UI as SkillExchangePage
    participant Razorpay as Razorpay Checkout SDK
    participant API as api.js (Booking Store)
    participant BookedUI as BookedSessionsPage

    Student->>UI: Click "Book session" (Paid session e.g. ₹99)
    UI->>Razorpay: payWithRazorpay({ amount: fee, prefill })
    Razorpay-->>Student: Opens official Razorpay modal (UPI/Card/Netbanking)
    Student->>Razorpay: Simulates payment success
    Razorpay-->>UI: Returns razorpay_payment_id ("pay_...")
    UI->>API: api.bookSkillSession(studentId, sessionId, { paymentId, amountPaid })
    API-->>UI: Booking confirmed (Seat count decreased by 1)
    UI->>UI: Toast: "Payment successful — ₹99 paid"

    opt User Cancels Booking
        Student->>BookedUI: Click "Cancel booking"
        BookedUI->>BookedUI: Displays confirmation dialog with refund notice
        Student->>BookedUI: Confirms cancellation
        BookedUI->>API: api.cancelSkillSessionBooking(studentId, sessionId)
        API->>API: Generates refund_id (rfnd_...), restores seat (+1)
        API-->>BookedUI: Returns refund info
        BookedUI->>BookedUI: Toast: "₹99 will be credited back in 2-3 working hours"
        BookedUI->>BookedUI: Moves booking to "History" tab with refund badge
    end
```

1. **Browse Sessions**: Students discover micro-learning workshops with clear fee badges (`Free` or `₹9`–`₹299`).
2. **Book Paid Session**: Clicking book triggers Razorpay Checkout dynamically. Once approved, `api.bookSkillSession` stores `paymentId` and marks the session as booked. Cancelled records stay in history without blocking rebooking.
3. **Cancellation & Refund**:
   - Students can cancel from **"Booked sessions"** before a meeting link is shared.
   - Paid cancellations generate a refund tracking ID (`rfnd_...`), restore the seat, move the entry to the **History** tab, and show a toast notification.
4. **My Sessions (Host Controls)**:
   - Hosts create, edit, and delete sessions using `SessionForm` (validated via `sessionValidation.js`) with toast notifications on publish, update, delete, and meeting link push.
   - Hosts click **`Learners (N)`** to open the **Booked Learners Modal** listing all enrolled students with direct portfolio links.
   - Hosts click **"Provide link"** to share a meeting URL; pending sessions show `"No link is provided yet"`. Once a link is provided, learner cancellation is locked.
5. **Session Earnings**: Displays host revenue across paid skill sessions (`SessionEarningsPage.jsx`).

---

### C. Student Portfolio & Resume Flow
- Accessible from sidebar: **Edit portfolio** (`/#/portfolio/edit`) and **View portfolio** (`/#/profile`).
- Students can update their Bio, add taggable Skills, link GitHub/Live projects, and upload a PDF resume file.

---

## 4. Recruiter Workflow Details

### A. Unified Job Posting & Management Flow
1. **My listings**: Merged two-column layout with the job posting form (`#jobForm`) on the left and paginated posted jobs (`5` per page) on the right.
2. **Applicants**: Dedicated candidate review pipeline (`ApplicantsSection.jsx`) with live pending reviews badge.
3. **Recruited Workers**: Displays accepted student hires with portfolio and direct email links (`RecruitedWorkersSection.jsx`).
4. **About Us**: Lets recruiters configure company overview, manager info, and social links shown on `/#/companies/:recruiterId`.

### B. Candidate Review Pipeline & EmailJS Flow
- **Final Decisions**: Once marked **Accepted** or **Rejected**, decisions are permanent.
- **Auto-Pausing & Auto-Rejection**: Accepting the last remaining vacancy automatically pauses the listing and rejects remaining pending applicants.
- **Decision Emails (`emailService.js`)**: When configured in `.env`, sends acceptance or rejection emails via `@emailjs/browser` with duplicate-send guards and company `reply_to` resolution.

---

## 5. Real-Time Cross-Tab & Event Flow

- **Custom Event Bus**: `kairos_application_updated`, `kairos_jobs_updated`, and `kairos_sessions_updated` sync changes immediately across open components.
- **Storage Sync**: `window.addEventListener('storage', ...)` keeps `localStorage` state synchronized across browser tabs.

---

## 6. Theme & Settings Flow

1. **Sidebar Settings Trigger**: Available in both Student and Recruiter sidebars at the bottom.
2. **Appearance Switch**: Clicking **Light** or **Dark** updates `ThemeContext`, toggling `.dark-theme` on `document.body`.
3. **Sign Out**: Click "Log out" or press <kbd>Ctrl</kbd> + <kbd>B</kbd> keyboard shortcut (clears auth cookie & storage).
