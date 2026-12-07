# Kairos - Student & Recruiter Part-Time Job Portal

A modern, responsive, 100% React-based web application connecting college students seeking flexible part-time work and peer skill exchange with local recruiters and employers.

Built with **Vite + React 19**, **React Router v7**, **Redux Toolkit**, **Razorpay Payment Integration**, **EmailJS Notifications**, and **Vanilla CSS** featuring state-driven architecture, dynamic filtering, dark/light theme switching, and role-based workspaces.

---

## 📚 Architectural & Workflow Documentation

For detailed technical diagrams and execution flows, see:
- 📖 [**FLOW.md**](./FLOW.md) — End-to-end user journeys, payment & refund lifecycle, EmailJS decision emails, application state lifecycles, and sequence diagrams.
- 🔗 [**HOW_PROJECT_CONNECTS.md**](./HOW_PROJECT_CONNECTS.md) — Technical architecture, provider hierarchy, Redux/Context state layers, Razorpay & EmailJS integrations, and component wiring.

---

## 🚀 Quick Start (Running Locally)

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18 or higher recommended).

### 2. Environment Setup (Optional for Payments & Emails)
In the `frontend` folder, create a `.env` file (see [`.env.example`](./frontend/.env.example)):
```env
# Razorpay Public Key ID (starts with rzp_test_...)
VITE_RAZORPAY_KEY_ID=rzp_test_YourKeyHere

# EmailJS Configuration (for acceptance/rejection emails)
VITE_EMAILJS_SERVICE_ID=your_emailjs_service_id
VITE_EMAILJS_TEMPLATE_ID=your_emailjs_template_id
VITE_EMAILJS_ACCEPTANCE_TEMPLATE_ID=your_emailjs_acceptance_template_id
VITE_EMAILJS_PUBLIC_KEY=your_emailjs_public_key
# Optional fallback Reply-To address
# VITE_EMAILJS_REPLY_TO=support@yourdomain.com
```

### 3. Setup, Run & Test
```bash
# Navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# Start the Vite development server
npm run dev

# Run unit tests (node --test)
npm test

# Build for production
npm run build
```

Open your browser and navigate to `http://localhost:5173`.

---

## 🔑 Demo Login Accounts

The project includes pre-configured demo accounts for both roles with instant one-click login via the **"Demo accounts"** dropdown on the sign-in page:

### 1. Student Account
| Field | Value |
| :--- | :--- |
| **Role** | Student |
| **Email** | `rahul@example.com` |
| **Password** | `password123` |
| **Profile** | Rahul Sharma • Chitkara University, Punjab Campus • BCA |

### 2. Recruiter Account
| Field | Value |
| :--- | :--- |
| **Role** | Recruiter |
| **Company** | `Spy Tech` |
| **Email** | `gurpreet@tech.example` |
| **Password** | `password123` |
| **Profile** | Gurpreet Singh • Manager • Spy Tech |

---

## 🌟 Core Features

### 🎓 Student Workspace (`/#/student`)
- **Live Job Discovery**: Browse campus and local part-time opportunities with keyword search, location/type/salary filters, sorting, and status tabs (`All`, `Applied`, `Accepted`, `Rejected`, `Saved`).
- **Recently Viewed Jobs**: Dedicated tab (`RecentlyViewedJobsPage`) tracking the 5 most recently viewed unique roles per student.
- **Job Details & Apply**: Dedicated role overview with quick apply, live status updates, company profile links, and clear feedback if an application was accepted or declined.
- **My Applications**: Track all submitted roles with color-coded status badges (`Applied`, `Saved`, `Accepted`, or `Rejected`), sorting, and `"Positions Filled"` indicators for auto-rejected roles.
- **Student Portfolio & Resume**:
  - Clean bio, academic credentials, and taggable skill badges.
  - Showcase GitHub and live project links.
  - Upload and download resume files.
