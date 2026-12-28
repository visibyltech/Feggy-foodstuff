import { useEffect, useState } from 'react';
import { ArrowLeft, ShoppingCart, Minus, Plus, CheckCircle2 } from 'lucide-react';
import { CATEGORY_LABELS, formatNgn } from '../data/catalog';
import type { Product, ProductVariant, RouteState } from '../types';
import { FoodImage } from './FoodImage';

interface ProductDetailPageProps {
  product: Product | undefined;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  navigate: (route: RouteState) => void;
  goBack: () => void;
}

export function ProductDetailPage({
  product,
  onAddToCart,
  navigate,
  goBack,
}: ProductDetailPageProps) {
  const [variantIdx, setVariantIdx] = useState(0);
  const [buyQuantity, setBuyQuantity] = useState<number>(1);

  useEffect(() => {
    setVariantIdx(0);
  }, [product?.id]);

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Product not found</h1>
        <button
          type="button"
          onClick={() => navigate({ view: 'shop', category: 'all' })}
          className="mt-4 px-5 py-2.5 rounded-xl bg-green-700 text-white text-sm font-semibold"
        >
          Back to Market
        </button>
      </div>
    );
  }

  const activeVariant = product.variants[variantIdx] || product.variants[0];
  const buyNowTotal = activeVariant.priceNgn * buyQuantity;

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-green-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Product Image & Details */}
          <div className="lg:col-span-6 space-y-6 lg:sticky lg:top-24">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white p-4 sm:p-6">
              <FoodImage
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-green-800 uppercase">
                  {CATEGORY_LABELS[product.category]}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeVariant.stock} units available</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2545]">
                {product.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {product.description}
              </p>

              {product.isBundle && product.bundleItems && product.bundleItems.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <h2 className="text-sm font-bold text-slate-900 mb-2">
                    What&apos;s Inside This Ready-Made Bundle:
                  </h2>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {product.bundleItems.map((item) => (
                      <li
                        key={item}
                        className="flex items-center gap-2 text-xs text-slate-700 bg-green-50/70 px-3 py-2 rounded-lg border border-green-100"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-700 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Product detail adds to cart only. Payment is completed from cart after sign-in. */}
          <div className="lg:col-span-6 border border-slate-200 rounded-2xl p-5 sm:p-6 bg-white shadow-sm space-y-5">
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">Select Pack Size</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {product.variants.map((v, idx) => (
                  <button key={v.label} type="button" onClick={() => setVariantIdx(idx)}
                    className={`min-w-0 p-3 rounded-xl border text-center transition-colors ${idx === variantIdx ? 'border-green-700 bg-green-50 text-green-950' : 'border-slate-200 hover:border-slate-300'}`}>
                    <p className="text-xs font-semibold">{v.label}</p>
                    <p className="text-sm font-bold tabular-nums mt-1">{formatNgn(v.priceNgn)}</p>
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700">Quantity</span>
              <div className="inline-flex items-center border border-slate-200 rounded-xl">
                <button type="button" onClick={() => setBuyQuantity(q => Math.max(1, q - 1))} aria-label="Decrease quantity" className="p-2.5 text-slate-600"><Minus className="w-4 h-4" /></button>
                <span className="px-4 text-sm font-bold tabular-nums">{buyQuantity}</span>
                <button type="button" onClick={() => setBuyQuantity(q => Math.min(20, q + 1))} aria-label="Increase quantity" className="p-2.5 text-slate-600"><Plus className="w-4 h-4" /></button>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-sm text-slate-600">Item total</span>
              <span className="text-lg font-bold text-[#0B2545] tabular-nums">{formatNgn(buyNowTotal)}</span>
            </div>
            <button type="button" disabled={activeVariant.stock <= 0}
              onClick={() => onAddToCart(product, activeVariant, buyQuantity)}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-green-700 text-white text-sm font-bold hover:bg-green-800 disabled:opacity-50">
              <ShoppingCart className="w-4 h-4" /> Add to Cart
            </button>
            <p className="text-xs text-slate-500 text-center">Review your cart and sign in or create an account to checkout securely.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
