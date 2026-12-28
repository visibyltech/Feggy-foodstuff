import { ArrowRight, ShoppingBag } from 'lucide-react';
import { formatNgn } from '../data/catalog';
import type { Product, ProductVariant } from '../types';
import { FoodImage } from './FoodImage';

interface ProductCardProps {
  product: Product;
  onOpenProduct: (productId: string) => void;
  onQuickAddToCart: (product: Product, variant: ProductVariant) => void;
}

export function ProductCard({ product, onOpenProduct, onQuickAddToCart }: ProductCardProps) {
  const activeVariant = product.variants[0];

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onOpenProduct(product.id)}
        className="relative aspect-[5/3] w-full overflow-hidden bg-white border-b border-slate-100 p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
      >
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-2.5 sm:p-3 flex-1 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => onOpenProduct(product.id)}
          className="text-left font-display text-xs sm:text-sm font-bold text-[#0B2545] leading-snug line-clamp-2 min-h-[2.25rem] hover:text-green-800 transition-colors"
        >
          {product.name}
        </button>

        <div className="grid grid-cols-2 gap-1.5 mt-auto">
          <button
            type="button"
            onClick={() => onOpenProduct(product.id)}
            className="min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-lg bg-green-700 hover:bg-green-800 text-white px-1.5 py-2 text-center transition-colors"
          >
            <span className="text-[10px] sm:text-xs font-semibold leading-tight">Pay Small Small</span>
            <span className="text-[10px] sm:text-xs font-bold leading-tight whitespace-nowrap">From {formatNgn(product.minDailyNgn)}/day</span>
            <ArrowRight className="w-3 h-3 mt-0.5" />
          </button>
          <button
            type="button"
            onClick={() => onQuickAddToCart(product, activeVariant)}
            disabled={activeVariant.stock <= 0}
            className="min-w-0 flex flex-col items-center justify-center gap-0.5 rounded-lg border border-slate-200 hover:border-orange-500 hover:bg-orange-50 text-slate-800 px-1.5 py-2 text-center transition-colors disabled:opacity-40"
          >
            <span className="text-[10px] sm:text-xs font-semibold leading-tight inline-flex items-center gap-1"><ShoppingBag className="w-3 h-3" /> Buy Now</span>
            <span className="text-[10px] sm:text-xs font-bold leading-tight whitespace-nowrap">{formatNgn(activeVariant.priceNgn)}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
