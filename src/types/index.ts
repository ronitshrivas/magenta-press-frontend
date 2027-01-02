// Wire types mirroring the MagentaPress .NET API (camelCase, null fields omitted in JSON).

export type ProductType = "physical_book" | "ebook" | "audiobook" | "dvd" | "cd" | "usb" | "digital";
export type Availability = "available" | "unavailable" | "preorder";
export type ProductStatus = "published" | "draft" | "deleted";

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
  isbn10?: string | null;
  isbn13?: string | null;
  edition?: string | null;
  pages?: number | null;
  binding?: string | null;
  type: ProductType;
  category: string;
  categoryPath: string[];
  collection: string;
  series: string;
  seriesCode: string;
  language: string;
  currency: string;
  currencySymbol?: string;
  price: number;
  priceMinor: number;
  priceUsd?: number | null;
  priceMinorUsd?: number | null;
  mrp?: number | null;
  sku: string;
  productCode: string;
  availability: Availability;
  stock?: number | null;
  trackInventory: boolean;
  shippingNote: string;
  image: string;
  backImage?: string;
  spineImage?: string | null;
  images: string[];
  editions: Edition[];
  featured: boolean;
  // Admin-only fields: accepted by the upsert endpoint but not returned by public/admin reads.
  status?: ProductStatus;
  sourceImages?: string[];
  searchText?: string;
  sourceUrl?: string;
  digitalStoragePath?: string | null;
}

export interface ProductSummary extends Pick<Product,
  "id" | "slug" | "title" | "author" | "shortDescription" | "edition" | "language" | "image" | "backImage" | "spineImage" | "price" | "priceMinor" | "priceUsd" | "priceMinorUsd" |
  "currency" | "currencySymbol" | "mrp" | "availability" | "stock" | "trackInventory" | "category" | "series" | "featured" | "type" | "status"> {}

export interface NewsPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  author: string;
  tags: string[];
  status: ProductStatus;
  publishedAt: string | null;
  likeCount?: number;
  commentCount?: number;
}

