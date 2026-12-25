# Daybook 2027

A self-contained planner website made with HTML, CSS, and JavaScript. It starts on **Tuesday, January 5, 2027**, the corrected first day of school. School hours are intentionally left blank until you know them.

## Open the planner

Keep `index.html`, `styles.css`, and `app.js` together. Open `index.html` in a modern browser. If your browser restricts saving data from local files, open a terminal in this folder, run `python3 -m http.server 8000`, then visit `http://localhost:8000`.

## What it includes

- A 2027 month calendar and daily planner with focus, to-dos, notes, schedule blocks, and a daily score from 0–100. The score is a snapshot based on focus, water, sleep, movement, and workout check-ins; it is meant as a guide, not a grade.
- A **2026 carry-over review** for goals you meant to do but did not finish. Add items, carry selected ones into your 2027 goals, or set them aside. Carry-over entries and decisions save locally and are included in JSON backups.
- Water, sleep, movement, and workout check-ins. Their starting targets are editable under **Goals & habits**.
- Editable starter goals plus custom goals. Use the + and − controls to track progress for each goal's week, month, or year.
- A driving log with separate daytime and nighttime hours.
- An optional school-week template. Add start/end times and select weekdays under **Calendar**; it begins on January 5. The template applies to selected weekdays through the year, and you can mark individual dates as school-off to handle breaks.
- **Export month** downloads timed calendar blocks as an `.ics` file for import into a digital calendar. It is a one-way export, not live two-way sync.
- **Export backup** downloads a JSON copy of the planner, including carry-overs and daily check-in data used for scores. **Import backup** replaces the planner data in this browser after confirmation.

## Data and privacy

The planner has no account, server, or cloud sync. Planner data is stored in the browser on the device where you use it. Export a backup before switching browsers/devices or clearing browser data. The website uses no external fonts or assets.
