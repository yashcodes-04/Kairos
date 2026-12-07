# How the Kairos Project Connects: Architecture & Component Wiring

This document explains the technical architecture, component tree, provider hierarchy, state management layers, Razorpay & EmailJS integrations, and communication mechanisms of the Kairos frontend application.

---

## 1. Architectural Overview Diagram

```mermaid
graph TD
    subgraph RootLayer ["Entry & Context Providers"]
        IndexHTML[index.html] --> Main[main.jsx]
        Main --> ReduxProv["Redux Provider (store.js)"]
        ReduxProv --> ThemeProv[ThemeContext.jsx]
        ThemeProv --> AuthProv[AuthContext.jsx]
        AuthProv --> NotifProv[NotificationContext.jsx]
        NotifProv --> HashRouter["HashRouter (App.jsx)"]
    end

    subgraph RoutingLayer ["Routing & Guard Layer"]
        HashRouter --> ProtRoute[ProtectedRoute.jsx]
        ProtRoute -->|Public| Landing[LandingPage]
        ProtRoute -->|Public| Login[LoginPage]
        ProtRoute -->|Public| Register[RegisterPage]
        ProtRoute -->|Student Role| StudentDash[StudentDashboard]
        ProtRoute -->|Student Role| JobDetails[JobDetailsPage]
        ProtRoute -->|Student Role| CompanyProfile[CompanyProfilePage]
        ProtRoute -->|Student Role| StudentProfile[StudentProfilePage]
        ProtRoute -->|Student Role| EditPortfolio[EditPortfolioPage]
        ProtRoute -->|Recruiter Role| RecruiterDash[RecruiterDashboard]
        ProtRoute -->|Authenticated| Settings[SettingsPage]
    end

    subgraph ComponentLayer ["Reusable Component Layer"]
        StudentDash --> Navbar[Navbar.jsx]
        RecruiterDash --> Navbar
        StudentDash --> StudentSidebar[StudentSidebar.jsx]
        RecruiterDash --> RecruiterSidebar[RecruiterSidebar.jsx]
        StudentDash --> JobCardStudent[JobCardStudent.jsx]
        RecruiterDash --> JobCardRecruiter[JobCardRecruiter.jsx]
        RecruiterDash --> ApplicantsSection[ApplicantsSection.jsx]
        RecruiterDash --> AboutUsSection[AboutUsSection.jsx]
        RecruiterDash --> RecruitedWorkersSection[RecruitedWorkersSection.jsx]
        StudentDash --> SessionForm[SessionForm.jsx]
        HashRouter --> ToastRegion[ToastRegion.jsx]
    end

    subgraph ExternalAPIs ["External Integrations"]
        StudentDash --> RazorpayUtil[utils/razorpay.js]
        RazorpayUtil --> RazorpaySDK["Razorpay Checkout JS CDN"]
        RecruiterDash --> EmailService[services/emailService.js]
        EmailService --> EmailJSSDK["@emailjs/browser"]
    end

    subgraph StateLayer ["Data & State Infrastructure"]
        ReduxProv --> JobsSlice[store/jobsSlice.js]
        ReduxProv --> SessionsSlice[store/sessionsSlice.js]
        JobsSlice --> MockAPI[services/api.js]
        SessionsSlice --> MockAPI
        ComponentLayer --> MockAPI
        MockAPI --> Storage[(In-Memory / LocalStorage)]
    end
```

---

## 2. Bootstrapping & Provider Hierarchy

The application initializes in [`main.jsx`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/src/main.jsx) and wraps the component tree in a layered provider hierarchy:

```jsx
// main.jsx
<StrictMode>
  <Provider store={store}>       {/* Redux Toolkit store */}
    <App />
  </Provider>
</StrictMode>
```

Within [`App.jsx`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/src/App.jsx), providers are nested to supply global cross-cutting state, with high-traffic core routes (`LandingPage`, `LoginPage`, `RegisterPage`, `StudentDashboard`, `RecruiterDashboard`) directly imported for instant transitions and secondary pages lazy-loaded via `React.lazy`:

```jsx
// App.jsx
<ThemeProvider>                 {/* 1. Theme State (light/dark mode toggle) */}
  <AuthProvider>                {/* 2. Authentication State (cookie + localStorage) */}
    <NotificationProvider>      {/* 3. Notification State (toasts, unread popover items) */}
      <HashRouter>              {/* 4. Client-side Routing */}
        <Suspense fallback={<PageLoader />}>
          <Routes> ... </Routes>
        </Suspense>
        <ToastRegion />         {/* Global floating toast notification container */}
      </HashRouter>
    </NotificationProvider>
  </AuthProvider>
</ThemeProvider>
```