export interface NewsPost extends NewsPostSummary {
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartLine {
  bookId: string;
  quantity: number;
  title: string;
  author: string;
  type: ProductType;
  slug: string;
  image: string;
  priceMinor: number;
  currency: string;
  language: string;
  availability: Availability;
  lineTotalMinor: number;
}

export interface Cart {
  lines: CartLine[];
  subtotalMinor: number;
  itemCount: number;
  currency: string;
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
  country: string;
  isDefault?: boolean;
}

export type AddressInput = Omit<Address, "id"> & { id?: string };

export type OrderStatus =
  | "payment_pending"
  | "confirmed"
  | "processing"
  | "awaiting_adjustment_payment"
  | "ready_for_dispatch"
  | "shipped"
  | "delivered"
  | "cancelled";
export type PaymentStatus = "pending" | "succeeded" | "failed" | "refunded";
export type PaymentKind = "initial" | "adjustment";
export type PaymentRecordStatus = "pending" | "succeeded" | "failed";
export type AdjustmentStatus = "pending" | "paid" | "cancelled" | "refunded";
export type RequestStatus = "requested" | "approved" | "rejected";

export interface OrderItem {
  bookId: string;
  title: string;
  author: string;
  type: ProductType;
  slug: string;
  image: string;
  language: string;
  quantity: number;
  priceMinor: number;
}

export interface Order {
  id: string;
  email: string;
  items: OrderItem[];
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  originalTotalMinor?: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentProvider: string;
  paymentReference?: string;
  address: Address;
  trackingCode?: string;
  createdAt: string;
  cancellationStatus?: RequestStatus;
  returnStatus?: RequestStatus;
}

export interface AdjustmentDto {
  id: string;
  orderId: string;
  currency: string;
  originalShippingMinor: number;
  actualShippingMinor: number;
  amountMinor: number;
  reason: string;
  adminRemarks?: string | null;
  status: AdjustmentStatus;
  createdAt: string;
  settledAt?: string | null;
}

export interface CreateAdjustmentRequest {
  originalShippingMinor: number;
  actualShippingMinor: number;
  reason: string;
  adminRemarks?: string | null;
  sendPaymentRequest: boolean;
}

export interface PaymentRecordDto {
  id: string;
  adjustmentId?: string | null;
  kind: PaymentKind;
  amountMinor: number;
  currency: string;
  status: PaymentRecordStatus;
  provider: string;
  createdAt: string;
  capturedAt?: string | null;
}

export interface RefundDto {
  id: string;
  adjustmentId?: string | null;
  amountMinor: number;
  currency: string;
  reason?: string | null;
  createdAt: string;
}

export interface OrderSummaryDto {
  orderId: string;
  currency: string;
  originalTotalMinor: number;
  totalAdjustmentsMinor: number;
  revisedTotalMinor: number;
  totalPaymentsReceivedMinor: number;
  totalRefundsMinor: number;
  outstandingMinor: number;
  fulfilmentStatus: OrderStatus;
  canDispatch: boolean;
  adjustments: AdjustmentDto[];
  payments: PaymentRecordDto[];
  refunds: RefundDto[];
}

export interface OutstandingPaymentDto {
  orderId: string;
  paymentId: string;
  amountMinor: number;
  currency: string;
  provider: string;
  providerRef?: string | null;
  settled: boolean;
}

export interface ShippingZone {
  id: number;
  name: string;
  countryCodes: string[];
  rateMinor: number;
  rateMinorUsd?: number | null;
  freeShippingThresholdMinor?: number | null;
  deliveryEstimate?: string | null;
  isServiceable: boolean;
  isDefault: boolean;
  updatedAt: string;
}

export interface ShippingZoneRequest {
  id?: number;
  name: string;
  countryCodes: string[];
  rateMinor: number;
  rateMinorUsd?: number | null;
  freeShippingThresholdMinor?: number | null;
  deliveryEstimate?: string | null;
  isServiceable: boolean;
  isDefault: boolean;
}

export interface LikeStatusDto {
  bookId: string;
  likeCount: number;
  likedByMe: boolean;
}

export interface CommentDto {
  id: number;
  bookId: string;
  authorName: string;
  body: string;
  mine: boolean;
  createdAt: string;
}

export interface OtpVerifiedResponse {
  verified: boolean;
  purpose: string;
}

export interface PaymentConfig {
  provider?: string;
  enabled?: boolean;
  currency?: string;
  ccavenue?: {
    initiatePath?: string;
  };
  [key: string]: unknown;
}

export interface CcAvenueInitiateResponse {
  actionUrl?: string;
  url?: string;
  endpoint?: string;
  paymentUrl?: string;
  formAction?: string;
  encRequest?: string;
  enc_request?: string;
  accessCode?: string;
  access_code?: string;
  fields?: Record<string, string>;
  method?: string;
  orderId?: string;
  amount?: string | number;
  currency?: string;
  [key: string]: unknown;
}

export type AdminRole = "super_admin" | "admin" | "product_manager" | "order_manager" | "content_manager";
export type AdminCapability = "products" | "orders" | "content" | "customers" | "settings" | "roles";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  role?: AdminRole;
  capabilities: AdminCapability[];
}

export interface AuthResponse {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: UserProfile;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  productCount: number;
  status?: ProductStatus;
  order?: number;
  sourceStatus?: string;
  sourceUrl?: string;
}

export interface Language {
  name: string;
  productCount: number;
}

export interface SeriesDto {
  id: number;
  name: string;
  code?: string | null;
  productCount: number;
}

export interface NewsLikeStatusDto {
  newsId: string;
  likeCount: number;
  likedByMe: boolean;
}

export interface NewsCommentDto {
  id: number;
  newsId: string;
  authorName: string;
  body: string;
  mine: boolean;
  createdAt: string;
}

export interface ContentPage {
  slug: string;
  title: string;
  content: string;
  shortDescription: string;
  sourceUrl: string;
  status?: ProductStatus;
  updatedAt?: string;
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

export interface Quote {
  subtotalMinor: number;
  shippingMinor: number;
  totalMinor: number;
  currency: string;
  pincodeServiceable: boolean;
  deliveryEstimate: string;
}

export interface LibraryEntry {
  orderId: string;
  bookId: string;
  title: string;
  slug: string;
  image: string;
  type: ProductType;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasPrevious: boolean;
  hasNext: boolean;
}

export interface AdminDashboardStats {
  totalProducts: number;
  publishedProducts: number;
  totalOrders: number;
  pendingOrders: number;
  totalCustomers: number;
  revenueMinor: number;
  openEnquiries: number;
}

export interface Customer {
  id: string;
  email: string;
  displayName: string;
  phone?: string;
  role?: AdminRole;
  orderCount: number;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actor: string;
  action: string;
  entity: string;
  metadataJson: string;
  createdAt: string;
}
