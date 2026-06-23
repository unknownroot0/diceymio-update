// Offer configuration constants
// These values can be easily updated for business rule changes

export const OFFER_CONFIG = {
  // Offer Type 2: Free Delivery Threshold (৳)
  FREE_DELIVERY_THRESHOLD: 3000,
  
  // Offer Type 3: Global Discount (percentage)
  // Set to 0 to disable global discount
  GLOBAL_DISCOUNT_PERCENTAGE: 0,
} as const;

export type OfferConfig = typeof OFFER_CONFIG;
