const fs = require('fs');
const admin = require('firebase-admin');

async function main() {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || './serviceAccountKey.json';
  const dryRun = process.argv.includes('--dry-run');

  if (!fs.existsSync(keyPath)) {
    console.error(`Service account key not found at ${keyPath}. Set GOOGLE_APPLICATION_CREDENTIALS or place serviceAccountKey.json at project root.`);
    process.exit(1);
  }

  const serviceAccount = require(keyPath);

  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });

  const db = admin.firestore();

  console.log('Reading rsvps collection...');
  const rsvpsSnap = await db.collection('rsvps').get();
  const rsvps = rsvpsSnap.docs.map(d => ({ id: d.id, ...d.data() }));

  const candidates = rsvps.filter(r => r && r.wish && String(r.wish).trim().length > 0);

  if (candidates.length === 0) {
    console.log('No RSVP documents found with non-empty `wish` field. Nothing to migrate.');
    process.exit(0);
  }

  console.log(`Found ${candidates.length} RSVP(s) with non-empty wish.`);
  let created = 0;
  let skipped = 0;

  // Process in chunks to respect batch limits (500 writes/batch)
  for (let i = 0; i < candidates.length; i += 500) {
    const chunk = candidates.slice(i, i + 500);
    const batch = db.batch();

    for (const r of chunk) {
      const name = (r.name || 'Tetamu').toString();
      const text = String(r.wish).trim();

      // Check for an existing identical wish (same name + text)
      const existing = await db.collection('wishes')
        .where('name', '==', name)
        .where('text', '==', text)
        .limit(1)
        .get();

      if (!existing.empty) {
        skipped += 1;
        console.log(`Skipping duplicate wish for: ${name}`);
        continue;
      }

      if (dryRun) {
        console.log(`[dry-run] Would create wish for: ${name} — "${text.substring(0,80)}${text.length>80? '...':''}"`);
      } else {
        const ref = db.collection('wishes').doc();
        batch.set(ref, {
          name,
          text,
          // Preserve original timestamp if present, otherwise set server timestamp
          createdAt: r.createdAt || admin.firestore.FieldValue.serverTimestamp()
        });
        created += 1;
      }
    }

    if (!dryRun) {
      await batch.commit();
      console.log(`Committed batch for items ${i + 1}..${Math.min(i + 500, candidates.length)}.`);
    }
  }

  console.log('Migration finished.');
  console.log(`Created: ${created}. Skipped (duplicates): ${skipped}.`);
}

main().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
