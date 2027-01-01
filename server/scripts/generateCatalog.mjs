import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const publicProductsDir = path.join(repoRoot, 'client', 'public', 'products images');
const serverOutFile = path.join(repoRoot, 'server', 'data', 'catalog.generated.json');
const clientOutFile = path.join(repoRoot, 'client', 'src', 'data', 'catalog.generated.json');

const IMAGE_RE = /\.(jpg|jpeg|png|webp|avif)$/i;
const PDF_RE = /\.pdf$/i;

const CATEGORY_META = {
  '1. Sanitary Valves': {
    order: 1,
    slug: 'sanitary-valves',
    name: 'Sanitary Valves',
    shortName: 'Valves',
    headline: 'Control',
    tagline: 'Precision isolation and flow regulation across hygienic process lines.',
    heroImage: '/assets/v3/1start.jpg',
    cutoutImage: '/assets/v3/1end.jpg',
    heroVideo: '/assets/v3/1.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'dairy', 'food-beverage', 'breweries'],
  },
  '2. Sanitary Fittings': {
    order: 2,
    slug: 'sanitary-fittings',
    name: 'Sanitary Fittings',
    shortName: 'Fittings',
    headline: 'Connect',
    tagline: 'Clean, weldable, clamped, and union connections engineered for smooth fluid flow.',
    heroImage: '/assets/v3/2start.jpg',
    cutoutImage: '/assets/v3/2end.jpg',
    heroVideo: '/assets/v3/2.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'dairy', 'food-beverage', 'breweries', 'water-purification'],
  },
  '3. Sanitary Hose Fittings': {
    order: 3,
    slug: 'sanitary-hose-fittings',
    name: 'Sanitary Hose Fittings',
    shortName: 'Hose Fittings',
    headline: 'Flex',
    tagline: 'Hygienic adapters and Tri-Clamp hose nipples where rigid lines meet flexible transfer.',
    heroImage: '/assets/v3/3start.jpg',
    cutoutImage: '/assets/v3/3end.jpg',
    heroVideo: '/assets/v3/3.mp4',
    industries: ['dairy', 'food-beverage', 'breweries', 'pharmaceutical'],
  },
  '4. Sanitary Tank Accessories': {
    order: 4,
    slug: 'sanitary-tank-accessories',
    name: 'Sanitary Tank Accessories',
    shortName: 'Tank Accessories',
    headline: 'Equip',
    tagline: 'CIP spray balls, vessel sight glasses, manholes, and flush bottom valves.',
    heroImage: '/assets/v3/4start.jpg',
    cutoutImage: '/assets/v3/4end.jpg',
    heroVideo: '/assets/v3/4.mp4',
    industries: ['dairy', 'food-beverage', 'breweries', 'pharmaceutical', 'biotechnology'],
  },
  '5. Sanitary Tubes': {
    order: 5,
    slug: 'sanitary-tubes',
    name: 'Sanitary Tubes',
    shortName: 'Tubes',
    headline: 'Flow',
    tagline: 'SS 304 and SS 316L electropolished, mechanically polished, and round polish pipes.',
    heroImage: '/assets/v3/5start.jpg',
    cutoutImage: '/assets/v3/5end.jpg',
    heroVideo: '/assets/v3/5.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'dairy', 'food-beverage', 'breweries', 'water-purification'],
  },
  '6. Sanitary Pumps': {
    order: 6,
    slug: 'sanitary-pumps',
    name: 'Sanitary Pumps',
    shortName: 'Pumps',
    headline: 'Move',
    tagline: 'Hygienic stainless steel centrifugal pumping solutions for process transfer.',
    heroImage: '/assets/v3/6start.jpg',
    cutoutImage: '/assets/v3/6end.jpg',
    heroVideo: '/assets/v3/6.mp4',
    industries: ['dairy', 'food-beverage', 'breweries', 'water-purification'],
  },
  '7. Sanitary Gaskets': {
    order: 7,
    slug: 'sanitary-gaskets',
    name: 'Sanitary Gaskets',
    shortName: 'Gaskets',
    headline: 'Seal',
    tagline: 'Precision sealing components supporting hygienic joints and diaphragm valves.',
    heroImage: '/assets/v3/7start.jpg',
    cutoutImage: '/assets/v3/7end.jpg',
    heroVideo: '/assets/v3/7.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'dairy', 'food-beverage', 'water-purification'],
  },
  '8. Customised Products': {
    order: 8,
    slug: 'customised-products',
    name: 'Customised Products',
    shortName: 'Customised',
    headline: 'Observe',
    tagline: 'Drawing-based sanitary spools, manifolds, sight glasses, and special transitions.',
    heroImage: '/assets/v3/8start.jpg',
    cutoutImage: '/assets/v3/8end.jpg',
    heroVideo: '/assets/v3/8.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'dairy', 'food-beverage', 'breweries', 'water-purification'],
  },
  '9. Data Cooling Centre': {
    order: 9,
    slug: 'data-centre-cooling',
    name: 'Data Centre Cooling',
    shortName: 'Cooling',
    headline: 'Cool',
    tagline: 'Clean-line stainless steel Tri-Clamp valves, tees, elbows, and clamps for cooling loops.',
    heroImage: '/assets/v3/9start.jpg',
    cutoutImage: '/assets/v3/9end.jpg',
    heroVideo: '/assets/v3/9.mp4',
    industries: ['water-purification', 'pharmaceutical'],
  },
  '10. Semiconductor': {
    order: 10,
    slug: 'semiconductor',
    name: 'Semiconductor',
    shortName: 'Semiconductor',
    headline: 'Refine',
    tagline: 'High-purity diaphragm valves, EP tubes, and precision fittings for controlled lines.',
    heroImage: '/assets/v3/10start.jpg',
    cutoutImage: '/assets/v3/10end.jpg',
    heroVideo: '/assets/v3/10.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'water-purification'],
  },
  '11. BA-EP Tubes and Fittings': {
    order: 11,
    slug: 'ba-ep-tubes-fittings',
    name: 'BA / EP Tubes & Fittings',
    shortName: 'BA / EP',
    headline: 'Finish',
    tagline: 'Bright annealed and electropolished stainless steel tubing and precision fittings.',
    heroImage: '/assets/v3/11start.jpg',
    cutoutImage: '/assets/v3/11end.jpg',
    heroVideo: '/assets/v3/11.mp4',
    industries: ['pharmaceutical', 'biotechnology', 'water-purification'],
  },
};

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[()]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function encodePublicPath(...segments) {
  return '/' + segments.map((s) => encodeURIComponent(s)).join('/');
}

