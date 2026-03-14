// Run this to encode your private key for Vercel
// node encode-key.js

const fs = require('fs');

// Replace with path to your service account JSON file
const serviceAccount = JSON.parse(fs.readFileSync('journal-bot-490215-f9d0e6e9fd1d.json', 'utf8'));

// Encode the private key
const encodedKey = Buffer.from(serviceAccount.private_key).toString('base64');

console.log('Add this to Vercel environment variables:');
console.log('\nGOOGLE_PRIVATE_KEY_BASE64=' + encodedKey);
console.log('\nThen update api/webhook.js to decode it');
