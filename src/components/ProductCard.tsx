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
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-shadow duration-200 hover:shadow-sm">
      <button
        type="button"
        onClick={() => onOpenProduct(product.id)}
        className="relative aspect-square max-h-36 sm:max-h-44 w-full overflow-hidden bg-white border-b border-slate-100 p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700"
      >
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-contain"
        />
      </button>

      <div className="p-2 sm:p-2.5 flex flex-1 flex-col gap-2">
        <button
          type="button"
          onClick={() => onOpenProduct(product.id)}
          className="text-left font-display text-xs sm:text-sm font-semibold text-[#0B2545] leading-snug line-clamp-2 min-h-[2rem] hover:text-green-800 transition-colors"
        >
          {product.name}
        </button>

        <div className="mt-auto grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => onOpenProduct(product.id)}
            className="min-w-0 h-9 sm:h-10 rounded-lg bg-green-700 hover:bg-green-800 text-white px-1 text-center text-[10px] sm:text-xs font-semibold leading-tight transition-colors"
          >
            Pay Small Small
          </button>
          <button
            type="button"
            onClick={() => onQuickAddToCart(product, activeVariant)}
            disabled={activeVariant.stock <= 0}
            className="min-w-0 h-9 sm:h-10 rounded-lg border border-slate-200 hover:border-orange-500 hover:bg-orange-50 text-slate-800 px-1 text-center text-[10px] sm:text-xs font-semibold leading-tight transition-colors disabled:opacity-40"
          >
            Buy Now
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[10px] sm:text-xs font-medium text-slate-600 text-center">
          <span className="truncate">{formatNgn(product.minDailyNgn)}/day</span>
          <span className="truncate">{formatNgn(activeVariant.priceNgn)}</span>
        </div>
      </div>
    </article>
  );
}
