import { OFFER_CONFIG } from "../config/offers";

type CartItemWithProduct = {
  productId: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    price: any;
    discountPercentage?: number | null;
  };
};

type CouponDiscountResult = {
  couponId: string;
  code: string;
  discountAmount: number;
  discountType: string;
  discountValue: any;
  isGlobal: boolean;
  productId?: string | null;
};

export type PriceBreakdown = {
  items: {
    productId: string;
    productName: string;
    basePrice: number;
    discountPercentage: number;
    discountedPrice: number;
    quantity: number;
    lineTotal: number;
  }[];
  subtotal: number;
  couponDiscount: number;
  deliveryCharge: number;
  finalAmount: number;
  appliedOffers: {
    freeDeliveryApplied: boolean;
    globalDiscountApplied: boolean;
    productSpecificDiscountsApplied: number;
  };
};

/**
 * Centralized service for calculating all offers, discounts, and final pricing.
 * 
 * Calculation Order (MUST be followed strictly):
 * 1. Base Price: Original price of the product
 * 2. Product Discount: Apply product-specific discount if exists; otherwise apply global discount
 * 3. Subtotal: Sum of all discounted product prices
 * 4. Coupon Discount: Apply coupon discount to subtotal (if applicable)
 * 5. Delivery Charge: Calculate standard delivery fee. Override to ৳0 if subtotal >= FREE_DELIVERY_THRESHOLD
 * 6. Final Payable Amount: (Subtotal - Coupon Discount) + Delivery Charge
 */

/**
 * Calculates the discount percentage for a single product.
 * Product-specific discount overrides global discount.
 */
const calculateProductDiscount = (productDiscount: number | null | undefined): number => {
  // If product has a specific discount, use it (overrides global)
  if (productDiscount !== null && productDiscount !== undefined && productDiscount > 0) {
    return productDiscount;
  }
  
  // Otherwise, use global discount
  return OFFER_CONFIG.GLOBAL_DISCOUNT_PERCENTAGE;
};

/**
 * Applies discount to a product price.
 */
const applyProductDiscount = (basePrice: number, discountPercentage: number): number => {
  if (discountPercentage <= 0) {
    return basePrice;
  }
  return basePrice - (basePrice * discountPercentage) / 100;
};

/**
 * Main calculation service for cart/order pricing with all offers applied.
 */
export const calculateOrderPricing = async (
  items: CartItemWithProduct[],
  shippingZone: "inside" | "sub" | "outside",
  couponDiscount?: CouponDiscountResult | null
): Promise<PriceBreakdown> => {
  // Standard shipping costs by zone
  const SHIPPING_COST_BY_ZONE: Record<string, number> = {
    inside: 70,
    sub: 110,
    outside: 130,
  };

  // Step 1 & 2: Calculate discounted price for each product
  const processedItems = items.map((item) => {
    const basePrice = Number(item.product.price);
    
    // Step 2: Apply product discount (product-specific overrides global)
    const discountPercentage = calculateProductDiscount(item.product.discountPercentage);
    const discountedPrice = applyProductDiscount(basePrice, discountPercentage);
    const lineTotal = discountedPrice * item.quantity;

    return {
      productId: item.productId,
      productName: item.product.name,
      basePrice,
      discountPercentage,
      discountedPrice,
      quantity: item.quantity,
      lineTotal,
    };
  });

  // Step 3: Calculate subtotal (sum of all discounted line totals)
  const subtotal = processedItems.reduce((sum, item) => sum + item.lineTotal, 0);

  // Step 4: Apply coupon discount to subtotal
  const couponDiscountAmount = couponDiscount?.discountAmount ?? 0;

  // Step 5: Calculate delivery charge
  // Free delivery if subtotal >= configured threshold
  const standardDeliveryCharge = SHIPPING_COST_BY_ZONE[shippingZone] || 0;
  const freeDeliveryApplied = subtotal >= OFFER_CONFIG.FREE_DELIVERY_THRESHOLD;
  const deliveryCharge = freeDeliveryApplied ? 0 : standardDeliveryCharge;

  // Step 6: Calculate final payable amount
  // Formula: (Subtotal - Coupon Discount) + Delivery Charge
  const finalAmount = Math.max(0, subtotal - couponDiscountAmount) + deliveryCharge;

  // Count product-specific discounts applied
  const productSpecificDiscountsApplied = processedItems.filter(
    (item) => item.discountPercentage > 0 && item.discountPercentage !== OFFER_CONFIG.GLOBAL_DISCOUNT_PERCENTAGE
  ).length;

  return {
    items: processedItems,
    subtotal,
    couponDiscount: couponDiscountAmount,
    deliveryCharge,
    finalAmount,
    appliedOffers: {
      freeDeliveryApplied,
      globalDiscountApplied: OFFER_CONFIG.GLOBAL_DISCOUNT_PERCENTAGE > 0 && productSpecificDiscountsApplied === 0,
      productSpecificDiscountsApplied,
    },
  };
};

/**
 * Validates if an order qualifies for free delivery.
 */
export const isFreeDeliveryEligible = (subtotal: number): boolean => {
  return subtotal >= OFFER_CONFIG.FREE_DELIVERY_THRESHOLD;
};

/**
 * Gets the current free delivery threshold.
 */
export const getFreeDeliveryThreshold = (): number => {
  return OFFER_CONFIG.FREE_DELIVERY_THRESHOLD;
};

/**
 * Gets the current global discount percentage.
 */
export const getGlobalDiscountPercentage = (): number => {
  return OFFER_CONFIG.GLOBAL_DISCOUNT_PERCENTAGE;
};
