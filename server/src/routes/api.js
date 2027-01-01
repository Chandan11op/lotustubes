import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  COMPANY_INFO,
  DEPARTMENT_DESKS,
  INDUSTRIES,
} from '../data/siteData.js';
import {
  createContact,
  createEnquiry,
  createNews,
  createQualityRequest,
  deleteNews,
  getCategories,
  getMasterCataloguePath,
  getNewsById,
  getProductBySlug,
  getProductsPublicDir,
  getStorageStatus,
  listContacts,
  listEnquiries,
  listNews,
  listProducts,
  listQualityRequests,
  updateNews,
} from '../db/store.js';
import { ENV } from '../config/env.js';
import { isEmailConfigured, sendNotificationEmail } from '../services/emailService.js';
import { requireAdminKey } from '../middleware/auth.js';

const router = express.Router();

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many submissions from this IP. Please try again in 15 minutes.',
  },
});

function makeRef(prefix) {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

function makeWhatsAppUrl(text) {
  return `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
}

// Validation schemas
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name is required').max(120),
  company: z.string().trim().max(160).optional().default(''),
  email: z.string().trim().email('Valid email is required').max(160),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(32),
  subject: z.string().trim().max(140).optional().default('General Website Enquiry'),
  message: z.string().trim().min(5, 'Please include your requirement details').max(3000),
});

const enquirySchema = z.object({
  productSlug: z.string().trim().max(160).optional().default(''),
  productName: z.string().trim().max(200).optional().default('General Sanitary Piping'),
  name: z.string().trim().min(2, 'Name is required').max(120),
  company: z.string().trim().min(2, 'Company name is required').max(160),
  email: z.string().trim().email('Valid email is required').max(160),
  phone: z.string().trim().min(7, 'Valid phone number is required').max(32),
  location: z.string().trim().min(2, 'Delivery location is required').max(160),
  materialGrade: z.string().trim().max(80).optional().default('SS 316L'),
  finish: z.string().trim().max(120).optional().default(''),
  connection: z.string().trim().max(120).optional().default(''),
  sizes: z.string().trim().max(200).optional().default(''),
  quantity: z.string().trim().min(1, 'Estimated quantity is required').max(120),
  notes: z.string().trim().max(3000).optional().default(''),
});

const qualitySchema = z.object({
  name: z.string().trim().min(2).max(120),
  company: z.string().trim().max(160).optional().default(''),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(7).max(32),
  documentType: z.string().trim().max(120).optional().default('MTC / Technical Datasheet'),
  productReference: z.string().trim().max(200).optional().default(''),
  notes: z.string().trim().max(2000).optional().default(''),
});

const newsCreateSchema = z.object({
  title: z.string().trim().min(4).max(180),
  category: z.string().trim().min(2).max(60),
  author: z.string().trim().max(80).optional().default('Lotus Tubes Editorial'),
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  featured: z.boolean().optional().default(false),
  imageUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default('/assets/v3/1start.jpg')
    .refine(
      (val) => val.startsWith('/') || /^https?:\/\//i.test(val),
      'Image URL must be a relative path or http(s) URL'
    ),
  summary: z.string().trim().min(10).max(500),
  content: z.string().trim().max(8000).optional().default(''),
});

const newsUpdateSchema = newsCreateSchema.partial();

// 1. Health & Meta
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    service: 'lotustubes-api',
    timestamp: new Date().toISOString(),
    ...getStorageStatus(),
    emailConfigured: isEmailConfigured(),
    adminConfigured: Boolean(ENV.adminApiKey),
  });
});

router.get('/site-info', (_req, res) => {
  res.json({
    success: true,
    data: {
      company: COMPANY_INFO,
      departments: DEPARTMENT_DESKS,
      masterCatalogueAvailable: fs.existsSync(getMasterCataloguePath()),
    },
  });
});

// 2. Categories & Industries
router.get('/categories', (_req, res) => {
  const categories = getCategories();
  res.json({
    success: true,
    count: categories.length,
    data: categories,
  });
});

router.get('/industries', (_req, res) => {
  res.json({
    success: true,
    count: INDUSTRIES.length,
    data: INDUSTRIES,
  });
});

router.get('/industries/:slug', (req, res) => {
  const found = INDUSTRIES.find((i) => i.slug === req.params.slug.toLowerCase());
  if (!found) {
    return res.status(404).json({ success: false, message: 'Industry not found' });
  }
  return res.json({ success: true, data: found });
});

// 3. Products Catalogue
router.get('/products', async (req, res, next) => {
  try {
    const { category, industry, search, featured } = req.query;
    const products = await listProducts({
      category: typeof category === 'string' ? category : undefined,
      industry: typeof industry === 'string' ? industry : undefined,
      search: typeof search === 'string' ? search : undefined,
      featured: typeof featured === 'string' ? featured : undefined,
    });
    res.json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await getProductBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    const allInCat = await listProducts({ category: product.primaryCategorySlug });
    const related = allInCat.filter((p) => p.slug !== product.slug).slice(0, 4);
    return res.json({ success: true, data: product, related });
  } catch (err) {
    return next(err);
  }
});

// 4. Catalogues & PDF Downloads (path-traversal safe)
router.get('/catalogues', async (_req, res, next) => {
  try {
    const products = await listProducts();
    const seen = new Set();
    const datasheets = [];
    for (const p of products) {
      for (const pdf of p.pdfs || []) {
        if (seen.has(pdf.filename)) continue;
        seen.add(pdf.filename);
        datasheets.push({
          title: pdf.title,
          filename: pdf.filename,
          productSlug: p.slug,
          productName: p.name,
          category: p.primaryCategoryName,
          url: pdf.url,
          downloadUrl: `/api/catalogues/datasheet?path=${encodeURIComponent(pdf.relativePath)}`,
        });
      }
    }
    datasheets.sort((a, b) => a.title.localeCompare(b.title));

    const masterPath = getMasterCataloguePath();
    const masterAvailable = fs.existsSync(masterPath);
    const masterSizeBytes = masterAvailable ? fs.statSync(masterPath).size : 0;

    res.json({
      success: true,
      master: {
        available: masterAvailable,
        filename: 'Lotus-Tubes-Master-Catalogue.pdf',
        sizeMB: Number((masterSizeBytes / (1024 * 1024)).toFixed(1)),
        downloadUrl: '/api/catalogues/master',
      },
      datasheetCount: datasheets.length,
      datasheets,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/catalogues/master', (_req, res) => {
  const masterPath = getMasterCataloguePath();
  if (!fs.existsSync(masterPath)) {
    return res.status(404).json({ success: false, message: 'Master catalogue PDF not found' });
  }
  return res.download(masterPath, 'Lotus-Tubes-Master-Catalogue.pdf');
});

router.get('/catalogues/datasheet', (req, res) => {
  const rel = typeof req.query.path === 'string' ? req.query.path : '';
  if (!rel || !rel.toLowerCase().endsWith('.pdf')) {
    return res.status(400).json({ success: false, message: 'Invalid PDF path' });
  }
  const baseDir = path.resolve(getProductsPublicDir());
  const resolved = path.resolve(baseDir, rel);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return res.status(403).json({ success: false, message: 'Forbidden path' });
  }
  if (!fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, message: 'Datasheet PDF not found' });
  }
  return res.download(resolved, path.basename(resolved));
});

// 5. Public Forms (Contact, Product RFQ / Enquiry, Quality / MTC Request)
router.post('/contact', formLimiter, async (req, res, next) => {
  try {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const reference = makeRef('LT-MSG');
    const emailResult = await sendNotificationEmail({
      subject: `[${reference}] Contact: ${parsed.data.subject}`,
      replyTo: parsed.data.email,
      text: [
        `Reference: ${reference}`,
        `Name: ${parsed.data.name}`,
        `Company: ${parsed.data.company || 'N/A'}`,
        `Email: ${parsed.data.email}`,
        `Phone: ${parsed.data.phone}`,
        `Subject: ${parsed.data.subject}`,
        '',
        parsed.data.message,
      ].join('\n'),
    });

    const saved = await createContact({
      reference,
      ...parsed.data,
      status: 'New',
      emailStatus: emailResult.status,
    });

    return res.status(201).json({
      success: true,
      message: 'Message received and logged with our Mumbai sourcing desk.',
      data: {
        reference: saved.reference,
        emailStatus: saved.emailStatus,
        whatsappDirectLink: makeWhatsAppUrl(
          `Hello Lotus Tubes, my contact reference is ${reference} regarding "${parsed.data.subject}".`
        ),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/enquiries', formLimiter, async (req, res, next) => {
  try {
    const parsed = enquirySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const reference = makeRef('LT-RFQ');
    const emailResult = await sendNotificationEmail({
      subject: `[${reference}] Product RFQ: ${parsed.data.productName}`,
      replyTo: parsed.data.email,
      text: [
        `Reference: ${reference}`,
        `Product: ${parsed.data.productName}`,
        `Name: ${parsed.data.name}`,
        `Company: ${parsed.data.company}`,
        `Email: ${parsed.data.email}`,
        `Phone: ${parsed.data.phone}`,
        `Location: ${parsed.data.location}`,
        `Grade: ${parsed.data.materialGrade}`,
        `Finish: ${parsed.data.finish || 'Confirm'}`,
        `Connection: ${parsed.data.connection || 'Confirm'}`,
        `Sizes: ${parsed.data.sizes || 'Confirm'}`,
        `Quantity: ${parsed.data.quantity}`,
        '',
        `Notes: ${parsed.data.notes || 'None'}`,
      ].join('\n'),
    });

    const saved = await createEnquiry({
      reference,
      ...parsed.data,
      source: 'Website RFQ',
      status: 'New',
      emailStatus: emailResult.status,
    });

    return res.status(201).json({
      success: true,
      message: 'RFQ enquiry logged with our Mumbai quotation desk.',
      data: {
        reference: saved.reference,
        emailStatus: saved.emailStatus,
        whatsappDirectLink: makeWhatsAppUrl(
          `Hello Lotus Tubes, I submitted RFQ ${reference} for ${parsed.data.productName} (Qty: ${parsed.data.quantity}, Grade: ${parsed.data.materialGrade}).`
        ),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/quality-request', formLimiter, async (req, res, next) => {
  try {
    const parsed = qualitySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const reference = makeRef('LT-DOC');
    const emailResult = await sendNotificationEmail({
      subject: `[${reference}] Documentation Request: ${parsed.data.documentType}`,
      replyTo: parsed.data.email,
      text: [
        `Reference: ${reference}`,
        `Document: ${parsed.data.documentType}`,
        `Product: ${parsed.data.productReference || 'General'}`,
        `Name: ${parsed.data.name}`,
        `Company: ${parsed.data.company || 'N/A'}`,
        `Email: ${parsed.data.email}`,
        `Phone: ${parsed.data.phone}`,
        `Notes: ${parsed.data.notes || 'None'}`,
      ].join('\n'),
    });

    const saved = await createQualityRequest({
      reference,
      ...parsed.data,
      status: 'New',
      emailStatus: emailResult.status,
    });

    return res.status(201).json({
      success: true,
      message: 'Documentation request logged. Availability is confirmed per supply batch.',
      data: {
        reference: saved.reference,
        emailStatus: saved.emailStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// 6. News & Social Activities (Public read, Admin write)
router.get('/news', async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;
    const posts = await listNews({
      category: typeof category === 'string' ? category : undefined,
      search: typeof search === 'string' ? search : undefined,
      sort: sort === 'oldest' ? 'oldest' : 'newest',
    });
    res.json({
      success: true,
      count: posts.length,
      data: posts,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/news/:id', async (req, res, next) => {
  try {
    const post = await getNewsById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    return res.json({ success: true, data: post });
  } catch (err) {
    return next(err);
  }
});

router.post('/news', requireAdminKey, async (req, res, next) => {
  try {
    const parsed = newsCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid news article payload',
        errors: parsed.error.flatten().fieldErrors,
      });
    }
    const id = `news-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const created = await createNews({ id, ...parsed.data });
    return res.status(201).json({ success: true, data: created });
  } catch (err) {
    return next(err);
  }
});

router.patch('/news/:id', requireAdminKey, async (req, res, next) => {
  try {
    const parsed = newsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid update payload',
      });
    }
    const updated = await updateNews(req.params.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    return res.json({ success: true, data: updated });
  } catch (err) {
    return next(err);
  }
});

router.delete('/news/:id', requireAdminKey, async (req, res, next) => {
  try {
    const ok = await deleteNews(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    return res.json({ success: true, message: 'Article deleted' });
  } catch (err) {
    return next(err);
  }
});

// 7. Protected Admin Reads (x-admin-key required)
router.get('/contacts', requireAdminKey, async (_req, res, next) => {
  try {
    const data = await listContacts();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
});

router.get('/enquiries', requireAdminKey, async (_req, res, next) => {
  try {
    const data = await listEnquiries();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
});

router.get('/quality-requests', requireAdminKey, async (_req, res, next) => {
  try {
    const data = await listQualityRequests();
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
});

export default router;
