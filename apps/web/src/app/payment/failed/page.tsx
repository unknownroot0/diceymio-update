import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PaymentFailedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center py-24">
      <div className="w-full max-w-md bg-[#0F1714] p-8 rounded-xl text-white">
        <h2 className="text-lg font-semibold mb-4">Payment Failed</h2>
        <p className="text-sm text-gray-300 mb-6">Your payment was not completed. Please try again.</p>
        <div className="flex gap-4">
          <Link href="/checkout">
            <Button className="flex-1">Back to Checkout</Button>
          </Link>
          <Link href="/products">
            <Button className="flex-1">Continue Shopping</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
