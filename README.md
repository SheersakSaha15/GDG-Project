# GDGC VIT Bhopal — Recruitment & Certificates Portal

A unified web portal for **GDGC VIT Bhopal** to collect core team and leadership applications, run blind rubric-based reviews, track candidate rankings and statuses, and generate bulk PNG certificates from templates—replacing scattered Google Forms, spreadsheets, and manual certificate edits.

---

## Tech Stack

* **Frontend:** React (Vite), plain JavaScript, `react-router-dom`, custom CSS with Google brand tokens
* **Backend / Auth:** Firebase Authentication (Google Sign-In) + Cloud Firestore
* **Certificates:** HTML5 Canvas + Google Fonts + `jszip` (runs entirely in the browser; no files uploaded to a server)

---

## Features

### 1. Authentication & Role-Based Routing
* **Google Sign-In (`/login`):** Two-panel branded login screen using Firebase Auth (`signInWithPopup`).
* **Automatic Profile Creation:** On first sign-in, creates `users/{uid}` in Firestore (`id`, `name`, `email`, `role: "applicant"`).
* **Route Protection (`ProtectedRoute`):** Waits for Firebase Auth and Firestore profile loading before redirecting, prevents logged-in refresh bounces, and routes unauthorized role access to `/unauthorized`.
* **Role-Aware Navbar:** Shows only the links permitted for the signed-in user's role, along with their name, role badge, and **Sign out**.

### 2. Applicant Portal (`/apply`)
* **Two Application Tracks:** Toggle between **Team Member** (`team_member`) and **Team Lead & Co-Lead** (`lead_co_lead`).
* **Config-Driven Form:** Rendered from `src/config/applicationForm.js` across all 9 GDGC teams, including track-specific fields (`Position You Are Applying For` and delegation question for Lead/Co-Lead; batch options tailored per track with an `Other` option).
* **Client-Side Validation:** Enforces required fields, VIT Bhopal registration number format (e.g. `25BCE10267`), `@vitbhopal.ac.in` college email addresses, and `https://` URLs for LinkedIn, Resume Drive, GitHub, and optional Portfolio links.
* **Submission & Status View:** Saves to `applications/{uid}_{type}` with `status: "submitted"`. Returning applicants see their submitted answers, clickable links, and current status badge instead of the form.