- **Peer Skill Exchange & Razorpay Integration**:
  - Discover micro-workshops hosted by fellow students with fee badges (`Free` or paid `₹9`–`₹299`).
  - **Razorpay Checkout**: Client-side checkout modal supporting UPI, Cards, and Netbanking in test mode.
  - **Cancellation & Instant Refund Simulation**: Cancel unfinalized bookings anytime. For paid bookings, a confirmation modal initiates a mock refund (`rfnd_...`), restores the seat, and notifies the learner (`₹XX will be credited back in 2-3 working hours`).
  - **Upcoming vs. History Tab**: In "Booked sessions", view active upcoming sessions or review cancelled paid sessions with refund tracking.
  - **My Sessions & Booked Learners Modal**: Hosts can create/edit/delete sessions (with toast notifications), view all enrolled students in a **Booked Learners Modal** (`Learners (N)`), and click **"Provide link"** to share a meeting URL with enrolled learners.
  - **Session Earnings**: Track total earnings and payout breakdown across hosted paid sessions.

### 🏢 Recruiter Workspace (`/#/recruiter`)
- **Unified Two-Column Dashboard**:
  - **Left**: Post a part-time role form (title, work arrangement, location, hours, pay rate, vacancies, description).
  - **Right**: Posted job listings panel with filter toggle (`Active only` vs `Show all`) and pagination (`5` cards per page).
- **Manage Listings**: Pause/activate listings or remove jobs with confirmation modal.
- **Candidate Pipeline (`ApplicantsSection`)**:
  - Review student applicants across all jobs, inspect college/course details, and view portfolios.
  - **Accept or Reject Decisions**: One-click actions with final, locked decisions, automatic vacancy decrementing, auto-pausing/auto-rejection when vacancies hit `0`, and **EmailJS** acceptance/rejection email notifications.
  - **Pending Reviews Tracking**: Pending reviews badge on the Applicants navigation tab and candidate pipeline hero.
- **About Us & Company Profile (`AboutUsSection`)**: Manage company description, manager details, and social links shown on `/#/companies/:recruiterId`.
- **Recruited Workers (`RecruitedWorkersSection`)**: View accepted student hires and estimated monthly worker pay calculations.

### 🎨 Design & Cross-Cutting Features
- **Sidebar Settings**:
  - Expandable settings menu at the bottom of both student and recruiter sidebars.
  - Quick **Account** settings link, portfolio shortcuts, **Light / Dark theme** toggles, and sign out.
  - Keyboard shortcut: <kbd>Ctrl</kbd> + <kbd>B</kbd> to quickly log out.
- **Notification System**:
  - In-app floating toast alerts for actions (job published, applicant accepted/rejected, session created/updated/deleted, meeting link published, booking/refund updates).
  - Top header notification popover with unread counter and "Read all" action.
- **Cross-Component Synchronization**:
  - Custom event bus (`kairos_application_updated`, `kairos_jobs_updated`, `kairos_sessions_updated`) and `localStorage` persistence synchronize updates across tabs without page reloads.
- **Vercel Deployment**:
  - Configured for root domain deployment (`base: '/'` in `vite.config.js` and SPA rewrites in `frontend/vercel.json`).

---

## 📂 Project Structure

