import type { CmsSettings, ShippingSettings } from "@/types";

export const defaultCms: CmsSettings = {
  announcement: "Thoughtfully published. Carefully produced.",
  heroEyebrow: "The MagentaPress collection",
  heroTitle: "Wisdom, in every language.",
  heroBody: "Books and living wisdom from Sri M and selected authors — carefully edited, beautifully produced, and available across fifteen languages.",
  featuredProductIds: ["8301", "8300", "8302", "8299", "8298", "8297", "8296", "8295"]
};

export const defaultShipping: ShippingSettings = {
  baseRateMinor: 9000,
  freeShippingThresholdMinor: null,
  serviceablePincodes: [],
  deliveryEstimate: "Estimated dispatch and delivery are confirmed at checkout.",
  previewAcceptAnySixDigitPin: true
};
