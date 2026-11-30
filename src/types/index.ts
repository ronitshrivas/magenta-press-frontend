export type ProductType = "physical_book" | "ebook" | "audiobook" | "dvd" | "cd" | "usb" | "digital";
export type Availability = "available" | "unavailable" | "preorder";

export interface Edition {
  id: string;
  slug: string;
  title: string;
  language: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  author: string;
  publisher: string;
  isbn10: string | null;
  isbn13: string | null;
  edition: string | null;
  pages: number | null;
  binding: string | null;
  type: ProductType;
  category: string;
  categoryPath: string[];
  collection: string;
  series: string;
  seriesCode: string;
  language: string;
  currency: "INR";
  price: number;
  priceMinor: number;
  mrp: number | null;
  sku: string;
  productCode: string;
  availability: Availability;
  stock: number | null;
  trackInventory: boolean;
  shippingNote: string;
  sourceImages: string[];
  image: string;
  images: string[];
  editions: Edition[];
  status: "published" | "draft" | "deleted";
  featured: boolean;
  searchText: string;
  sourceUrl: string;
}

export interface ProductSummary extends Pick<Product,
  "id" | "slug" | "title" | "author" | "shortDescription" | "language" | "image" | "price" | "priceMinor" |
  "currency" | "availability" | "stock" | "trackInventory" | "category" | "series" | "featured" | "type"> {}

export interface CartLine {
  productId: string;
  quantity: number;
  title: string;
  author: string;
  type: ProductType;
  slug: string;
  image: string;
  priceMinor: number;
  currency: "INR";
  language: string;
  availability: Availability;
}

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  country: "India";
  isDefault?: boolean;
}

export type OrderStatus = "payment_pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";

export interface Order {
  id: string;
  uid: string;
  email: string;
  items: CartLine[];
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  currency: "INR";
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider: "emulator" | "razorpay" | "disabled";
  address: Address;
  trackingCode?: string;
  createdAt: string;
  cancellationStatus?: "requested" | "approved" | "rejected";
  returnStatus?: "requested" | "approved" | "rejected";
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role?: AdminRole;
}

export type AdminRole = "super_admin" | "admin" | "product_manager" | "order_manager" | "content_manager";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
  status?: "published" | "deleted";
  order?: number;
  sourceStatus?: string;
  sourceUrl?: string;
}

export interface ContentPage {
  slug: string;
  title: string;
  content: string;
  shortDescription: string;
  sourceUrl: string;
}

export interface CmsSettings {
  announcement: string;
  heroEyebrow: string;
  heroTitle: string;
  heroBody: string;
  featuredProductIds: string[];
}

export interface ShippingSettings {
  baseRateMinor: number;
  freeShippingThresholdMinor: number | null;
  serviceablePincodes: string[];
  deliveryEstimate: string;
  previewAcceptAnySixDigitPin: boolean;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  createdAt: string;
  status: "new" | "resolved";
}
