/**
 * Local admin script to set admin custom claim for a user by email.
 * Usage:
 * 1. Download a service account JSON from Firebase Console -> Project Settings -> Service accounts
 *    and save it as `serviceAccountKey.json` in this `tools` folder (DO NOT commit it).
 * 2. Run:
 *    npm init -y
 *    npm install firebase-admin
 *    node set-admin.js admin@school.edu
 */

const admin = require('firebase-admin');
const path = require('path');

const keyPath = path.join(__dirname, 'serviceAccountKey.json');

try {
  const serviceAccount = require(keyPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
} catch (err) {
  console.error('Could not load serviceAccountKey.json. Put the key file in the tools folder.');
  console.error(err.message);
  process.exit(1);
}

async function setAdminByEmail(email) {
  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log(`Set admin claim for ${email} (uid: ${user.uid})`);
  } catch (err) {
    console.error('Error setting admin claim:', err.message || err);
  }
}

const email = process.argv[2];
if (!email) {
  console.error('Usage: node set-admin.js user@example.com');
  process.exit(1);
}

setAdminByEmail(email).then(() => process.exit());
