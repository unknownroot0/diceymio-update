"use client";

import useSWR from "swr";
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { productAPI } from "@/lib/services";
import { Product } from "@/types";
import { getProductImageUrl } from "@/lib/utils";
import { LoadingSpinner } from "@/components/admin/LoadingSpinner";
import Link from "next/link";
import { FaStar, FaUsers } from "react-icons/fa";
import { LuClock4 } from "react-icons/lu";

function toEmbedUrl(url?: string) {
  if (!url) return null;
  try {
    const u = new URL(url);
    // YouTube watch URLs -> embed
    if (u.hostname.includes("youtube.com") || u.hostname.includes("www.youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
      // handle youtu.be in path
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.slice(1);
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    // If already embed or other provider, return as-is for iframe src
    if (url.includes("embed")) return url;
    return url;
  } catch (err) {
    return null;
  }
}

function shortDescription(desc?: string) {
  if (!desc) return "No description available.";
  // remove duplicate repeated phrase
  const cleaned = desc.replace(/(No description available\.|\s)+/g, " ").trim();
  return cleaned || desc;
}

export default function ProductDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const { data: product, error, isLoading } = useSWR<Product>(["product", id], () => productAPI.getOne(id));

  useEffect(() => {
    // noop
  }, [id]);

  if (isLoading) return <LoadingSpinner />;
  if (!product) return <div className="p-8">Product not found.</div>;

  const imageUrl = product.image ? getProductImageUrl(product.image) : "/images/goyendagiri.png";
  const embedUrl = useMemo(() => toEmbedUrl(product?.howToPlayUrl), [product?.howToPlayUrl]);
  const desc = useMemo(() => shortDescription(product?.description), [product?.description]);

  return (
    <div className="relative py-16 px-6">
      <div className="relative mx-auto max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <div>
            <div className="bg-card p-6 rounded-lg shadow-lg">
              <img src={imageUrl} alt={product.name} className="w-full h-120 object-contain rounded" />
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-start justify-between gap-6">
              <div>
                <h1 className="text-3xl font-bold">{product.name}</h1>
                <div className="mt-2 flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 bg-black/20 rounded-full px-3 py-1 text-sm">
                    <FaStar className="text-[#F7D461]" /> 5.0
                  </span>
                  <span className="text-sm text-muted">(120)</span>
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl text-accent font-semibold">TK. {product.price}</div>
                <div className="text-sm text-muted mt-1">{product.stock > 0 ? "Available in stock" : "Out of stock"}</div>
              </div>
            </div>

            <p className="text-sm text-muted">{desc}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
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

                <div className="mt-4">
                  <h3 className="font-semibold">How to Play</h3>
                  <div className="mt-2">
                    {embedUrl ? (
                      <div className="aspect-video">
                        <iframe src={embedUrl} title="How to Play" className="w-full h-full rounded-md" allowFullScreen />
                      </div>
                    ) : (
                      <div className="aspect-video bg-[#e9e9e9] rounded-md flex items-center justify-center text-sm text-muted">No video available</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
