# Carrot Harvest Load Tracker — Project Spec

## Overview

A mobile-first web app for a carrot farming operation. During harvest season,
workers in the field use this app to log trailer loads in real time. The app
also provides a dashboard with data insights for the farm owner.

The design should be visually elegant but extremely simple and functional —
workers are using this on their phones outdoors in a field.

**Do not make any technology or architecture decisions not covered in this spec
without asking first.**

---

## Tech Stack

Use exactly this stack. Do not deviate or substitute without asking.

- **Framework:** Next.js 14 (App Router)
- **Database:** SQLite via `better-sqlite3`
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **Hosting:** Railway

The SQLite database file must be stored at `/data/harvest.db`. On Railway
this path will be a persistent volume. Locally it can live at the project
root under `/data/harvest.db`. Create the `/data` directory and initialize
the database on app startup if it does not already exist.

---

## Design Direction

- **Aesthetic:** Clean, refined, and elegant — but deeply functional. Think
  of a well-designed field tool, not a corporate dashboard.
- **Color palette:**
  - Background: warm off-white `#FAF7F2`
  - Primary accent: earthy orange `#E07B39`
  - Text: dark charcoal `#1C1C1C`
  - Secondary text: muted gray `#6B6B6B`
  - Success: `#4CAF50`
  - Card background: white `#FFFFFF`
  - Border: light gray `#E8E8E8`
- **Typography:** Use Google Fonts loaded via `next/font/google`.
  - Headings: `Fraunces` (serif, characterful)
  - Body: `DM Sans` (clean, highly legible)
- **Mobile-first:** Everything must work perfectly on a phone screen.
  - Minimum tap target size: 48px height
  - Minimum font size 16px on all inputs (prevents iOS auto-zoom)
  - No horizontal scrolling anywhere
  - Bottom tab bar fixed to the bottom of the screen
- **Micro-interactions:**
  - After a load is successfully logged, show a green checkmark animation
    with the text "Load logged!" for 2 seconds, then reset the form
  - All buttons must have a clear pressed/active state
  - Form inputs must have a clear focused state using the orange accent color

---

## Database Schema

Initialize the SQLite database on app startup using the following exact SQL.
Use `CREATE TABLE IF NOT EXISTS` so it is safe to run on every startup.

```sql
CREATE TABLE IF NOT EXISTS seasons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS loads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  season_id INTEGER NOT NULL REFERENCES seasons(id) ON DELETE CASCADE,
  trailer_number TEXT NOT NULL,
  company TEXT NOT NULL,
  notes TEXT,
  logged_at TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);
```

On first startup, if the `seasons` table is empty, insert one default season:

```sql
INSERT INTO seasons (name) VALUES ('Harvest 2025');
```

---

## API Routes

Build the following API routes under `app/api/`. Use `better-sqlite3`
directly — no ORM. All responses are JSON.

### Seasons

- `GET /api/seasons`
  Returns all seasons ordered by `created_at DESC`.

- `POST /api/seasons`
  Body: `{ name: string }`
  Creates a new season. Returns the created season object.

- `DELETE /api/seasons/[id]`
  Deletes the season and all its loads (CASCADE handles this).
  Returns `{ success: true }`.

### Loads

- `GET /api/loads?season_id=X`
  Returns all loads for the given season, ordered by `logged_at DESC`.

- `POST /api/loads`
  Body: `{ season_id, trailer_number, company, notes? }`
  Creates a new load. `logged_at` is set automatically to now.
  Returns the created load object.

- `PUT /api/loads/[id]`
  Body: `{ trailer_number, company, notes }`
  Updates a load. Do NOT update `logged_at` — the original timestamp
  must be preserved.
  Returns the updated load object.

- `DELETE /api/loads/[id]`
  Deletes a single load. Returns `{ success: true }`.

### Stats

- `GET /api/stats?season_id=X`
  Returns the following aggregated data for the given season:

  ```json
  {
    "total_loads": 142,
    "loads_today": 12,
    "top_trailer": "T-04",
    "top_company": "Grimmway Farms",
    "loads_per_day": [
      { "date": "2025-10-01", "count": 18 },
      { "date": "2025-10-02", "count": 24 }
    ],
    "loads_by_company": [
      { "company": "Grimmway Farms", "count": 80 },
      { "company": "Bolthouse", "count": 62 }
    ],
    "loads_by_trailer": [
      { "trailer_number": "T-04", "count": 35 },
      { "trailer_number": "T-07", "count": 28 }
    ]
  }
  ```

