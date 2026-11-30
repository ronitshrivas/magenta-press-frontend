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

export const publicSamples = [
  {
    type: "video" as const,
    title: "Bhakti Yoga — Sri M",
    format: "MP4 video sample",
    url: "https://static01.magentapress.in/CEMedia/Free%20sampleAVC%20-%20DVD%20trailer%20Bhakti%20Yoga%20-%20Sri%20M%20app%202.mp4"
  },
  {
    type: "audio" as const,
    title: "The Guru",
    format: "MP3 audio sample",
    url: "https://static01.magentapress.in/CEMedia/Free%20Sample%20-%20Audio%20CD%20-%20The%20Guru.mp3"
  },
  {
    type: "audio" as const,
    title: "Tales from the Bhagavatam",
    format: "MP3 audio trailer",
    url: "https://static01.magentapress.in/CEMedia/Free%20sample%20-%20audio%20trailer%20-%20Tales%20from%20the%20Bhagavatam.mp3"
  }
];
