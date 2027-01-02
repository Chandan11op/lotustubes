import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..');
const storePath = path.join(serverRoot, 'data', 'store.json');

// Configure ephemeral test admin key via env BEFORE importing app
process.env.ADMIN_API_KEY = 'smoke-test-key-' + Date.now();
process.env.MONGODB_URI = '';

const { initStorage } = await import('../src/db/store.js');
const { createApp } = await import('../src/app.js');

const hadStoreBefore = fs.existsSync(storePath);
const storeBackup = hadStoreBefore ? fs.readFileSync(storePath, 'utf8') : null;

await initStorage();
const app = createApp();
const server = app.listen(0);
await new Promise((r) => server.once('listening', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

try {
  // 1. Health
  const health = await fetch(`${base}/api/health`).then((r) => r.json());
  assert.equal(health.success, true);
  assert.equal(health.storage, 'file-store');
  assert.equal(health.emailConfigured, false);

  // 2. Categories & Products
  const cats = await fetch(`${base}/api/categories`).then((r) => r.json());
  assert.equal(cats.count, 11);

  const prods = await fetch(`${base}/api/products`).then((r) => r.json());
  assert.ok(prods.count >= 50, `Expected >=50 products, got ${prods.count}`);

  const detail = await fetch(`${base}/api/products/${prods.data[0].slug}`).then((r) => r.json());
  assert.equal(detail.success, true);
  assert.equal(detail.data.slug, prods.data[0].slug);

  // 3. Industries & News
  const inds = await fetch(`${base}/api/industries`).then((r) => r.json());
  assert.equal(inds.count, 6);

  const news = await fetch(`${base}/api/news`).then((r) => r.json());
  assert.ok(news.count >= 1);

  // 4. Catalogues + Path Traversal Check
  const catalogMeta = await fetch(`${base}/api/catalogues`).then((r) => r.json());
  assert.equal(catalogMeta.master.available, true);
  assert.ok(catalogMeta.datasheetCount >= 40);

  const traversalRes = await fetch(`${base}/api/catalogues/datasheet?path=../../server/package.json`);
  assert.ok([400, 403].includes(traversalRes.status), `Expected 400/403, got ${traversalRes.status}`);

  // 5. Protected Admin Endpoint rejects missing/wrong key
  const unauthRes = await fetch(`${base}/api/enquiries`);
  assert.equal(unauthRes.status, 401);

  const wrongKeyRes = await fetch(`${base}/api/enquiries`, {
    headers: { 'x-admin-key': 'wrong' },
  });
  assert.equal(wrongKeyRes.status, 401);

  // 6. Contact & Enquiry Validation + Persistence Roundtrip
  const badContact = await fetch(`${base}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A' }),
  });
  assert.equal(badContact.status, 400);

  const goodContact = await fetch(`${base}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Test Buyer',
      company: 'Test Corp',
      email: 'buyer@example.com',
      phone: '+91 9800000000',
      subject: 'Smoke Test Enquiry',
      message: 'Testing end-to-end backend contact persistence.',
    }),
  }).then((r) => r.json());
  assert.equal(goodContact.success, true);
  assert.match(goodContact.data.reference, /^LT-MSG-/);
  assert.equal(goodContact.data.emailStatus, 'not_configured');

  const goodRfq = await fetch(`${base}/api/enquiries`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      productSlug: 'ss-ep-pipe',
      productName: 'SS EP Pipe',
      name: 'Smoke Test Engineer',
      company: 'Test Pharma',
      email: 'eng@example.com',
      phone: '+91 9811111111',
      location: 'Mumbai, India',
      materialGrade: 'SS 316L',
      quantity: '100 meters',
    }),
  }).then((r) => r.json());
  assert.equal(goodRfq.success, true);
  assert.match(goodRfq.data.reference, /^LT-RFQ-/);

  const goodDoc = await fetch(`${base}/api/quality-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Smoke Test QA',
      company: 'Test Bio',
      email: 'qa@example.com',
      phone: '+91 9822222222',
      documentType: 'Mill Test Certificate (MTC) Inquiry',
      productReference: 'SS 316L EP Tube',
    }),
  }).then((r) => r.json());
  assert.equal(goodDoc.success, true);
  assert.match(goodDoc.data.reference, /^LT-DOC-/);

  // Admin read confirms persistence
  const adminEnq = await fetch(`${base}/api/enquiries`, {
    headers: { 'x-admin-key': process.env.ADMIN_API_KEY },
  }).then((r) => r.json());
  assert.ok(adminEnq.data.some((e) => e.reference === goodRfq.data.reference));

  // Admin news CRUD roundtrip
  const createdNews = await fetch(`${base}/api/news`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': process.env.ADMIN_API_KEY,
    },
    body: JSON.stringify({
      title: 'Smoke Test Update',
      category: 'Company News',
      date: '2027-01-01',
      summary: 'Temporary smoke test article verifying admin write path.',
      content: 'Body text.',
    }),
  }).then((r) => r.json());
  assert.equal(createdNews.success, true);

  const delRes = await fetch(`${base}/api/news/${createdNews.data.id}`, {
    method: 'DELETE',
    headers: { 'x-admin-key': process.env.ADMIN_API_KEY },
  }).then((r) => r.json());
  assert.equal(delRes.success, true);

  console.log('ALL BACKEND SMOKE TESTS PASSED:', {
    categories: cats.count,
    products: prods.count,
    industries: inds.count,
    datasheets: catalogMeta.datasheetCount,
    contactRef: goodContact.data.reference,
    rfqRef: goodRfq.data.reference,
    docRef: goodDoc.data.reference,
  });
} finally {
  server.close();
  // Clean up ephemeral smoke-test mutations from store.json
  if (hadStoreBefore && storeBackup !== null) {
    fs.writeFileSync(storePath, storeBackup, 'utf8');
  } else if (fs.existsSync(storePath)) {
    fs.unlinkSync(storePath);
  }
}
