# Changes Summary: Offer Type 2 & 3 Implementation

## Overview
This update implements **Offer Type 2 (Free Delivery)** and **Offer Type 3 (Product Discounts)** with a centralized calculation service to ensure accurate pricing across the application.

---

## New Files Created

### 1. `apps/api/src/config/offers.ts`
- **Purpose**: Centralized configuration for all offer-related constants.
- **Contents**:
  - `FREE_DELIVERY_THRESHOLD`: Set to ৳3000 (configurable).
  - `GLOBAL_DISCOUNT_PERCENTAGE`: Default 0% (configurable).
- **Benefit**: Allows business rule updates without modifying core logic.

### 2. `apps/api/src/services/offer.service.ts`
- **Purpose**: Centralized service handling all discount and pricing calculations.
- **Key Functions**:
  - `calculateOrderPricing()`: Main calculation engine following strict 6-step order.
  - `isFreeDeliveryEligible()`: Checks if subtotal qualifies for free delivery.
  - `getFreeDeliveryThreshold()`: Returns configured threshold.
  - `getGlobalDiscountPercentage()`: Returns configured global discount.
- **Calculation Flow**:
  1. Base Price → 2. Product Discount → 3. Subtotal → 4. Coupon Discount → 5. Delivery Charge → 6. Final Amount

---

## Modified Files

### 1. `apps/api/prisma/schema.prisma`
- **Change**: Added `discountPercentage` field to `Product` model.
- **Type**: `Int @default(0)`
- **Purpose**: Store product-specific discount percentages (Offer Type 3).

### 2. `apps/api/src/modules/admin/admin-product.validation.ts`
- **Change**: Added `discountPercentage` to validation schemas.
- **Validation**: Integer between 0-100, defaults to 0.
- **Purpose**: Enable admin UI/API to set product-specific discounts.

### 3. `apps/api/src/modules/admin/admin-product.service.ts`
- **Change**: Updated `createProduct` to persist `discountPercentage`.
- **Purpose**: Save product-specific discounts to database.

### 4. `apps/api/src/modules/cart/cart.controller.ts`
- **Change**: Integrated `calculateOrderPricing()` in cart retrieval.
- **Response**: Now includes `priceBreakdown` with itemized discounts, subtotal, coupon discount, delivery charge, and final amount.
- **Purpose**: Real-time pricing preview with all offers applied.

### 5. `apps/api/src/modules/order/order.service.ts`
- **Change**: Integrated `calculateOrderPricing()` in checkout flow.
- **Impact**: Ensures order total matches cart preview with accurate offer application.
- **Fallback**: Legacy calculation retained for backward compatibility.

---

## Business Rules Implemented

### Offer Type 2: Free Delivery
- **Condition**: Order subtotal ≥ ৳3000 (configurable via `FREE_DELIVERY_THRESHOLD`).
- **Effect**: Delivery charge overridden to ৳0 regardless of shipping zone.
- **Configuration**: Update `apps/api/src/config/offers.ts` to change threshold.

### Offer Type 3: Product Discounts
- **Global Discount**: Single percentage applied to all products without specific discounts.
- **Product-Specific Discount**: Individual products can have unique discount percentages.
- **Override Rule**: Product-specific discount **strictly overrides** global discount.
- **Configuration**: 
  - Global: Update `GLOBAL_DISCOUNT_PERCENTAGE` in `apps/api/src/config/offers.ts`.
  - Product-Specific: Set via Admin API/Product model.

---

## Calculation Order (Strict Enforcement)

| Step | Operation | Formula/Logic |
|------|-----------|---------------|
| 1 | **Base Price** | Original product price from database |
| 2 | **Product Discount** | If `product.discountPercentage > 0` → use it; else → use `GLOBAL_DISCOUNT_PERCENTAGE` |
| 3 | **Subtotal** | Σ(discountedPrice × quantity) for all items |
| 4 | **Coupon Discount** | Applied to subtotal (existing coupon service) |
| 5 | **Delivery Charge** | Standard zone fee OR ৳0 if subtotal ≥ `FREE_DELIVERY_THRESHOLD` |
| 6 | **Final Amount** | (Subtotal - Coupon Discount) + Delivery Charge |

---

## Configuration Guide

### Adjust Free Delivery Threshold
Edit `apps/api/src/config/offers.ts`:
```typescript
export const OFFER_CONFIG = {
  FREE_DELIVERY_THRESHOLD: 5000, // Change to ৳5000
  GLOBAL_DISCOUNT_PERCENTAGE: 0,
} as const;
```

### Enable Global Discount
Edit `apps/api/src/config/offers.ts`:
```typescript
export const OFFER_CONFIG = {
  FREE_DELIVERY_THRESHOLD: 3000,
  GLOBAL_DISCOUNT_PERCENTAGE: 10, // 10% off all products
} as const;
```

### Set Product-Specific Discount
Use Admin API to create/update product:
```json
{
  "name": "Premium Product",
  "price": 1500,
  "discountPercentage": 25 // 25% off this product only
}
```

---

## Testing Recommendations

1. **Free Delivery**: Create cart with subtotal ≥ ৳3000 → verify delivery charge = ৳0.
2. **Global Discount**: Set `GLOBAL_DISCOUNT_PERCENTAGE` to 10 → verify all products discounted by 10%.
3. **Product Override**: Set global to 10%, product-specific to 25% → verify product uses 25%.
4. **Coupon + Offers**: Apply coupon on top of discounted subtotal → verify correct final amount.
5. **Edge Cases**: Test subtotal exactly at threshold (৳3000), zero-quantity items, null discounts.

---

## Future Extensibility

To add new offer types:
1. Add constants to `apps/api/src/config/offers.ts`.
2. Extend `calculateOrderPricing()` with new logic following the 6-step flow.
3. Update `PriceBreakdown` type if new fields needed.
4. No changes required to existing controllers/services (centralized design).

---

## Branch Information
- **Branch**: `feat/offers-impl-7f3a9c`
- **Commit**: `485c61c`
- **Remote**: Pushed to `origin/feat/offers-impl-7f3a9c`
