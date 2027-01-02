import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { ENV } from '../config/env.js';
import { INITIAL_NEWS_POSTS } from '../data/siteData.js';
import {
  ContactModel,
  EnquiryModel,
  NewsPostModel,
  ProductModel,
  QualityRequestModel,
} from './models.js';

const catalogPath = path.join(ENV.serverRoot, 'data', 'catalog.generated.json');
const storePath = path.join(ENV.serverRoot, 'data', 'store.json');

let mode = 'file-store';
let dbConnected = false;

function loadGeneratedCatalog() {
  if (!fs.existsSync(catalogPath)) {
    return { categories: [], products: [], totalCategories: 0, totalProducts: 0, generatedAt: null };
  }
  return JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
}

function readJsonStore() {
  if (!fs.existsSync(storePath)) {
    const initial = {
      contacts: [],
      enquiries: [],
      qualityRequests: [],
      newsPosts: INITIAL_NEWS_POSTS,
    };
    fs.mkdirSync(path.dirname(storePath), { recursive: true });
    fs.writeFileSync(storePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
    return {
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      qualityRequests: Array.isArray(parsed.qualityRequests) ? parsed.qualityRequests : [],
      newsPosts: Array.isArray(parsed.newsPosts) ? parsed.newsPosts : INITIAL_NEWS_POSTS,
    };
  } catch {
    return {
      contacts: [],
      enquiries: [],
      qualityRequests: [],
      newsPosts: INITIAL_NEWS_POSTS,
    };
  }
}

function writeJsonStore(data) {
  fs.mkdirSync(path.dirname(storePath), { recursive: true });
  fs.writeFileSync(storePath, JSON.stringify(data, null, 2), 'utf8');
}

export async function initStorage() {
  const catalog = loadGeneratedCatalog();

  if (ENV.mongoUri) {
    try {
      await mongoose.connect(ENV.mongoUri, { serverSelectionTimeoutMS: 6000 });
      mode = 'mongodb';
      dbConnected = true;

      // Seed products and news only if collections are empty
      const productCount = await ProductModel.countDocuments();
      if (productCount === 0 && catalog.products.length > 0) {
        await ProductModel.insertMany(catalog.products, { ordered: false });
      }
      const newsCount = await NewsPostModel.countDocuments();
      if (newsCount === 0 && INITIAL_NEWS_POSTS.length > 0) {
        await NewsPostModel.insertMany(INITIAL_NEWS_POSTS, { ordered: false });
      }
      return getStorageStatus();
    } catch (err) {
      console.error('MongoDB connection failed, falling back to local JSON store:', err.message);
      mode = 'file-store';
      dbConnected = false;
    }
  }

  // Ensure local dev JSON store exists
  readJsonStore();
  return getStorageStatus();
}

export function getStorageStatus() {
  return {
    storage: mode,
    dbConnected,
  };
}

export function getCategories() {
  return loadGeneratedCatalog().categories;
}

export async function listProducts({ category, industry, search, featured } = {}) {
  let items = [];
  if (mode === 'mongodb' && dbConnected) {
    items = await ProductModel.find().lean();
  } else {
    items = loadGeneratedCatalog().products;
  }

  if (category && category !== 'all') {
    const catLower = category.toLowerCase();
    items = items.filter((p) =>
      Array.isArray(p.categorySlugs)
        ? p.categorySlugs.includes(catLower)
        : p.primaryCategorySlug === catLower
    );
  }

  if (industry && industry !== 'all') {
    const indLower = industry.toLowerCase();
    items = items.filter((p) => Array.isArray(p.industries) && p.industries.includes(indLower));
  }

  if (featured === true || featured === 'true') {
    items = items.filter((p) => Boolean(p.featured));
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    items = items.filter((p) => {
      const hay = [
        p.name,
        p.primaryCategoryName,
        ...(p.categories || []),
        ...(p.groups || []),
        p.summary,
        p.connection,
        p.finish,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return items;
}

export async function getProductBySlug(slug) {
  const normalized = slug.toLowerCase();
  if (mode === 'mongodb' && dbConnected) {
    return ProductModel.findOne({ slug: normalized }).lean();
  }
  return loadGeneratedCatalog().products.find((p) => p.slug === normalized) || null;
}

export async function createContact(payload) {
  if (mode === 'mongodb' && dbConnected) {
    const doc = await ContactModel.create(payload);
    return doc.toObject();
  }
  const store = readJsonStore();
  const record = {
    ...payload,
    id: payload.reference,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.contacts.unshift(record);
  writeJsonStore(store);
  return record;
}

export async function listContacts() {
  if (mode === 'mongodb' && dbConnected) {
    return ContactModel.find().sort({ createdAt: -1 }).lean();
  }
  return readJsonStore().contacts;
}

export async function createEnquiry(payload) {
  if (mode === 'mongodb' && dbConnected) {
    const doc = await EnquiryModel.create(payload);
    return doc.toObject();
  }
  const store = readJsonStore();
  const record = {
    ...payload,
    id: payload.reference,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.enquiries.unshift(record);
  writeJsonStore(store);
  return record;
}

export async function listEnquiries() {
  if (mode === 'mongodb' && dbConnected) {
    return EnquiryModel.find().sort({ createdAt: -1 }).lean();
  }
  return readJsonStore().enquiries;
}

export async function createQualityRequest(payload) {
  if (mode === 'mongodb' && dbConnected) {
    const doc = await QualityRequestModel.create(payload);
    return doc.toObject();
  }
  const store = readJsonStore();
  const record = {
    ...payload,
    id: payload.reference,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.qualityRequests.unshift(record);
  writeJsonStore(store);
  return record;
}

export async function listQualityRequests() {
  if (mode === 'mongodb' && dbConnected) {
    return QualityRequestModel.find().sort({ createdAt: -1 }).lean();
  }
  return readJsonStore().qualityRequests;
}

export async function listNews({ category, search, sort = 'newest' } = {}) {
  let posts = [];
  if (mode === 'mongodb' && dbConnected) {
    posts = await NewsPostModel.find().lean();
  } else {
    posts = [...readJsonStore().newsPosts];
  }

  if (category && category !== 'All') {
    posts = posts.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }

  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    posts = posts.filter((p) =>
      `${p.title} ${p.summary} ${p.content} ${p.category} ${p.author}`.toLowerCase().includes(q)
    );
  }

  posts.sort((a, b) => {
    const ta = new Date(a.date || a.updatedAt || a.createdAt || 0).getTime();
    const tb = new Date(b.date || b.updatedAt || b.createdAt || 0).getTime();
    return sort === 'oldest' ? ta - tb : tb - ta;
  });

  return posts;
}

export async function getNewsById(id) {
  if (mode === 'mongodb' && dbConnected) {
    return NewsPostModel.findOne({ id }).lean();
  }
  return readJsonStore().newsPosts.find((p) => p.id === id) || null;
}

export async function createNews(payload) {
  if (mode === 'mongodb' && dbConnected) {
    const doc = await NewsPostModel.create(payload);
    return doc.toObject();
  }
  const store = readJsonStore();
  const record = {
    ...payload,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  store.newsPosts.unshift(record);
  writeJsonStore(store);
  return record;
}

export async function updateNews(id, patch) {
  if (mode === 'mongodb' && dbConnected) {
    return NewsPostModel.findOneAndUpdate(
      { id },
      { $set: patch },
      { new: true }
    ).lean();
  }
  const store = readJsonStore();
  const idx = store.newsPosts.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  store.newsPosts[idx] = {
    ...store.newsPosts[idx],
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  writeJsonStore(store);
  return store.newsPosts[idx];
}

export async function deleteNews(id) {
  if (mode === 'mongodb' && dbConnected) {
    const deleted = await NewsPostModel.findOneAndDelete({ id }).lean();
    return Boolean(deleted);
  }
  const store = readJsonStore();
  const before = store.newsPosts.length;
  store.newsPosts = store.newsPosts.filter((p) => p.id !== id);
  if (store.newsPosts.length === before) return false;
  writeJsonStore(store);
  return true;
}

export function getMasterCataloguePath() {
  return path.join(ENV.repoRoot, 'Lotus-Tubes-Master-Catalogue.pdf');
}

export function getProductsPublicDir() {
  return path.join(ENV.repoRoot, 'client', 'public', 'products images');
}
