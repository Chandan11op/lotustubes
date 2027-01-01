import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    primaryCategorySlug: { type: String, required: true, index: true },
    primaryCategoryName: { type: String, required: true },
    categorySlugs: { type: [String], default: [] },
    categories: { type: [String], default: [] },
    groups: { type: [String], default: [] },
    industries: { type: [String], default: [] },
    image: { type: String, default: '' },
    images: { type: [String], default: [] },
    sizeChart: { type: String, default: '' },
    pdfs: {
      type: [
        {
          title: String,
          filename: String,
          relativePath: String,
          url: String,
        },
      ],
      default: [],
    },
    material: { type: String, default: '' },
    finish: { type: String, default: '' },
    connection: { type: String, default: '' },
    sizes: { type: String, default: '' },
    availability: { type: String, default: '' },
    documentation: { type: String, default: '' },
    summary: { type: String, default: '' },
    featured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

const contactSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    subject: { type: String, default: 'General Enquiry', trim: true },
    message: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Responded', 'Archived'],
      default: 'New',
    },
    emailStatus: { type: String, default: 'not_configured' },
  },
  { timestamps: true }
);

const enquirySchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    productSlug: { type: String, default: '', trim: true },
    productName: { type: String, default: 'General Sanitary Piping', trim: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    materialGrade: { type: String, default: 'SS 316L', trim: true },
    finish: { type: String, default: '', trim: true },
    connection: { type: String, default: '', trim: true },
    sizes: { type: String, default: '', trim: true },
    quantity: { type: String, required: true, trim: true },
    notes: { type: String, default: '', trim: true },
    source: { type: String, default: 'Website RFQ' },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Quotation Sent', 'Follow-up', 'Closed'],
      default: 'New',
    },
    emailStatus: { type: String, default: 'not_configured' },
  },
  { timestamps: true }
);

const qualityRequestSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    documentType: { type: String, default: 'MTC / Technical Datasheet', trim: true },
    productReference: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    status: { type: String, default: 'New' },
    emailStatus: { type: String, default: 'not_configured' },
  },
  { timestamps: true }
);

const newsPostSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    author: { type: String, default: 'Lotus Tubes Editorial', trim: true },
    date: { type: String, required: true },
    featured: { type: Boolean, default: false },
    imageUrl: { type: String, default: '/assets/v3/1start.jpg' },
    summary: { type: String, required: true, trim: true },
    content: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ProductModel = mongoose.models.Product || mongoose.model('Product', productSchema);
export const ContactModel = mongoose.models.Contact || mongoose.model('Contact', contactSchema);
export const EnquiryModel = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export const QualityRequestModel =
  mongoose.models.QualityRequest || mongoose.model('QualityRequest', qualityRequestSchema);
export const NewsPostModel = mongoose.models.NewsPost || mongoose.model('NewsPost', newsPostSchema);
