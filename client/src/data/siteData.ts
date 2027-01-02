import generatedCatalog from './catalog.generated.json';

export interface ProductPdf {
  title: string;
  filename: string;
  relativePath: string;
  url: string;
}

export interface ProductItem {
  id: string;
  slug: string;
  name: string;
  primaryCategorySlug: string;
  primaryCategoryName: string;
  categorySlugs: string[];
  categories: string[];
  groups: string[];
  industries: string[];
  image: string;
  images: string[];
  sizeChart: string;
  pdfs: ProductPdf[];
  material: string;
  finish: string;
  connection: string;
  sizes: string;
  availability: string;
  documentation: string;
  summary: string;
  featured: boolean;
}

export interface ProductCategory {
  order: number;
  number: string;
  slug: string;
  name: string;
  shortName: string;
  headline: string;
  tagline: string;
  heroImage: string;
  cutoutImage: string;
  heroVideo: string;
  groups: string[];
  industries: string[];
  productCount: number;
}

export interface IndustryProfile {
  id: string;
  slug: string;
  number: string;
  name: string;
  shortName: string;
  headline: string;
  accentColor: string;
  heroImage: string;
  detailImage: string;
  heroVideo: string;
  summary: string;
  overview: string;
  focusPoints: string[];
  recommendedCategories: string[];
  considerations: string[];
}