---

## App Structure

The app has three views navigated via a bottom tab bar fixed to the bottom
of the screen on mobile. The tab bar has three tabs with icons and labels:

1. **Log** (home icon) — default view, route `/`
2. **Dashboard** (chart icon) — route `/dashboard`
3. **Settings** (gear icon) — route `/settings`

---

## View 1: Log a Load (`/`)

This is the primary screen workers use in the field. It must be extremely
simple — one job, no distractions.

### Layout
- Page heading: "Log a Load" in the Fraunces heading font
- Subheading showing current date and time, updating every minute
- A small pill or badge showing "X loads today" that updates after each
  successful submission

### Form fields (in this order)
1. **Trailer Number** (required)
   - Text input
   - Label: "Trailer Number"
   - Placeholder: "e.g. T-04"
   - Use `inputMode="numeric"` to show numeric keyboard on mobile
   - Large input, easy to tap

2. **Company** (required)
   - Text input
   - Label: "Company"
   - Placeholder: "e.g. Grimmway Farms"

3. **Notes** (optional)
   - Textarea, 3 rows
   - Label: "Notes (optional)"
   - Placeholder: "e.g. partial load, field 3"

4. **Season** (required)
   - Dropdown select showing all seasons from the database
   - Label: "Season"
   - Pre-selects the most recently created season automatically
   - If there are no seasons, show a message: "No seasons found. Go to
     Settings to create one."

### Submit button
- Full width, large, orange background, white text
- Label: "Log Load"
- Disabled and shows a spinner while the request is in flight
- On success: show a green checkmark animation and "Load logged!" message
  for 2 seconds, then reset Trailer Number, Company, and Notes fields.
  Keep the Season selector on its current value.
- On error: show a red error message below the button explaining what
  went wrong

### Validation
- Do not submit if Trailer Number or Company are empty
- Show inline validation errors below the relevant field if the user
  tries to submit with empty required fields

---

## View 2: Dashboard (`/dashboard`)

The dashboard gives the farm owner a clear overview of all activity.

### Season filter
- Dropdown at the top of the page to select which season to view
- Defaults to the most recently created season
- All data on the page filters based on this selection

### Summary cards
Four cards in a 2x2 grid showing:
1. **Total Loads** — total load count for the selected season
2. **Loads Today** — count of loads logged today
3. **Top Trailer** — trailer number with the most loads this season
4. **Top Company** — company name with the most loads this season

### Charts section
Three charts, each with a clear title above it:

1. **Loads Per Day** (bar chart)
   - X-axis: date (formatted as "Oct 1", "Oct 2", etc.)
   - Y-axis: number of loads
   - Uses the orange accent color for bars
   - Shows all days in the selected season

2. **Loads by Company** (horizontal bar chart)
   - Y-axis: company name
   - X-axis: number of loads
   - Sorted by count descending

3. **Loads by Trailer** (horizontal bar chart)
   - Y-axis: trailer number
   - X-axis: number of loads
   - Sorted by count descending

All charts must be responsive and work on mobile screen widths.
Use Recharts for all charts.

### CSV Export button
- Positioned at the top right of the dashboard near the season filter
- Label: "Export CSV"
- Exports all loads for the selected season as a downloadable CSV file
- CSV columns: Date/Time, Trailer #, Company, Notes, Season

### Load log table
Below the charts, a table of all individual loads for the selected season.

- Sorted by most recent first
- Columns: Date/Time, Trailer #, Company, Notes, Actions
- Date/Time formatted as: "Oct 3, 2025 2:34 PM"
- The Actions column has two icon buttons per row: Edit (pencil icon)
  and Delete (trash icon)
- On mobile, the table must be horizontally scrollable if needed

### Edit load (modal)
- Clicking Edit opens a modal overlay (not a new page)
- The modal has the load's current Trailer Number, Company, and Notes
  pre-filled
