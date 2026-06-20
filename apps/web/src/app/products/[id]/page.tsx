"use client";

import useSWR from "swr";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { productAPI } from "@/lib/services";
import { Product } from "@/types";
import { getProductImageUrl } from "@/lib/utils";
import { LoadingSpinner } from "@/components/admin/LoadingSpinner";

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: product, error, isLoading } = useSWR<Product>(["product", id], () => productAPI.getOne(id));

  useEffect(() => {
    // noop
  }, [id]);

  if (isLoading) return <LoadingSpinner />;
  if (!product) return <div className="p-8">Product not found.</div>;

  const imageUrl = product.image ? getProductImageUrl(product.image) : "/images/goyendagiri.png";

  return (
    <div className="relative py-16 px-6">
      <div className="relative mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div>
          <div className="bg-card p-6 rounded-lg shadow-lg">
            <img src={imageUrl} alt={product.name} className="w-full h-[480px] object-contain" />
          </div>
        </div>

        <div className="space-y-6">
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <div className="text-2xl text-accent font-semibold">TK. {product.price}</div>
          <p className="text-sm text-muted">{product.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <h3 className="font-semibold">Game Specifications</h3>
              <ul className="mt-2 space-y-2 text-sm">
                <li><strong>Category:</strong> {product.category || "-"}</li>
                <li><strong>Estimated Players:</strong> {product.players || "-"}</li>
                <li><strong>Estimated Playing Time:</strong> {product.playTime || "-"}</li>
                <li><strong>SKU:</strong> {product.sku || "-"}</li>
                <li><strong>Card Material:</strong> {product.cardMaterial || "-"}</li>
                <li><strong>Availability:</strong> {product.stock > 0 ? "In Stock" : "Out of Stock"}</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold">Shipping & Returns</h3>
              <p className="mt-2 text-sm">{product.shippingInfo || "Free shipping on orders over BDT 3,000. Delivery within 3-4 business days."}</p>

              {product.howToPlayUrl && (
                <div className="mt-4">
                  <h3 className="font-semibold">How to Play</h3>
                  <div className="mt-2 aspect-video">
                    <iframe src={product.howToPlayUrl} title="How to Play" className="w-full h-full rounded-md" allowFullScreen />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
