import { addressAPI, orderAPI } from "./services";

export type PlaceOrderParams = {
  fullName: string;
  phone: string;
  fullAddress: string;
  notes?: string;
  paymentMethod: "cod" | "online" | string;
  /** total amount in BDT, numeric */
  amount?: number;
  email?: string;
};

export class CheckoutService {
  /**
   * Create SSLCommerz payment session and return GatewayPageURL.
   * Throws on any error.
   */
  static async createSslcommerzSession(options: {
    tran_id: string;
    total_amount: number;
    cus_name: string;
    cus_email?: string;
    cus_phone?: string;
    cus_add1?: string;
    success_url: string;
    fail_url: string;
    cancel_url: string;
    ipn_url?: string;
    product_name?: string;
  }) {
    const store_id = process.env.NEXT_PUBLIC_SSLCOMMERZ_STORE_ID;
    const store_passwd = process.env.NEXT_PUBLIC_SSLCOMMERZ_STORE_PASSWORD;

    if (!store_id || !store_passwd) {
      throw new Error("SSLCommerz credentials not configured (NEXT_PUBLIC_SSLCOMMERZ_*)");
    }

    const url = "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";
    const form = new URLSearchParams();
    form.append("store_id", store_id);
    form.append("store_passwd", store_passwd);
    form.append("total_amount", String(options.total_amount));
    form.append("currency", "BDT");
    form.append("tran_id", options.tran_id);
    form.append("success_url", options.success_url);
    form.append("fail_url", options.fail_url);
    form.append("cancel_url", options.cancel_url);
    if (options.ipn_url) form.append("ipn_url", options.ipn_url);
    form.append("product_name", options.product_name || "Order");
    form.append("product_category", "General");
    form.append("product_profile", "general");
    form.append("cus_name", options.cus_name || "");
    form.append("cus_email", options.cus_email || "");
    form.append("cus_add1", options.cus_add1 || "");
    form.append("cus_city", "");
    form.append("cus_country", "Bangladesh");
    form.append("cus_phone", options.cus_phone || "");

    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });

    // attempt to parse JSON; SSLCommerz may return JSON
    let data: any;
    try {
      data = await resp.json();
    } catch (err) {
      throw new Error("Invalid response from SSLCommerz payment session API");
    }

    if (!data || data.status !== "SUCCESS" || !data.GatewayPageURL) {
      const message = data?.failedreason || data?.status || "SSLCommerz session creation failed";
      throw new Error(`SSLCommerz error: ${message}`);
    }

    return data.GatewayPageURL as string;
  }

  /**
   * Places an order by creating an address and then creating the order.
   * Validates responses and returns order and redirect URL (gateway or confirmation).
   */
  static async placeOrder(params: PlaceOrderParams) {
    const { fullName, phone, fullAddress, notes, paymentMethod, amount, email } = params;

    // create address (we store full address in `street` field)
    let addr;
    try {
      addr = await addressAPI.create({
        street: `${fullName} | ${fullAddress} | ${phone}`,
        city: "",
        zipCode: "",
      });
    } catch (err: any) {
      throw new Error(`Failed to create address: ${err?.message || String(err)}`);
    }

    if (!addr || !addr.id) {
      throw new Error("Address API returned invalid response");
    }

    // create order with shippingAddressId
    let order;
    try {
      order = await orderAPI.create({ shippingAddressId: addr.id, notes });
    } catch (err: any) {
      throw new Error(`Failed to create order: ${err?.message || String(err)}`);
    }

    if (!order || !order.id) {
      throw new Error("Order API returned invalid response");
    }

    // COD - simple flow
    if (paymentMethod === "cod") {
      return { addr, order, redirectUrl: "/order-confirmation" };
    }

    // Online payment - create SSLCommerz session and return gateway url
    if (typeof amount !== "number" || Number.isNaN(amount) || amount <= 0) {
      throw new Error("Invalid amount for payment session");
    }

    const tran_id = String(order.id);
    // Build URLs - use current origin placeholders; caller should set env or router to real URLs
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const success_url = `${origin}/payment/success?orderId=${order.id}`;
    const fail_url = `${origin}/payment/fail?orderId=${order.id}`;
    const cancel_url = `${origin}/payment/cancel?orderId=${order.id}`;

    const gatewayUrl = await CheckoutService.createSslcommerzSession({
      tran_id,
      total_amount: Math.round(amount),
      cus_name: fullName,
      cus_email: email,
      cus_phone: phone,
      cus_add1: fullAddress,
      success_url,
      fail_url,
      cancel_url,
      product_name: `Order-${order.id}`,
    });

    return { addr, order, redirectUrl: gatewayUrl };
  }

  static shippingCostForZone(zone: string) {
    if (zone === "inside") return 70;
    if (zone === "sub") return 110;
    return 130;
  }
}

export default CheckoutService;