---

## 3. Route Guard & Role-Based Security

Protected pages are wrapped with [`ProtectedRoute.jsx`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/src/components/ProtectedRoute.jsx):
- Reads `user` from `useAuth()` (persisted via [`authCookie.js`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/src/utils/authCookie.js)).
- **Not logged in**: Redirects to `/#/login`.
- **Wrong role**: Redirects to the authorized workspace (`/student` or `/recruiter`).
- **Authorized**: Renders target page.

---

## 4. State Management Architecture

| Layer | Technology | Responsibilities |
| :--- | :--- | :--- |
| **Shared Async Data** | **Redux Toolkit** (`jobsSlice.js`, `sessionsSlice.js`) | Async thunks (`loadActiveJobs`, `loadRecruiterJobs`, `createJob`, `loadSkillSessions`, `createSkillSession`, `updateSkillSession`, `deleteSkillSession`). |
| **Cross-Cutting UI State** | **React Context** (`AuthContext`, `ThemeContext`, `NotificationContext`) | User session, light/dark theme, in-app toast alerts & notification popover. |
| **View & Filter State** | **React `useState` / `useMemo`** | Active sidebar tab, search/filter/sort controls, pagination state, modal state. |

---

## 5. External Integrations

### A. Razorpay Checkout (`utils/razorpay.js`)
- `loadRazorpayCheckout()` dynamically loads `https://checkout.razorpay.com/v1/checkout.js` on demand.
- Reads `import.meta.env.VITE_RAZORPAY_KEY_ID` (configured in `.env` locally or Vercel Environment Variables in production).
- `payWithRazorpay({ amount, description, prefill })` returns a Promise resolving with `response.razorpay_payment_id` on success.
- Cancelled bookings remain stored with `status: 'Cancelled'` and mock `rfnd_...` details for the **History** tab, while duplicate booking checks only block `booking.status !== 'Cancelled'` so students can rebook cleanly.

### B. EmailJS (`services/emailService.js`)
- Uses `@emailjs/browser` to send acceptance and rejection notifications to candidates when recruiters update application status.
- Configured via `VITE_EMAILJS_SERVICE_ID`, `VITE_EMAILJS_TEMPLATE_ID`, `VITE_EMAILJS_ACCEPTANCE_TEMPLATE_ID`, `VITE_EMAILJS_PUBLIC_KEY`, and optional `VITE_EMAILJS_REPLY_TO`.
- Prevents duplicate emails per application ID (`inFlight` and `sent` trackers) and ensures email failures never corrupt the underlying `Accepted`/`Rejected` status.

---

## 6. Service, Utilities & Test Layer

- **`services/api.js`**: Simulates async API responses (`asyncWrap`) backed by `localStorage`, enforcing vacancy decrements, auto-pausing/auto-rejection, booking seat limits, and cross-tab custom events.
- **`utils/`**: Pure helper modules for job filtering (`jobFilters.js`), pagination (`pagination.js`), recently viewed jobs (`recentlyViewedJobs.js`), worker monthly pay (`workerPay.js`), and auth cookies (`authCookie.js`).
- **`tests/`**: Automated unit tests using `node --test` covering About Us, acceptance/rejection emails, auth cookies, job filtering, pagination, recently viewed jobs, recruited workers, and Skill Exchange validation/refunds.

---

## 7. Deployment & Styling Architecture

- **Vercel Hosting**: [`frontend/vite.config.js`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/vite.config.js) sets `base: '/'` and consolidates vendor chunks (`vendor-react`, `vendor-redux`, `vendor-icons`, `vendor-misc`). [`frontend/vercel.json`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/vercel.json) rewrites all routes to `/index.html`.
- **Styling**: Unified Vanilla CSS design tokens in [`index.css`](file:///c:/Users/yashx/OneDrive/Desktop/FrondEnd%20FINAL/frontend/src/index.css) plus modular component/page stylesheets (`AboutUsSection.css`, `BookedSessionsPage.css`, `MySessionsPage.css`, `RecruitedWorkersSection.css`, `SessionEarningsPage.css`, `SessionForm.css`, `SkillExchangePage.css`).
