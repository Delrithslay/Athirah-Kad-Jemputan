Migration: Copy `wish` fields from `rsvps` into the `wishes` collection

What this does
- Scans all documents in `rsvps` and finds entries where the `wish` field is non-empty.
- For each such RSVP, creates a document in `wishes` with `{ name, text, createdAt }` unless an identical wish (same `name` and `text`) already exists.
- Uses batching to avoid exceeding Firestore limits.

Prerequisites
- Node.js installed locally.
- A Firebase service account JSON key downloaded and available in the project root as `serviceAccountKey.json`, or set the `GOOGLE_APPLICATION_CREDENTIALS` environment variable to the key path.

Setup
1. From the project root, initialize a minimal package and install the admin SDK:

```bash
npm init -y
npm install firebase-admin
```

2. Place your service account key at `serviceAccountKey.json` (or export its path):

```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/serviceAccountKey.json"   # macOS / Linux
setx GOOGLE_APPLICATION_CREDENTIALS "C:\path\to\serviceAccountKey.json" # Windows (new shell)
```

How to run
- Dry-run (no writes, just lists what would be created):

```bash
node scripts/migrate-wishes.js --dry-run
```

- Actual migration (will create documents in `wishes`):

```bash
node scripts/migrate-wishes.js
```

Notes
- The script checks for duplicates by matching both `name` and `text`. If you prefer a different deduplication strategy, edit `scripts/migrate-wishes.js`.
- Batches are limited to 500 writes; the script handles larger sets by splitting into chunks.
- Always run the dry-run first and verify results in the Firestore console before committing.