- The original timestamp is shown but cannot be edited
- A "Save Changes" button submits the update via `PUT /api/loads/[id]`
- A "Cancel" button closes the modal without saving
- On success, close the modal and refresh the table

### Delete load (confirmation)
- Clicking Delete shows a confirmation dialog: "Are you sure you want
  to delete this load? This cannot be undone."
- Two buttons: "Cancel" and "Delete" (red)
- On confirm, call `DELETE /api/loads/[id]`, then refresh the table

---

## View 3: Settings (`/settings`)

A simple management page for seasons.

### Existing seasons list
- List all seasons with their name and creation date
- Each season has a Delete button (red, trash icon)
- Deleting a season shows a warning dialog: "Deleting this season will
  permanently delete all loads in it. This cannot be undone."
- On confirm, call `DELETE /api/seasons/[id]` and refresh the list

### Create new season
- A simple form with one field: Season Name (e.g. "Harvest 2026")
- A "Create Season" button that calls `POST /api/seasons`
- On success, add the new season to the list and clear the input

---

## Error Handling

- All API routes must return appropriate HTTP status codes (200, 201,
  400, 404, 500)
- All API errors must return `{ error: "message" }` JSON
- The frontend must handle loading states, success states, and error
  states for every API call
- Never show a blank screen — always show a meaningful message if
  something goes wrong

---

## Railway Deployment

Add a `railway.toml` file to the project root with this exact content:

```toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "npm run start"

[[volumes]]
mountPath = "/data"
```

---

## Environment Variables

Create a `.env.local` file at the project root for local development:

```
DATABASE_PATH=./data/harvest.db
```

On Railway, set this environment variable in the Railway dashboard:

```
DATABASE_PATH=/data/harvest.db
```

---

## .gitignore

Make sure `.gitignore` includes:

```
/data/harvest.db
.env.local
```

The `/data` folder itself should be kept in git using a `.gitkeep` file
so Railway knows to create it.

---

## File Structure

The project should follow this structure exactly:

```
/
├── app/
│   ├── layout.tsx            # Root layout with bottom tab bar
│   ├── page.tsx              # Log a Load view
│   ├── dashboard/
│   │   └── page.tsx          # Dashboard view
│   ├── settings/
│   │   └── page.tsx          # Settings view
│   └── api/
│       ├── seasons/
│       │   ├── route.ts      # GET, POST
│       │   └── [id]/
│       │       └── route.ts  # DELETE
│       ├── loads/
│       │   ├── route.ts      # GET, POST
│       │   └── [id]/
│       │       └── route.ts  # PUT, DELETE
│       └── stats/
│           └── route.ts      # GET
├── lib/
│   └── db.ts                 # SQLite connection and initialization
├── components/
│   ├── BottomNav.tsx          # Bottom tab bar
│   ├── LoadForm.tsx           # Log a Load form
│   ├── EditLoadModal.tsx      # Edit load modal
│   ├── DeleteConfirm.tsx      # Reusable confirmation dialog
│   └── charts/
│       ├── LoadsPerDay.tsx
│       ├── LoadsByCompany.tsx
│       └── LoadsByTrailer.tsx
├── data/
│   └── .gitkeep              # Keeps /data in git without the db file
├── .env.local
├── .gitignore
├── railway.toml
├── next.config.js
├── tailwind.config.js
├── package.json
└── CLAUDE.md                 # This file
```

---

## Step-by-Step Build Order

Build the app in this exact order. Complete and verify each step before
moving to the next. Ask me to confirm before moving to the next step.

1. Initialize the Next.js 14 project with Tailwind CSS
2. Install dependencies: `better-sqlite3`, `recharts`, `@types/better-sqlite3`
3. Set up `lib/db.ts` — SQLite connection, table creation, and seed data
4. Build all API routes and verify each one works with a test request
5. Build the `BottomNav` component and root layout with fonts
6. Build the Log a Load page (`/`)
7. Build the Settings page (`/settings`)
8. Build the Dashboard page (`/dashboard`) including all charts
9. Build the Edit modal and Delete confirmation dialog
10. Add the CSV export functionality
11. Test the full app end to end locally
12. Add `railway.toml` for deployment
13. Run `npm run build` and fix any errors before finishing
