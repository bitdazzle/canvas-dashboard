# Student Hub — Canvas Dashboard

A personal dashboard for students using **Canvas LMS**. It pulls your active courses and assignments via the Canvas REST API and presents them in a clean, theme-able interface — with this-week/next-week buckets, a sortable courses table, and drill-down modals for every course and assignment.

---

## Table of Contents

1. [What This Application Does](#what-this-application-does)
2. [Architecture](#architecture)
3. [Project Structure](#project-structure)
4. [How to Run](#how-to-run)
5. [API Reference](#api-reference)
6. [Test Cases](#test-cases)

---

## What This Application Does

**Student Hub** is a read-only frontend dashboard that authenticates against the Canvas LMS REST API using a personal access token stored server-side. Students can:

- **See assignments due this week and next week** in expandable week-bucket cards, sorted by due date, with status pills (submitted / pending / missing / late).
- **Browse all active courses** in a sortable table showing teacher, term, total assignments, and pending count.
- **Drill into any course** via a modal that lists all assignments, filterable by due-date status or assignment group, with per-section sortable columns.
- **Inspect any assignment** via a detail modal that renders the full HTML description, shows points and due date (in Central time), and links directly back to Canvas.
- **Switch themes** between Light, Dark, and Soothing — choice is persisted in `localStorage`.

The Canvas API token never reaches the browser; all Canvas calls are made from Next.js API routes acting as a secure proxy.

---

## Architecture

```
Browser (React / Next.js Client Components)
      │
      │  fetch /api/...
      ▼
Next.js App Router — API Routes (Server)
      │
      │  Bearer token  ·  60-second ISR cache
      ▼
Canvas LMS REST API  (canvas.instructure.com or custom domain)
```

### Layers

| Layer | Location | Role |
|---|---|---|
| **Types** | `types/canvas.ts` | Shared TypeScript interfaces for `Course`, `Assignment`, `CourseLookup`, `ApiResponse`, etc. |
| **Canvas client** | `lib/canvas-client.ts` | Server-only module. Reads env vars, builds URLs, calls Canvas, maps raw responses to typed models. All Canvas HTTP calls have `next: { revalidate: 60 }` for ISR caching. |
| **Utilities** | `lib/utils.ts` | Pure functions: date formatting (CST), status normalisation, week-bucket logic, course name cleaning, assignment sorting and filtering. |
| **API routes** | `app/api/` | Four Next.js Route Handlers that proxy Canvas calls and return `{ success, data }` envelopes. |
| **Custom hook** | `hooks/use-dashboard.ts` | `useDashboard` — manages loading state for courses and assignments via `useState` + `useCallback`. Normalises assignment statuses and week-bucket labels after fetch. |
| **Components** | `components/` | Five client components: `ThemeSwitcher`, `WeekBuckets`, `CoursesTable`, `CourseModal`, `AssignmentModal`. |
| **Page** | `app/page.tsx` | Orchestrates the hook and renders header, week buckets, courses table, and the two modal portals. |

### Data Flow

```
app/page.tsx
 └─ useDashboard()
      ├─ fetchCourses()  →  GET /api/courses
      │     └─ getCourses() + getAssignmentsForCourse() per course
      │           → formats stats (total / pending counts)
      │           → builds courseLookup map (id → CourseLookup)
      │
      └─ fetchAssignments()  →  GET /api/assignments/all
            └─ getCourses() + getAssignmentsForCourse() per course
                  → filterRecentAssignments() (last 12 months)
                  → normalizeStatus() + getDueBucketLabel() per assignment
                  → merges updated stats into courseLookup
```

Modals fetch on demand:

- `CourseModal` → `GET /api/courses/{courseId}/assignments`
- `AssignmentModal` → `GET /api/courses/{courseId}/assignments/{assignmentId}`

### Theme System

Three CSS themes are declared on `[data-theme]` selectors in `globals.css`. `ThemeSwitcher` writes `data-theme` to `<html>` and persists the choice in `localStorage` under the key `student-hub-theme`.

---

## Project Structure

```
canvas-dashboard/
├── app/
│   ├── api/
│   │   ├── assignments/all/route.ts          # GET all assignments (all courses)
│   │   └── courses/
│   │       ├── route.ts                      # GET courses with stats
│   │       └── [courseId]/
│   │           ├── assignments/
│   │           │   ├── route.ts              # GET assignments for one course
│   │           │   └── [assignmentId]/
│   │           │       └── route.ts          # GET single assignment detail
│   ├── globals.css                           # CSS variables, themes, component styles
│   ├── layout.tsx                            # HTML shell, Inter font, metadata
│   ├── loading.tsx                           # Next.js loading skeleton
│   └── page.tsx                             # Dashboard root page
├── components/
│   ├── AssignmentModal.tsx                  # Assignment detail modal
│   ├── CourseModal.tsx                      # Course assignments modal (accordion + table)
│   ├── CoursesTable.tsx                     # Sortable courses summary table
│   ├── ThemeSwitcher.tsx                    # Light / Dark / Soothing toggle
│   └── WeekBuckets.tsx                      # This Week / Next Week assignment cards
├── hooks/
│   └── use-dashboard.ts                     # Data-fetching and state hook
├── lib/
│   ├── canvas-client.ts                     # Canvas REST API client (server-only)
│   └── utils.ts                             # Pure utility / formatting functions
├── types/
│   └── canvas.ts                            # Shared TypeScript types
├── .env.local                               # Local secrets (not committed)
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## How to Run

### Prerequisites

- **Node.js** 18 or later
- A **Canvas LMS personal access token** — generate one in Canvas under `Account → Settings → New Access Token`

### 1. Clone and install

```bash
git clone <repo-url>
cd canvas-dashboard
npm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root:

```bash
# Required — your Canvas API token
CANVAS_API_TOKEN=your_token_here

# Optional — defaults to canvas.instructure.com
# Set this if your institution uses a custom Canvas domain
CANVAS_DOMAIN=yourschool.instructure.com
```

> **Security note:** `.env.local` is listed in `.gitignore` and never committed. The token is only read by Next.js API routes (server-side) and is never sent to the browser.

### 3. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The dashboard loads your active courses and assignments automatically.

### 4. Build for production

```bash
npm run build
npm start
```

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start dev server with hot reload on port 3000 |
| `npm run build` | Compile and optimise for production |
| `npm start` | Serve the production build |
| `npm run lint` | Run ESLint |

---

## API Reference

All routes return a consistent envelope:

```json
{ "success": true,  "data": <payload> }
{ "success": false, "error": "Human-readable message" }
```

Canvas 4xx errors are forwarded as-is; Canvas 5xx errors are surfaced as 502.

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/courses` | Active courses with per-course assignment stats (total / pending). |
| `GET` | `/api/assignments/all` | All assignments across all courses, filtered to the last 12 months. |
| `GET` | `/api/courses/:courseId/assignments` | All assignments for a single course. |
| `GET` | `/api/courses/:courseId/assignments/:assignmentId` | Full detail for one assignment (includes HTML description). |

Canvas responses are cached for **60 seconds** via Next.js ISR (`next: { revalidate: 60 }`).

---

## Test Cases

No test runner is installed by default. The recommended setup is **Jest** + **React Testing Library**:

```bash
npm install --save-dev jest jest-environment-jsdom @testing-library/react @testing-library/jest-dom ts-jest @types/jest
```

The test cases below are organized by layer. Pure utility functions can be tested with zero mocking. API routes require a mock for `lib/canvas-client`. Components require `@testing-library/react`.

---

### `lib/utils.ts` — Pure Function Tests

#### `cleanCourseName`

| Input | Expected output |
|---|---|
| `"MATH 101 (Spring 2024)"` | `"MATH 101"` |
| `"CS 301 - Advanced Topics"` | `"CS 301"` |
| `"History"` | `"History"` |
| `""` | `""` |

```ts
describe('cleanCourseName', () => {
  it('strips parenthetical suffix', () => expect(cleanCourseName('MATH 101 (Spring 2024)')).toBe('MATH 101'));
  it('strips dash annotation', () => expect(cleanCourseName('CS 301 - Advanced')).toBe('CS 301'));
  it('returns plain name unchanged', () => expect(cleanCourseName('History')).toBe('History'));
  it('handles empty string', () => expect(cleanCourseName('')).toBe(''));
});
```

#### `normalizeStatus`

| `status` / `workflow_state` | Expected |
|---|---|
| `"submitted"` | `"submitted"` |
| `"graded"` | `"submitted"` |
| `"done"` | `"submitted"` |
| `"missing"` | `"missing"` |
| `"late"` | `"late"` |
| `"unsubmitted"` | `"pending"` |
| `"todo"` | `"pending"` |
| `"some_unknown_state"` | `"some_unknown_state"` |

```ts
describe('normalizeStatus', () => {
  const make = (status: string) => ({ status, workflow_state: status } as Assignment);
  it.each([
    ['graded', 'submitted'],
    ['done', 'submitted'],
    ['missing', 'missing'],
    ['late', 'late'],
    ['unsubmitted', 'pending'],
  ])('maps %s → %s', (raw, expected) => expect(normalizeStatus(make(raw))).toBe(expected));
});
```

#### `statusClassName`

| Status | Expected class |
|---|---|
| `"submitted"` | `"status-submitted"` |
| `"missing"` | `"status-missing"` |
| `"late"` | `"status-late"` |
| `"pending"` | `"status-pending"` |
| `"anything-else"` | `"status-neutral"` |

#### `getDueBucketLabel`

| Input | Scenario | Expected |
|---|---|---|
| `null` | No due date | `null` |
| `"invalid-date"` | Unparseable | `null` |
| ISO string within current week (Sun–Sat) | Due this week | `"This Week"` |
| ISO string within next week | Due next week | `"Next Week"` |
| ISO string 3 weeks from now | Outside window | `null` |

#### `formatCST`

| Input | Expected |
|---|---|
| `null` | `"N/A"` |
| `"not-a-date"` | `"Invalid Date"` |
| `"2024-06-15T12:00:00Z"` | Contains `"Jun 15, 2024"` and `"CST"` or `"CDT"` |

#### `filterRecentAssignments`

- Assignment with `created_at` 2 years ago → filtered out
- Assignment with `created_at` 6 months ago → kept
- Assignment with no `created_at` but `due_at` within 1 year → kept
- Assignment with neither date → filtered out

#### `sortByDueDate`

- Both have dates: earlier date sorts first (ascending)
- `due_at = null` sorts after assignments with a date
- Both `null` → order unchanged

---

### API Route Tests

Requires mocking `lib/canvas-client` exports.

#### `GET /api/courses`

```ts
// Mock getCourses, getAssignmentsForCourse, formatCoursesResponse
it('returns 200 with { success: true, data: [...] } on success');
it('returns 401 when Canvas returns 401');
it('returns 502 when Canvas returns 500');
it('returns 500 on unexpected throw');
```

#### `GET /api/assignments/all`

```ts
it('returns all assignments flattened across courses');
it('applies filterRecentAssignments per course');
it('returns empty array when Canvas has no active courses');
it('propagates 401 from Canvas as 401');
```

#### `GET /api/courses/[courseId]/assignments`

```ts
it('calls getAssignmentsForCourse with numeric courseId');
it('returns 404 when CanvasApiError status is 404');
it('returns empty data array when course has no assignments');
```

#### `GET /api/courses/[courseId]/assignments/[assignmentId]`

```ts
it('returns assignment detail on success');
it('returns 404 when assignment not found');
it('returns 502 on Canvas server error');
```

---

### Component Tests (React Testing Library)

#### `ThemeSwitcher`

```ts
it('renders three buttons: Light, Dark, Soothing');
it('marks "Dark" as active by default (aria-pressed="true")');
it('clicking "Light" sets data-theme="light" on <html> and saves to localStorage');
it('on mount reads saved theme from localStorage and applies it');
```

#### `WeekBuckets`

```ts
it('renders "All Caught Up!" when no assignments have a dueBucket');
it('renders one card per bucket label that has assignments');
it('displays assignment name and formatted due date');
it('clicking a week card expand button toggles is-expanded class');
it('clicking "View details" calls onViewAssignment with correct courseId and assignmentId');
it('shows course code and cleaned name from courseLookup');
```

#### `CoursesTable`

```ts
it('renders "No active courses." when courses is empty');
it('renders one row per course');
it('clicking a column header sorts ascending; clicking again sorts descending');
it('pending count cell has class "pending-danger" when pending > 0');
it('pending count cell has class "pending-ok" when pending === 0');
it('clicking a row calls onCourseClick with the correct courseId');
it('pressing Enter on a row calls onCourseClick');
```

#### `CourseModal`

```ts
it('fetches assignments on mount for the given courseId');
it('shows a skeleton while loading');
it('renders "Due" and "Past Assignments" sections by default');
it('switching filter to "By Assignment Group" re-groups rows by group name');
it('clicking a section header collapses/expands it');
it('clicking "View" in a row calls onViewAssignment');
it('clicking the backdrop closes the modal');
it('filters out "Imported Assignments" group');
```

#### `AssignmentModal`

```ts
it('fetches assignment detail on mount');
it('renders assignment name, points, due date, course display');
it('renders HTML description via dangerouslySetInnerHTML');
it('renders "No description provided." when description is null');
it('shows error state when API call fails');
it('"Open in Canvas" link has correct href and opens in new tab');
it('clicking backdrop closes the modal');
```

---

### `hooks/use-dashboard.ts`

```ts
// Use renderHook from @testing-library/react
it('starts with isLoadingCourses and isLoadingAssignments both true');
it('fetchCourses sets courses and builds courseLookup from /api/courses');
it('fetchCourses filters courses without a teacher');
it('fetchAssignments attaches statusLabel and dueBucket to each assignment');
it('fetchAssignments filters out "Imported Assignments" group');
it('fetchAssignments updates stats in courseLookup after load');
it('fetchCourses handles network error gracefully — sets empty state');
it('fetchAssignments handles API success:false — sets empty array');
```