```text
frontend/
├── public/
│   └── favicon.png                    # App icon
├── src/
│   ├── components/
│   │   ├── AboutUsSection.jsx         # Recruiter company profile editor
│   │   ├── ApplicantsSection.jsx      # Paginated candidate review pipeline
│   │   ├── ConfirmationModal.jsx      # Reusable confirmation dialog
│   │   ├── JobCardRecruiter.jsx       # Recruiter job card with applicant actions
│   │   ├── JobCardStudent.jsx         # Student job card with apply/save actions
│   │   ├── LandingIntro.jsx           # Landing page intro animation
│   │   ├── LandingPreview.jsx         # Landing page workspace preview
│   │   ├── Navbar.jsx                 # Global header with branding & notifications
│   │   ├── PasswordChecklist.jsx      # Real-time password strength indicator
│   │   ├── ProtectedRoute.jsx         # Role-based route protection
│   │   ├── RecruitedWorkersSection.jsx # Hired students & pay summary
│   │   ├── RecruiterSidebar.jsx       # Recruiter workspace navigation & settings
│   │   ├── SessionForm.jsx            # Skill session creation/editing form
│   │   ├── SignOutOverlay.jsx         # Ctrl+B sign-out confirmation overlay
│   │   ├── StudentSidebar.jsx         # Student workspace navigation & settings
│   │   └── ToastRegion.jsx            # Global toast notification container
│   ├── context/
│   │   ├── AuthContext.jsx            # User authentication session state
│   │   ├── NotificationContext.jsx    # Toast & notification center state
│   │   └── ThemeContext.jsx           # Dark / Light theme state
│   ├── pages/
│   │   ├── BookedSessionsPage.jsx     # Student booked peer sessions & refund history
│   │   ├── CompanyProfilePage.jsx     # Public recruiter company profile
│   │   ├── CreateSessionPage.jsx      # Standalone create skill session page
│   │   ├── EditPortfolioPage.jsx      # Portfolio & resume editor
│   │   ├── JobDetailsPage.jsx         # Full job details view
│   │   ├── LandingPage.jsx            # Public landing & feature showcase
│   │   ├── LoginPage.jsx              # Dual-role login with demo auto-fill
│   │   ├── MyApplicationsPage.jsx     # Student application tracker
│   │   ├── MySessionsPage.jsx         # Hosted sessions, learners modal & link sharing
│   │   ├── NotFoundPage.jsx           # 404 handler
│   │   ├── NotificationsPage.jsx      # Full notifications archive
│   │   ├── RecentlyViewedJobsPage.jsx # Student recently viewed jobs history
│   │   ├── RecruiterDashboard.jsx     # Merged post+listings, applicants & company tabs
│   │   ├── RegisterPage.jsx           # Dual-role account registration
│   │   ├── SessionEarningsPage.jsx    # Host earnings summary for paid sessions
│   │   ├── SettingsPage.jsx           # Profile edit and preferences
│   │   ├── SkillExchangePage.jsx      # Peer skill exchange discovery & booking
│   │   ├── StudentDashboard.jsx       # Student job discovery center
│   │   └── StudentProfilePage.jsx     # Public & own student portfolio view
│   ├── services/
│   │   ├── academicOptions.js         # College & course autocomplete suggestions
│   │   ├── api.js                     # In-memory/localStorage mock service & event bus
│   │   ├── emailService.js            # EmailJS acceptance & rejection email sender
│   │   ├── passwordRules.js           # Password validation rules
│   │   └── sessionValidation.js       # Skill session form validation
│   ├── store/
│   │   ├── jobsSlice.js               # Redux Toolkit slice for job listings
│   │   ├── sessionsSlice.js           # Redux Toolkit slice for skill sessions
│   │   └── store.js                   # Root Redux store configuration
│   ├── utils/
│   │   ├── authCookie.js              # Cookie + localStorage auth persistence
│   │   ├── jobFilters.js              # Job search, salary, location & sort helpers
│   │   ├── pagination.js              # Pagination helpers
│   │   ├── razorpay.js                # Razorpay checkout SDK loader & modal trigger
│   │   ├── recentlyViewedJobs.js      # Per-user recently viewed jobs helper
│   │   └── workerPay.js               # Monthly worker pay range calculator
│   ├── App.jsx                        # Main router and provider tree
│   ├── index.css                      # Vanilla CSS design system & dark theme tokens
│   └── main.jsx                       # Vite application entry point
├── tests/                             # Automated unit tests (node --test)
│   ├── aboutUs.test.js
│   ├── acceptanceEmail.test.js
│   ├── authCookie.test.js
│   ├── jobFiltering.test.js
│   ├── pagination.test.js
│   ├── recentlyViewedJobs.test.js
│   ├── recruitedWorkers.test.js
│   ├── rejectionEmail.test.js
│   └── skillExchange.test.js
├── .env.example                       # Example environment variables template
├── package.json
├── vercel.json                        # Vercel SPA rewrite rules
└── vite.config.js
```

---

## 🛠 Tech Stack

- **Framework**: React 19 + Vite 8
- **Routing**: React Router v7 (`HashRouter`)
- **State Management**: Redux Toolkit + React Context API
- **External Integrations**: Razorpay Payment Gateway Checkout API, EmailJS (`@emailjs/browser`)
- **Testing**: Node.js built-in test runner (`node --test`)
- **Hosting**: Vercel (`frontend/vercel.json`)
- **Icons**: Lucide React
- **Styling**: Vanilla CSS (CSS variables, Dark mode, Responsive flex/grid)