function formatPdfTitle(filename) {
  return filename
    .replace(/\.pdf$/i, '')
    .replace(/^\d+-/, '')
    .replace(/-/g, ' ')
    .replace(/\bss\b/gi, 'SS')
    .replace(/\btc\b/gi, 'TC')
    .replace(/\bep\b/gi, 'EP')
    .replace(/\bmp\b/gi, 'MP')
    .replace(/\bsms\b/gi, 'SMS')
    .replace(/\bnrv\b/gi, 'NRV')
    .replace(/\b2pc\b/gi, '2-Piece')
    .replace(/\b3pc\b/gi, '3-Piece')
    .replace(/\b3a\b/gi, '3-A')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function inferMetadata(name, categorySlug, groupName) {
  const lower = `${name} ${groupName} ${categorySlug}`.toLowerCase();
  const isEP = lower.includes('ep ') || lower.includes('electropolish') || categorySlug === 'ba-ep-tubes-fittings' || categorySlug === 'semiconductor';
  const isMP = lower.includes('mp ');
  const isValve = lower.includes('valve');
  const isPneumatic = lower.includes('pneumatic') || lower.includes('actuator');
  const isTC = lower.includes('tc') || lower.includes('tri-clamp') || lower.includes('tri clover') || lower.includes('clamp') || lower.includes('ferrule');
  const isWeld = lower.includes('weld');
  const isSMS = lower.includes('sms');
  const isThreaded = lower.includes('threaded');
  const isGasket = lower.includes('gasket');
  const isPump = lower.includes('pump');
  const isTank = lower.includes('spray') || lower.includes('sight glass') || lower.includes('manhole') || lower.includes('tank');

  let finish = 'Satin / Sanitary Polish (confirm per enquiry)';
  if (isEP) finish = 'Electropolished (EP) / Bright Annealed (confirm Ra per enquiry)';
  else if (isMP) finish = 'Mechanically Polished (MP) (confirm Ra per enquiry)';
  else if (isGasket) finish = 'FDA-grade elastomer options (confirm compound per enquiry)';

  let connection = 'Tri-Clamp / Butt-Weld options (confirm per enquiry)';
  if (isTC && isWeld) connection = 'Tri-Clamp (TC) / Butt-Weld';
  else if (isTC) connection = 'Tri-Clamp (TC End)';
  else if (isWeld) connection = 'Butt-Weld / Socket-Weld';
  else if (isSMS) connection = 'SMS Union';
  else if (isThreaded) connection = 'Threaded (BSP / NPT — confirm per enquiry)';
  else if (isGasket) connection = 'Valve / Flange sealing interface';
  else if (isPump) connection = 'Sanitary Tri-Clamp / SMS inlet & outlet (confirm)';
  else if (isTank) connection = 'Vessel mount / TC End (confirm per drawing)';

  let summary = `${name} supplied in stainless steel (SS 304 / SS 316L options) for hygienic process piping. Size, surface finish, connection style, and Mill Test Certificate (MTC) availability are confirmed per enquiry.`;
  if (isValve && isPneumatic) {
    summary = `${name} supporting automated hygienic flow control and CIP/SIP process isolation. Actuator specs, elastomer options, and documentation are confirmed against enquiry requirements.`;
  } else if (isValve) {
    summary = `${name} for cleanable flow shutoff, regulation, or backflow prevention in hygienic stainless steel piping loops. Exact seat material, dimensions, and pressure rating are confirmed per enquiry.`;
  } else if (isPump) {
    summary = `${name} for hygienic liquid transfer across dairy, food, beverage, and water process systems. Flow rate, head, motor rating, and seal configuration are confirmed per enquiry.`;
  } else if (isGasket) {
    summary = `${name} designed for hygienic sealing stability during process operation and routine cleaning cycles. Elastomer grade, dimensional drawing, and compliance documents are confirmed per enquiry.`;
  }

  return {
    material: isGasket ? 'Elastomer Options (Confirm per enquiry)' : 'SS 304 / SS 316L (Confirm per SKU)',
    finish,
    connection,
    availability: 'Confirm stock & lead time on enquiry',
    documentation: 'MTC availability confirmed per supply',
    summary,
  };
}

function collectLeaf(dirPath, relSegments, categoryFolder, groupName) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const images = [];
  let sizeChart = '';
  const pdfs = [];

  for (const entry of entries) {
    if (entry.isFile()) {
      if (IMAGE_RE.test(entry.name)) {
        if (/^z_indian_size_chart/i.test(entry.name)) {
          sizeChart = encodePublicPath(...relSegments, entry.name);
        } else {
          images.push(encodePublicPath(...relSegments, entry.name));
        }
      } else if (PDF_RE.test(entry.name)) {
        pdfs.push({
          title: formatPdfTitle(entry.name),
          filename: entry.name,
          relativePath: [...relSegments.slice(1), entry.name].join('/'),
          url: encodePublicPath(...relSegments, entry.name),
        });
      }
    }
  }

  // Also scan catalogue subfolder for PDFs
  const catDir = path.join(dirPath, 'catalogue');
  if (fs.existsSync(catDir) && fs.statSync(catDir).isDirectory()) {
    const catFiles = fs.readdirSync(catDir, { withFileTypes: true });
    for (const f of catFiles) {
      if (f.isFile() && PDF_RE.test(f.name)) {
        pdfs.push({
          title: formatPdfTitle(f.name),
          filename: f.name,
          relativePath: [...relSegments.slice(1), 'catalogue', f.name].join('/'),
          url: encodePublicPath(...relSegments, 'catalogue', f.name),
        });
      }
    }
  }

  images.sort((a, b) => a.localeCompare(b));
  pdfs.sort((a, b) => a.filename.localeCompare(b.filename));

  return {
    name: path.basename(dirPath),
    categoryFolder,
    groupName,
    images,
    sizeChart,
    pdfs,
  };
}