export interface NewsPost {
  id: string;
  title: string;
  category: string;
  author: string;
  date: string;
  featured?: boolean;
  imageUrl: string;
  summary: string;
  content: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface DepartmentDesk {
  id: string;
  code: string;
  department: string;
  name: string;
  role: string;
  initials: string;
  email: string;
  phone: string;
  focus: string;
}

export const COMPANY_INFO = {
  brandName: 'Lotus Tubes',
  legalName: 'Lotus Impex',
  leadership: 'Chirag Shah',
  leadershipRole: 'Managing Director',
  heritageYear: '1989',
  gstin: '27AAFHC5384L1ZX',
  iec: '0316902471',
  primaryPhone: '+91 9867304316',
  whatsappNumber: '919867304316',
  primaryEmail: 'sales@lotustubes.com',
  secondaryEmail: 'info@lotustubes.com',
  address:
    'Shop No. 9, Jain Bhavan CHSL, Dr Bhajekar Lane, opp. to 11th Lane, Charni Road East, Khetwadi, Girgaon, Mumbai, Maharashtra 400004, India',
  city: 'Girgaon, Mumbai',
  businessHours: 'Mon – Sat · 9:30 AM – 7:00 PM IST',
  positioning:
    'B2B supplier of stainless steel sanitary tubes, fittings, Tri-Clamp components, valves, pumps, gaskets, and custom hygienic process assemblies.',
  truthNote:
    'Exact material grade, dimensional standards, surface roughness (Ra), Mill Test Certificate (MTC) availability, stock status, pricing, and dispatch timelines are confirmed per enquiry.',
};

export const LOCAL_CATEGORIES = generatedCatalog.categories as ProductCategory[];
export const LOCAL_PRODUCTS = generatedCatalog.products as ProductItem[];

export const LOCAL_INDUSTRIES: IndustryProfile[] = [
  {
    id: 'pharmaceutical',
    slug: 'pharmaceutical',
    number: '01',
    name: 'Pharmaceutical Processing',
    shortName: 'Pharmaceuticals',
    headline: 'Sterile Lines',
    accentColor: '#C5DDF5',
    heroImage: '/industrial videos/industry1/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry1/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry1.mp4',
    summary:
      'Precision stainless steel sanitary tubes, diaphragm valves, and hygienic fittings supporting pharmaceutical formulation, transfer, and clean-utility lines.',
    overview:
      'From formulation to filling, contamination control governs every joint. Lotus Tubes supplies SS 316L and SS 304 sanitary components configured to your enquiry specifications, with documentation and MTC availability confirmed per order.',
    focusPoints: [
      'Electropolished (EP) and mechanically polished (MP) tube configurations',
      'Weir and zero-dead-leg block diaphragm valve options',
      'Tri-Clamp ferrules, reducers, and sampling point components',
      'Heat traceability and MTC confirmed against specific supply batches',
    ],
    recommendedCategories: ['sanitary-tubes', 'sanitary-valves', 'sanitary-fittings', 'ba-ep-tubes-fittings'],
    considerations: ['SS 316L / SS 304', 'EP / MP Finish', 'TC / Weld End'],
  },
  {
    id: 'biotechnology',
    slug: 'biotechnology',
    number: '02',
    name: 'Biotechnology & Sterile Processing',
    shortName: 'Biotechnology',
    headline: 'Controlled Flow',
    accentColor: '#8EDCD6',
    heroImage: '/industrial videos/industry2/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry2/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry2.mp4',
    summary:
      'Hygienic connections, precision tubing, and valve assemblies supporting controlled bioprocessing, buffer prep, and CIP/SIP skid lines.',
    overview:
      'Controlled sterile systems rely on repeatable surface finish and reliable clean-in-place disassembly. We coordinate sanitary tubes, clamped fittings, diaphragm valves, and gaskets matched to your project bill of quantities.',
    focusPoints: [
      'High-purity tubing and precision clamped elbows, tees, and reducers',
      'Pneumatic and manual diaphragm valve options',
      'Sealing gaskets specified to temperature and cleaning compatibility',
      'Custom spools and manifolds quoted from client engineering drawings',
    ],
    recommendedCategories: ['ba-ep-tubes-fittings', 'sanitary-valves', 'sanitary-gaskets', 'semiconductor'],
    considerations: ['Controlled Environments', 'CIP / SIP Lines', 'Drawing-Based Supply'],
  },
  {
    id: 'dairy',
    slug: 'dairy',
    number: '03',
    name: 'Dairy Processing',
    shortName: 'Dairy',
    headline: 'Clean Transfer',
    accentColor: '#D6EAFF',
    heroImage: '/industrial videos/industry3/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry3/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry3.mp4',
    summary:
      'From milk transfer to packaging, sanitary stainless steel pipes, SMS unions, butterfly valves, pumps, and tank accessories support clean dairy lines.',
    overview:
      'Daily washdowns and rapid maintenance make standardized SMS unions, Tri-Clamp joints, and pull-handle butterfly valves essential across pasteurization, storage, and transfer networks.',
    focusPoints: [
      'SS 304 and SS 316L round polish, MP, and EP sanitary tubes',
      'SMS unions, Tri-Clamp fittings, bends, and reducers',
      'Sanitary centrifugal pumps and manual or pneumatic butterfly valves',
      'Tank manholes, spray balls, and flush-bottom valves',
    ],
    recommendedCategories: ['sanitary-tubes', 'sanitary-pumps', 'sanitary-valves', 'sanitary-tank-accessories'],
    considerations: ['SMS & Tri-Clamp', 'Washdown Ready', 'Tank Equipment'],
  },
  {
    id: 'food-beverage',
    slug: 'food-beverage',
    number: '04',
    name: 'Food & Beverage Processing',
    shortName: 'Food & Beverage',
    headline: 'Hygienic Process',
    accentColor: '#FFD29E',
    heroImage: '/industrial videos/industry4/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry4/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry4.mp4',
    summary:
      'Stainless steel bends, tees, butterfly valves, ball valves, hose adapters, and sight glasses connecting modern blending and bottling plants.',
    overview:
      'From syrups and sauces to packaged beverages, hygienic piping keeps changeovers clean and inspection straightforward. Lotus Tubes supports both routine spares and project-scale piping orders.',
    focusPoints: [
      'Weldable and clamped fittings including equal tees and eccentric reducers',
      '2-piece and 3-piece sanitary ball valves with TC ends',
      'Inline sight glasses and flexible hose transition nipples',
      'Pipe holding clamps and heavy-duty Tri-Clover clamps',
    ],
    recommendedCategories: ['sanitary-fittings', 'sanitary-hose-fittings', 'sanitary-valves', 'sanitary-tank-accessories'],
    considerations: ['Blending to Bottling', 'Easy Disassembly', 'Flexible Hose Links'],
  },
  {
    id: 'breweries',
    slug: 'breweries',
    number: '05',
    name: 'Breweries & Distilleries',
    shortName: 'Breweries',
    headline: 'Vessel Systems',
    accentColor: '#E5B582',
    heroImage: '/industrial videos/industry5/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry5/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry5.mp4',
    summary:
      'Connecting brewing, fermentation, CIP washdown, and transfer circuits with sanitary tubes, valves, rotary spray balls, and clamped fittings.',
    overview:
      'Consistent brewing operations depend on reliable tank access, effective CIP spraying, and smooth pipe geometry that minimizes residual buildup between batches.',
    focusPoints: [
      'Rotary spray balls for tank and vessel clean-in-place coverage',
      'Stainless steel manholes, tank bottom valves, and inline sight glasses',
      'Butterfly valves, check valves (NRV), and hose nipple transitions',
      'Sanitary tubes and long/short radius 90° bends',
    ],
    recommendedCategories: ['sanitary-tank-accessories', 'sanitary-valves', 'sanitary-hose-fittings', 'sanitary-fittings'],
    considerations: ['Fermentation Cellars', 'CIP Spray Balls', 'Hygienic Transfer'],
  },
  {
    id: 'water-purification',
    slug: 'water-purification',
    number: '06',
    name: 'Water Purification & Clean Utilities',
    shortName: 'Water Purification',
    headline: 'Pure Loops',
    accentColor: '#8EDDF5',
    heroImage: '/industrial videos/industry6/ezgif-frame-001.jpg',
    detailImage: '/industrial videos/industry6/ezgif-frame-072.jpg',
    heroVideo: '/industrial videos/industry6.mp4',
    summary:
      'Stainless steel tubing, check valves, concentric/eccentric reducers, and pumping components supporting filtration and clean water distribution.',
    overview:
      'Clean-water skids, RO distribution loops, and data-centre cooling circuits demand corrosion-resistant stainless steel hardware with dependable connection tolerances.',
    focusPoints: [
      'SS 316L and SS 304 EP/MP tubes and butt-weld fittings',
      'Non-return check valves (NRV) and isolation valves',
      'Sanitary centrifugal transfer pumps',
      'Tri-Clamp cooling-loop components for data centre piping',
    ],
    recommendedCategories: ['sanitary-tubes', 'data-centre-cooling', 'sanitary-pumps', 'sanitary-fittings'],
    considerations: ['Filtration & Cooling', 'Corrosion Resistance', 'TC & Butt-Weld'],
  },
];

export const DEPARTMENT_DESKS: DepartmentDesk[] = [
  {
    id: 'leadership',
    code: '01',
    department: 'Executive Leadership',
    name: 'Chirag Shah',
    role: 'Managing Director',
    initials: 'CS',
    email: 'sales@lotustubes.com',
    phone: '+91 9867304316',
    focus:
      'Strategic sourcing partnerships, enterprise supply contracts, and continuing the Girgaon, Mumbai family enterprise legacy (Lotus Impex).',
  },
  {
    id: 'sales-rfq',
    code: '02',
    department: 'Sales & Quotations Desk',
    name: 'Anjali Pandey',
    role: 'Sales & RFQ Coordination',
    initials: 'AP',
    email: 'sales@lotustubes.com',
    phone: '+91 9867304316',
    focus:
      'BOQ reviews, SS 304 / SS 316L sanitary product quotations, sizing clarification, and WhatsApp enquiry coordination.',
  },
  {
    id: 'procurement',
    code: '03',
    department: 'Procurement & Sourcing',
    name: 'Riya Shah',
    role: 'Purchase & Vendor Coordination',
    initials: 'RS',
    email: 'sales@lotustubes.com',
    phone: '+91 9867304316',
    focus:
      'Mill and partner coordination, order staging, material availability verification, and replenishment scheduling.',
  },
  {
    id: 'rd-qc',
    code: '04',
    department: 'Technical & Quality Desk',
    name: 'Neha Desai & Arjun Yadav',
    role: 'Engineering & Documentation Support',
    initials: 'QC',
    email: 'sales@lotustubes.com',
    phone: '+91 9867304316',
    focus:
      'Drawing-based custom enquiries, surface finish queries, connection standards, and MTC documentation requests confirmed per supply.',
  },
];

export const LOCAL_NEWS_FALLBACK: NewsPost[] = [
  {
    id: 'lotus-digital-catalogue-launch',
    title: 'Unified Digital Product Catalogue & Technical Datasheet Desk',
    category: 'Product Release',
    author: 'Lotus Tubes Editorial',
    date: '2026-12-20',
    featured: true,
    imageUrl: '/assets/v3/1start.jpg',
    summary:
      'Browse all 11 sanitary stainless steel product categories with verified photography, Indian size charts, and downloadable PDF datasheets directly from our Mumbai sourcing desk.',
    content:
      'Lotus Tubes has consolidated its sanitary piping portfolio into a structured digital catalogue spanning sanitary valves, welded and clamped fittings, hose transitions, tank accessories, tubes, pumps, gaskets, customised spools, data centre cooling components, semiconductor-grade lines, and BA/EP finishes.\n\nBuyers can review genuine product views, inspect available size charts, download individual component PDF datasheets, and send structured quotation enquiries directly to our Girgaon, Mumbai sales desk. Material grades, surface finishes, MTC availability, and dispatch schedules are confirmed against every enquiry.',
  },
  {
    id: 'data-centre-semiconductor-lines',
    title: 'Dedicated Component Lines for Data Centre Cooling & Semiconductor Utilities',
    category: 'Company News',
    author: 'Lotus Tubes Editorial',
    date: '2026-12-10',
    featured: false,
    imageUrl: '/assets/v3/9start.jpg',
    summary:
      'Expanding our catalogue organisation to give EPC and utility engineers direct access to Tri-Clamp valves, reducers, wing clamps, diaphragm valves, and EP tubing.',
    content:
      'To simplify sourcing for modern cooling loops and controlled process installations, Lotus Tubes now groups dedicated Tri-Clamp elbows, equal tees, reducers, wing clamps, ball valves, butterfly valves, check valves, and electropolished tubing under dedicated catalogue sections.\n\nProject engineers can share BOQ line items, OD/DN dimensions, end connections, and destination requirements through our Contact & RFQ page for prompt confirmation.',
  },
  {
    id: 'drawing-based-custom-assemblies',
    title: 'Drawing-Based Custom Sanitary Spools & Multi-Port Assemblies',
    category: 'Engineering Desk',
    author: 'Lotus Tubes Editorial',
    date: '2026-11-28',
    featured: false,
    imageUrl: '/assets/v3/8start.jpg',
    summary:
      'Submit technical drawings or dimensional notes for custom sanitary sight glasses, manifolds, adapters, and transition spools coordinated through Lotus Impex, Mumbai.',
    content:
      'Standard off-the-shelf fittings do not cover every skid layout. Our Customised Products desk coordinates drawing-based sanitary spools, manifolds, sized sight glasses, and transition fittings tailored to your piping specification.\n\nShare your required grade (SS 304 / SS 316L), finish expectation, end connection standard, quantity, and delivery location to begin a technical quotation review.',
  },
];

export const HERITAGE_MILESTONES = [
  {
    num: '01',
    year: '1989',
    tag: 'Family Origins · Girgaon, Mumbai',
    title: 'Foundation of the Family Enterprise',
    description:
      'Started in Girgaon, Mumbai—the historic centre of Indian stainless steel trade—supplying tubes, pipes, and fittings to pharmaceutical, dairy, and industrial process buyers.',
    highlights: ['Girgaon Metal Hub', 'SS 304 / 316L Focus'],
  },
  {
    num: '02',
    year: '2019',
    tag: 'Structured Supply · Lotus Impex',
    title: 'Dedicated Hygienic Piping Focus',
    description:
      'Formalised sourcing workflows under Lotus Impex to serve sanitary piping buyers requiring consistent finishes, Tri-Clamp compatibility, and organised enquiry documentation.',
    highlights: ['Lotus Impex Registration', 'Sanitary Valves & Fittings'],
  },
  {
    num: '03',
    year: 'Present',
    tag: 'Digital Desk · Lotus Tubes',
    title: 'Next-Generation Sourcing & Technical Catalogue',
    description:
      'Led by Chirag Shah, Lotus Tubes pairs multi-generational trade relationships with a structured digital catalogue, downloadable PDF datasheets, and direct RFQ/WhatsApp responsiveness.',
    highlights: ['11 Product Categories', 'Domestic & Export Enquiries'],
  },
];

export const ASSURANCE_PILLARS = [
  {
    num: '01',
    title: 'Material Verification',
    badge: 'SS 304 / SS 316L',
    desc: 'Alloy grade and chemical composition requirements are confirmed against every purchase order prior to dispatch coordination.',
  },
  {
    num: '02',
    title: 'Finish Specification',
    badge: 'EP / MP / BA Options',
    desc: 'Surface finish expectations—mechanically polished, bright annealed, or electropolished—are clarified clearly during technical quotation.',
  },
  {
    num: '03',
    title: 'Documentation Clarity',
    badge: 'MTC Confirmed per Supply',
    desc: 'Mill Test Certificate (MTC) and supporting technical datasheet availability are verified explicitly for each supplied batch rather than assumed.',
  },
  {
    num: '04',
    title: 'Coordinated Dispatch',
    badge: 'Girgaon, Mumbai Desk',
    desc: 'Centralised order staging in South Mumbai supports domestic industrial corridors and export enquiry coordination with transparent timelines.',
  },
];

export function buildWhatsAppLink(text: string): string {
  return `https://wa.me/${COMPANY_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`;
}
