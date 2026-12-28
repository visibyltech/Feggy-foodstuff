import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/catalog';
import type {
  Product,
  ProductCategory,
  ProductVariant,
  RouteState,
} from '../types';
import { FoodImage } from './FoodImage';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  products: Product[];
  navigate: (route: RouteState) => void;
  onQuickAddToCart: (product: Product, variant: ProductVariant) => void;
}

const ORDERED_CATEGORIES: ProductCategory[] = [
  'bundles',
  'rice',
  'beans',
  'garri',
  'palm_oil',
  'groundnut_oil',
  'vegetable_oil',
  'yam',
  'onions',
  'tomatoes',
  'pasta_noodles',
  'swallow_flour',
  'meat_fish',
  'spices_seasoning',
];

export function HomePage({ products, navigate, onQuickAddToCart }: HomePageProps) {
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const featuredProducts = useMemo(() => {
    const featured = activeProducts.filter((p) => p.featured);
    return (featured.length >= 8 ? featured : activeProducts).slice(0, 8);
  }, [activeProducts]);

  const [heroIndex, setHeroIndex] = useState(0);
  const heroSlides = useMemo(() => {
    const photoProducts = activeProducts.filter((p) => p.imageUrl).slice(0, 5);
    const copy = [
      { eyebrow: 'FEGGY FOODSTUFF · EASY BUY FOODSTUFF', title: 'Everything your kitchen needs, all in one place', subtitle: 'Shop everyday food essentials and selected family bundles.' },
      { eyebrow: 'FOOD BUNDLES FOR EVERY HOME', title: 'Choose a bundle that works for your family', subtitle: 'Explore carefully selected foodstuff combinations for your home.' },
      { eyebrow: 'BUY NOW OR PAY SMALL SMALL', title: 'Stock your kitchen at your own pace', subtitle: 'Shop foodstuffs and choose the payment option that suits you.' },
      { eyebrow: 'QUALITY FOODSTUFFS FOR YOUR HOME', title: 'Your everyday essentials, delivered with care', subtitle: 'Browse our market and find what your family needs.' },
      { eyebrow: 'SHOP FEGGY FOODSTUFF', title: 'Make shopping simple for your household', subtitle: 'Choose your foodstuffs and pay the way that works for you.' },
    ];
    return photoProducts.map((product, i) => ({ image: product.imageUrl, alt: product.name, ...copy[i % copy.length] }));
  }, [activeProducts]);

  useEffect(() => {
    if (heroSlides.length < 2) return;
    const timer = window.setInterval(() => setHeroIndex((i) => (i + 1) % heroSlides.length), 5000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  useEffect(() => {
    if (heroIndex >= heroSlides.length) setHeroIndex(0);
  }, [heroIndex, heroSlides.length]);

  const currentHeroSlide = heroSlides[heroIndex] ?? {
    image: activeProducts[0]?.imageUrl || '',
    alt: 'Fresh foodstuffs from Feggy Foodstuff',
    eyebrow: 'FEGGY FOODSTUFF · EASYBUY',
    title: 'Your family’s everyday food essentials',
    subtitle: 'Shop quality foodstuffs, choose your payment plan, and get your order delivered.',
  };

  const alignedCategories = useMemo(() => {
    return ORDERED_CATEGORIES.map((cat) => {
      const items = activeProducts.filter((p) => p.category === cat);
      return {
        category: cat,
        label: CATEGORY_LABELS[cat],
        count: items.length,
        previewImage: cat === 'bundles' ? 'https://www.supermart.ng/cdn/shop/files/whrt110.jpg?v=1689102232' : items[0]?.imageUrl || '',
      };
    }).filter((entry) => entry.count > 0);
  }, [activeProducts]);

  return (
    <div className="bg-white">
      {/* Supermarket-style hero: assurance strip + photographic campaign slider */}
      <section className="bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-0 sm:px-6">
          <div className="relative mt-0 w-full overflow-hidden bg-green-950 sm:rounded-2xl">
            <div className="relative aspect-[5/4] sm:aspect-[16/7] lg:aspect-[16/6] w-full">
              <img
                src={currentHeroSlide.image}
                alt={currentHeroSlide.alt}
                className="absolute inset-0 w-full h-full object-cover"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#062c1b]/90 via-[#062c1b]/55 to-black/10" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-12 text-white max-w-4xl">
                <p className="text-xs sm:text-sm font-bold tracking-[0.16em] uppercase text-orange-200 mb-2">
                  {currentHeroSlide.eyebrow}
                </p>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight max-w-2xl">
                  {currentHeroSlide.title}
                </h1>
                <p className="text-sm sm:text-base text-white/90 mt-2 max-w-xl">
                  {currentHeroSlide.subtitle}
                </p>
                <button
                  type="button"
                  onClick={() => navigate({ view: 'shop', category: 'all' })}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-black/20 transition-colors"
                >
                  Shop Foodstuffs <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <div className="absolute top-4 right-4 flex gap-1.5">
                {heroSlides.map((slide, i) => (
                  <button
                    key={slide.title}
                    type="button"
                    aria-label={`Show promotion ${i + 1}`}
                    onClick={() => setHeroIndex(i)}
                    className={`h-2 rounded-full transition-all ${i === heroIndex ? 'w-7 bg-white' : 'w-2 bg-white/60'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Aligned Categories Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">
              Aligned Store Categories
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1">
              Shop Foodstuffs by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'shop', category: 'all' })}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-800 hover:text-orange-600 transition-colors whitespace-nowrap"
          >
            <span>Explore Full Market ({activeProducts.length})</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 sm:gap-3">
          {alignedCategories.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => navigate({ view: 'shop', category: cat.category })}
              className="group relative h-28 sm:h-32 overflow-hidden border border-slate-200 rounded-xl text-left hover:border-green-700 hover:shadow-sm transition-all"
            >
              <div className="absolute inset-0 bg-slate-100 overflow-hidden">
                <FoodImage
                  src={cat.previewImage}
                  alt={cat.label}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B2545]/85 via-[#0B2545]/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3">
                <p className="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">
                  {cat.label}
                </p>
                <p className="text-[10px] sm:text-[11px] text-white/85 mt-0.5 tabular-nums">
                  {cat.count} {cat.count === 1 ? 'item' : 'items'}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Shop each category in a touch-friendly horizontal product rail */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-10">
        {alignedCategories.map((category) => {
          const categoryProducts = activeProducts.filter((p) => p.category === category.category);
          return (
            <div key={category.category}>
              <div className="flex items-end justify-between gap-3 mb-4">
                <div>
                  <p className="text-[11px] font-bold text-orange-700 uppercase tracking-wider">Browse category</p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B2545] mt-1">{category.label}</h2>
                  <p className="text-xs text-slate-500 mt-1">{category.count} products available</p>
                </div>
                <button type="button" onClick={() => navigate({ view: 'shop', category: category.category })} className="shrink-0 inline-flex items-center gap-1 text-xs sm:text-sm font-bold text-green-800 hover:text-orange-600">View all <ArrowRight className="w-4 h-4" /></button>
              </div>
              <div className="flex gap-3 overflow-x-auto overscroll-x-contain snap-x snap-mandatory pb-3 -mx-1 px-1 [scrollbar-width:thin]">
                {categoryProducts.map((product) => (
                  <div key={product.id} className="w-[160px] sm:w-[220px] shrink-0 snap-start">
                    <ProductCard product={product} onOpenProduct={(id) => navigate({ view: 'product', productId: id })} onQuickAddToCart={onQuickAddToCart} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* Proof & Subscription / BNPL Clarity Section */}
      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white p-6">
            <FoodImage
              src="https://cdn.shopify.com/s/files/1/0773/4037/7385/files/spxabc416_king-s_pure_refined_palm_olein_5_l.jpg?v=1688846700"
              alt="King's Pure Refined Vegetable Oil 5L Nigerian staple"
              className="w-full h-full object-contain"
            />
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">
                Transparent Payment Options
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2545] mt-1 text-balance">
                Built around Pay Small Small, with Buy Now &amp; Subscriptions
              </h2>
            </div>

            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-orange-700">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Pay Small Small (Active · Primary Option)</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Track every Naira paid, remaining balance, and expected completion date in your
                  dashboard. Receive automated daily, weekly, or monthly SMS and email reminders.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-green-800">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Buy Now + Optional Monthly Food Subscription (Active)</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  Pay in full at checkout and optionally subscribe to monthly bundle deliveries you
                  can pause, renew, or cancel anytime.
                </p>
              </div>

              <div className="bg-slate-100 border border-slate-200 rounded-xl p-4 opacity-90">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-800">Buy Now Pay Later (BNPL)</span>
                  <span className="text-xs font-bold text-orange-700 uppercase">Coming Soon</span>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  BNPL credit-based ordering is currently disabled and does not accept applications
                  until officially activated.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