### 3. Reviewer Portal (`/review` & `/review/:id`)
* **Applications Table (`/review`):** Lists applications with **Name**, **Team**, **Position**, **Year**, and **Status**, with filters for **Team**, **Position**, and **Status**.
* **Application Detail (`/review/:id`):** Displays all applicant answers and external links (Resume, GitHub, LinkedIn, Portfolio) opening safely in a new tab (`rel="noopener noreferrer"`).
* **Blind Scoring Panel:**
  * Loads the rubric matching the applicant's role (`team_member`, `team_lead`, or `co_lead`).
  * Shows whole-number inputs (`0` to each criterion's `maxScore`), a live total, a comment box, and a two-step final confirmation step.
  * Other reviewers' scores are **never fetched or shown** until the reviewer submits their own score.
  * After submission, shows the reviewer's submitted breakdown plus all peer reviewers' scores, comments, and average total.
  * Reviewers cannot see the scoring form on their own application.

### 4. Admin Console, Rubrics, Summary & Certificates
* **Admin Summary (`/admin/summary` & `/admin/summary/:id`):**
  * Aggregates all scores (`getAllScores`) against each position's rubric max total and sorts applications by average score percentage descending (unreviewed applications appear last).
  * Filters by **Team**, **Position**, and **Status**, and includes a per-row **Status** dropdown (`submitted`, `under_review`, `shortlisted`, `accepted`, `rejected`) with optimistic updates that revert on error.
  * Clicking a row opens `/admin/summary/:id`, where admins see a **read-only "All Scores"** section (reviewer names, scores, comments, and average) with no scoring form.
* **Rubric Setup (`/admin/rubrics`):**
  * One editable card each for **Team Lead** (`team_lead`), **Co-Lead** (`co_lead`), and **Team Member** (`team_member`).
  * Supports creating sensible default rubrics, adding, renaming (preserving stable criterion IDs), reordering, and removing criteria, setting `maxScore` (`1–10`), and incrementing rubric `version` on save.
* **User & Role Management Console (`/admin`):**
  * Lists all registered users and lets admins update any other user's role (`applicant`, `reviewer`, `admin`). An admin's own row is disabled to prevent self-demotion.
* **Bulk Certificate Generator (`/admin/certificates`):**
  * Runs 100% locally in the browser—nothing is uploaded or saved to Firebase.
  * Upload a template image (PNG/JPG/WebP), click anywhere on the preview to store fractional `(x, y)` coordinates, and customize Google Font, size, colour, alignment, and max width (long names automatically shrink to fit).
  * Paste names (one per line) or upload a `.csv` file; automatically trims whitespace, drops blank lines, warns about duplicate names, sanitizes filenames, and handles collisions (`Name.png`, `Name (2).png`).
  * Waits for the Google Font (`document.fonts.load`), renders each certificate at the image's natural resolution with a live progress bar, and bundles all PNGs into `gdgc-certificates.zip`.

---

## Roles & How to Get Different Roles

| Role | Navbar Tabs | Capabilities |
| :--- | :--- | :--- |
| **`applicant`** *(default)* | **Apply** | Submit an application for Team Member and/or Lead & Co-Lead and view their own submission status. Cannot read others' applications or access `/review` or `/admin/*`. |
| **`reviewer`** | **Review** | View all submitted applications (`/review`, `/review/:id`), submit blind rubric scores, and view peer scores only after submitting their own. |
| **`admin`** | **Summary**, **Rubrics**, **Certificates**, **Console** | Manage user roles (`/admin`), configure rubrics (`/admin/rubrics`), view ranked scores and update application statuses (`/admin/summary`), view read-only score breakdowns (`/admin/summary/:id`), and generate certificate ZIPs (`/admin/certificates`). |

### How role assignment works
1. **First Login (`applicant` by default):**
   When any user signs in with Google for the first time, the app creates `users/{uid}` with `role: "applicant"`. Firestore Security Rules (`firestore.rules`) enforce `request.resource.data.role == "applicant"` on creation, so users cannot assign themselves elevated roles from the client.
2. **Promoting Users via the Admin Console (`/admin`):**
   * Sign in as an existing **`admin`**.
   * Open **Console** (`/admin`) in the navbar.
   * Use the role dropdown on a user's row to switch them between `applicant`, `reviewer`, and `admin` (updates only the `role` field on `users/{uid}`).
   * Ask the user to refresh their browser (or sign out and back in) so `AuthContext` loads their updated role and unlocks the new routes.
   * *Note:* Your own row is disabled so an admin cannot accidentally demote themselves.
3. **Bootstrapping the Very First Admin:**
   Because every new account starts as `applicant` and only an `admin` can change roles in the app:
   1. Sign into the app once with your Google account so your `users/{uid}` document is created.
   2. Open the **Firebase Console → Firestore Database → `users`** collection and locate your user document (by `uid` or `email`).
   3. Change the `role` field from `"applicant"` to `"admin"` and save.
   4. Refresh the web app—you now have full admin access and can promote reviewers or other admins from **Console** (`/admin`).

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your Firebase web app config (never commit `.env`):
   ```env
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_APP_ID=
   ```
3. **Configure Firebase:**
   * Enable **Google** sign-in under **Firebase Console → Authentication → Sign-in method**.
   * Deploy `firestore.rules` to your Firebase project (`firebase deploy --only firestore:rules` or paste into **Firestore Database → Rules**).
4. **Run locally:**
   ```bash
   npm run dev
   ```
5. **Lint & build:**
   ```bash
   npm run lint
   npm run build
   ```