function scan() {
  const categories = [];
  const productMap = new Map();

  const sortedCatFolders = Object.keys(CATEGORY_META).sort(
    (a, b) => CATEGORY_META[a].order - CATEGORY_META[b].order
  );

  for (const catFolder of sortedCatFolders) {
    const meta = CATEGORY_META[catFolder];
    const catPath = path.join(publicProductsDir, catFolder);
    const groupNames = [];
    const catProductSlugs = new Set();

    if (fs.existsSync(catPath) && fs.statSync(catPath).isDirectory()) {
      const groupDirs = fs
        .readdirSync(catPath, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .sort((a, b) => a.name.localeCompare(b.name));

      for (const groupDir of groupDirs) {
        groupNames.push(groupDir.name);
        const groupPath = path.join(catPath, groupDir.name);
        const groupChildren = fs.readdirSync(groupPath, { withFileTypes: true });
        const subProductDirs = groupChildren.filter(
          (d) => d.isDirectory() && d.name !== 'catalogue'
        );

        const leaves = [];
        if (subProductDirs.length > 0) {
          for (const sub of subProductDirs.sort((a, b) => a.name.localeCompare(b.name))) {
            const subPath = path.join(groupPath, sub.name);
            leaves.push(
              collectLeaf(
                subPath,
                ['products images', catFolder, groupDir.name, sub.name],
                catFolder,
                groupDir.name
              )
            );
          }
        } else {
          // Product images sit directly inside the group folder (e.g. Sanitary Pumps, Sanitary Gaskets, Data Centre direct items)
          leaves.push(
            collectLeaf(
              groupPath,
              ['products images', catFolder, groupDir.name],
              catFolder,
              groupDir.name
            )
          );
        }

        for (const leaf of leaves) {
          if (leaf.images.length === 0 && leaf.pdfs.length === 0) continue;
          const slug = slugify(leaf.name);
          catProductSlugs.add(slug);

          const existing = productMap.get(slug);
          if (existing) {
            if (!existing.categorySlugs.includes(meta.slug)) {
              existing.categorySlugs.push(meta.slug);
              existing.categories.push(meta.name);
            }
            if (!existing.groups.includes(leaf.groupName)) {
              existing.groups.push(leaf.groupName);
            }
            for (const ind of meta.industries) {
              if (!existing.industries.includes(ind)) existing.industries.push(ind);
            }
            if (!existing.sizeChart && leaf.sizeChart) existing.sizeChart = leaf.sizeChart;
            for (const pdf of leaf.pdfs) {
              if (!existing.pdfs.some((p) => p.filename === pdf.filename)) {
                existing.pdfs.push(pdf);
              }
            }
          } else {
            const inferred = inferMetadata(leaf.name, meta.slug, leaf.groupName);
            productMap.set(slug, {
              id: slug,
              slug,
              name: leaf.name,
              primaryCategorySlug: meta.slug,
              primaryCategoryName: meta.name,
              categorySlugs: [meta.slug],
              categories: [meta.name],
              groups: [leaf.groupName],
              industries: [...meta.industries],
              image: leaf.images[0] || meta.cutoutImage,
              images: leaf.images.length > 0 ? leaf.images : [meta.cutoutImage],
              sizeChart: leaf.sizeChart || '',
              pdfs: leaf.pdfs,
              material: inferred.material,
              finish: inferred.finish,
              connection: inferred.connection,
              sizes: 'Confirm OD / DN & wall thickness on enquiry',
              availability: inferred.availability,
              documentation: inferred.documentation,
              summary: inferred.summary,
              featured: false,
            });
          }
        }
      }
    }

    // Ensure Customised Products category has a truthful drawing-based entry using existing /assets/v3/8* media
    if (catProductSlugs.size === 0 && meta.slug === 'customised-products') {
      const customSlug = 'customised-sanitary-spools-and-sight-glasses';
      catProductSlugs.add(customSlug);
      groupNames.push('Drawing-Based Fabrication');
      productMap.set(customSlug, {
        id: customSlug,
        slug: customSlug,
        name: 'Customised Sanitary Spools, Manifolds & Sight Glasses',
        primaryCategorySlug: meta.slug,
        primaryCategoryName: meta.name,
        categorySlugs: [meta.slug],
        categories: [meta.name],
        groups: ['Drawing-Based Fabrication'],
        industries: [...meta.industries],
        image: '/assets/v3/8end.jpg',
        images: ['/assets/v3/8end.jpg', '/assets/v3/8start.jpg'],
        sizeChart: '',
        pdfs: [],
        material: 'SS 304 / SS 316L (Per customer drawing)',
        finish: 'Specified on technical drawing (EP / MP options)',
        connection: 'Tri-Clamp, Butt-Weld, SMS, or custom adapters',
        sizes: 'Made to drawing dimensions',
        availability: 'Quoted against technical drawing / BOQ',
        documentation: 'MTC & inspection docs confirmed per enquiry',
        summary:
          'Custom hygienic assemblies, sanitary spools, instrument connections, and sized sight glasses sourced and coordinated against verified client drawings and process requirements.',
        featured: true,
      });
    }

    categories.push({
      order: meta.order,
      number: String(meta.order).padStart(2, '0'),
      slug: meta.slug,
      name: meta.name,
      shortName: meta.shortName,
      headline: meta.headline,
      tagline: meta.tagline,
      heroImage: meta.heroImage,
      cutoutImage: meta.cutoutImage,
      heroVideo: meta.heroVideo,
      groups: groupNames,
      industries: meta.industries,
      productCount: catProductSlugs.size,
    });
  }

  // Flag high-priority featured products honestly
  const featuredSlugs = new Set([
    'ss-ep-pipe',
    'ss-mp-pipe',
    'ss-diaphragm-valve-tc-end',
    'ss-butterfly-valve-tc-end',
    'ss-ball-valve-3-piece-tc-end',
    'ss-long-bend',
    'ss-equal-tee',
    'ss-tc-clamp',
    'ss-tc-ferrule',
    'ss-sms-union',
    'ss-rotary-spray-ball',
    'ss-sanitary-centrifugal-pump',
    'ss-diaphragm-valve-gasket',
    'customised-sanitary-spools-and-sight-glasses',
  ]);

  const products = Array.from(productMap.values())
    .map((p) => ({
      ...p,
      featured: featuredSlugs.has(p.slug),
    }))
    .sort((a, b) => {
      const catA = CATEGORY_META[Object.keys(CATEGORY_META).find((k) => CATEGORY_META[k].slug === a.primaryCategorySlug)]?.order ?? 99;
      const catB = CATEGORY_META[Object.keys(CATEGORY_META).find((k) => CATEGORY_META[k].slug === b.primaryCategorySlug)]?.order ?? 99;
      if (catA !== catB) return catA - catB;
      return a.name.localeCompare(b.name);
    });

  const payload = {
    generatedAt: new Date().toISOString(),
    source: 'client/public/products images',
    totalCategories: categories.length,
    totalProducts: products.length,
    categories,
    products,
  };

  fs.mkdirSync(path.dirname(serverOutFile), { recursive: true });
  fs.mkdirSync(path.dirname(clientOutFile), { recursive: true });
  fs.writeFileSync(serverOutFile, JSON.stringify(payload, null, 2), 'utf8');
  fs.writeFileSync(clientOutFile, JSON.stringify(payload, null, 2), 'utf8');

  console.log(
    `Generated catalog: ${categories.length} categories, ${products.length} unique products.`
  );
  for (const c of categories) {
    console.log(`  ${c.number}. ${c.name} (${c.productCount} products)`);
  }
}

scan();
