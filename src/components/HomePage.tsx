import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, PackageCheck, ShoppingBasket } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/catalog';
import type { Product, ProductCategory, ProductVariant, RouteState } from '../types';
import { FoodImage } from './FoodImage';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  products: Product[];
  navigate: (route: RouteState) => void;
  onQuickAddToCart: (product: Product, variant: ProductVariant) => void;
}

const ORDERED_CATEGORIES: ProductCategory[] = [
  'bundles', 'rice', 'beans', 'garri', 'palm_oil', 'groundnut_oil',
  'vegetable_oil', 'yam', 'onions', 'tomatoes', 'pasta_noodles',
  'swallow_flour', 'meat_fish', 'spices_seasoning',
];

const HERO_SLIDES = [
  {
    image: 'https://www.grocedy.com/static/media/gifts-2.092f6ad3635cd53c8b6b.jpg',
    alt: 'Foodstuff hamper packed with pantry staples',
    eyebrow: 'FEGGY FOODSTUFF · EASY BUY FOODSTUFF',
    title: 'Your family’s food shopping, made easier.',
    subtitle: 'Shop everyday kitchen essentials and thoughtful food bundles in one place.',
  },
  {
    image: 'https://haskefoods.com/cdn/shop/files/african-foodstuffs-christmas-gift-hamper-in-a-rectangular-basket_c647e462-eb15-47ac-be31-d58e2bc08c85.png?v=1770659656',
    alt: 'African food hamper with pantry essentials',
    eyebrow: 'SMART FOOD BUNDLES FOR EVERY HOME',
    title: 'Choose a food bundle that fits your home.',
    subtitle: 'Explore carefully selected combinations for families, students and busy homes.',
  },
  {
    image: 'https://res.cloudinary.com/duxaaaejl/image/upload/v1756114128/lcirrfv9umw6qzusioow.png',
    alt: 'Assorted rice, cooking oil and packaged pantry essentials',
    eyebrow: 'SHOP NOW OR PAY SMALL SMALL',
    title: 'Get what you need. Pay at your own pace.',
    subtitle: 'Start a Pay Small Small plan and follow your progress right from your dashboard.',
  },
];

export function HomePage({ products, navigate, onQuickAddToCart }: HomePageProps) {
  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);
  const featuredProducts = useMemo(() => {
    const featured = activeProducts.filter((p) => p.featured);
    return (featured.length >= 4 ? featured : activeProducts).slice(0, 8);
  }, [activeProducts]);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((i) => (i + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const alignedCategories = useMemo(() => ORDERED_CATEGORIES.map((category) => {
    const items = activeProducts.filter((p) => p.category === category);
    return {
      category,
      label: CATEGORY_LABELS[category],
      count: items.length,
      previewImage: items[0]?.imageUrl || '',
    };
  }).filter((entry) => entry.count > 0), [activeProducts]);

  return (
    <div className="bg-white">
      {/* Compact campaign hero: customers see shopping categories immediately */}
      <section className="bg-white">
        <div className="max-w-7xl mx-auto px-0 sm:px-6 pt-0 sm:pt-5">
          <div className="relative overflow-hidden bg-green-950 sm:rounded-2xl shadow-sm">
            <div className="relative aspect-[4/3] sm:aspect-[16/6] lg:aspect-[16/5.5]">
              <img
                src={HERO_SLIDES[heroIndex].image}
                alt={HERO_SLIDES[heroIndex].alt}
                className="absolute inset-0 w-full h-full object-cover"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-black/5" />
              <div className="absolute inset-y-0 left-0 flex items-center w-full">
                <div className="p-5 sm:p-8 lg:p-12 text-white max-w-2xl">
                  <p className="text-[10px] sm:text-xs font-bold tracking-[0.16em] uppercase text-orange-200 mb-2">
                    {HERO_SLIDES[heroIndex].eyebrow}
                  </p>
                  <h1 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight max-w-xl">
                    {HERO_SLIDES[heroIndex].title}
                  </h1>
                  <p className="text-xs sm:text-base text-white/90 mt-2 sm:mt-3 max-w-lg leading-relaxed">
                    {HERO_SLIDES[heroIndex].subtitle}
                  </p>
                  <div className="mt-4 sm:mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigate({ view: 'shop', category: 'all' })}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-orange-600 hover:bg-orange-700 px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-white transition-colors"
                    >
                      Shop Foodstuffs <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate({ view: 'pay-small-small' })}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/95 hover:bg-white px-4 sm:px-5 py-2.5 sm:py-3 text-xs sm:text-sm font-bold text-green-900 transition-colors"
                    >
                      Pay Small Small
                    </button>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHeroIndex((i) => (i + HERO_SLIDES.length - 1) % HERO_SLIDES.length)}
                aria-label="Previous promotion"
                className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white text-slate-900 p-2 shadow"
              >
                <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <button
                type="button"
                onClick={() => setHeroIndex((i) => (i + 1) % HERO_SLIDES.length)}
                aria-label="Next promotion"
                className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/90 hover:bg-white text-slate-900 p-2 shadow"
              >
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <div className="absolute top-3 sm:top-5 right-3 sm:right-5 flex gap-1.5">
                {HERO_SLIDES.map((slide, i) => (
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

      {/* Shopping assurances */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6">
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="flex items-center gap-2 rounded-xl bg-green-50 p-3 sm:p-4">
            <ShoppingBasket className="w-4 h-4 sm:w-5 sm:h-5 text-green-800 shrink-0" />
            <span className="text-[10px] sm:text-sm font-semibold text-green-950">Everyday essentials</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-orange-50 p-3 sm:p-4">
            <Clock3 className="w-4 h-4 sm:w-5 sm:h-5 text-orange-700 shrink-0" />
            <span className="text-[10px] sm:text-sm font-semibold text-orange-950">Pay Small Small</span>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 sm:p-4">
            <PackageCheck className="w-4 h-4 sm:w-5 sm:h-5 text-slate-700 shrink-0" />
            <span className="text-[10px] sm:text-sm font-semibold text-slate-900">Family food bundles</span>
          </div>
        </div>
      </section>

      {/* Category navigation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-4">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-6">
          <div>
            <p className="text-[10px] sm:text-xs font-bold text-green-800 uppercase tracking-wide">Browse the market</p>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-[#0B2545] mt-1">Shop by Category</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'shop', category: 'all' })}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-green-800 hover:text-orange-600 whitespace-nowrap"
          >
            View all <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 sm:gap-3">
          {alignedCategories.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => navigate({ view: 'shop', category: cat.category })}
              className="group bg-white border border-slate-200 rounded-xl p-2.5 sm:p-3 text-left hover:border-green-700 hover:shadow-md transition-all"
            >
              <div className="aspect-[4/3] w-full rounded-lg bg-slate-50 overflow-hidden mb-2 flex items-center justify-center">
                <FoodImage src={cat.previewImage} alt={cat.label} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#0B2545] leading-snug line-clamp-2">{cat.label}</p>
              <p className="text-[10px] sm:text-xs text-slate-500 mt-1 tabular-nums">{cat.count} {cat.count === 1 ? 'item' : 'items'}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Featured products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-7">
          <div>
            <p className="text-[10px] sm:text-xs font-bold text-orange-700 uppercase tracking-wide">Stock your kitchen</p>
            <h2 className="font-display text-xl sm:text-3xl font-bold text-[#0B2545] mt-1">Popular Foodstuffs &amp; Bundles</h2>
          </div>
          <button
            type="button"
            onClick={() => navigate({ view: 'shop', category: 'all' })}
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-green-800 hover:text-orange-600 whitespace-nowrap"
          >
            Shop all ({activeProducts.length}) <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          {featuredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpenProduct={(id) => navigate({ view: 'product', productId: id })}
              onQuickAddToCart={onQuickAddToCart}
            />
          ))}
        </div>
      </section>

      {/* Payment choices: explain the primary product clearly */}
      <section className="bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12 grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10 items-center">
          <div className="aspect-[5/3] sm:aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white p-4 sm:p-6">
            <FoodImage
              src="https://cdn.shopify.com/s/files/1/0773/4037/7385/files/spxabc416_king-s_pure_refined_palm_olein_5_l.jpg?v=1688846700"
              alt="Cooking oil pantry staple"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-4 sm:space-y-5">
            <div>
              <p className="text-[10px] sm:text-xs font-bold text-green-800 uppercase tracking-wide">Flexible ways to shop</p>
              <h2 className="font-display text-xl sm:text-3xl font-bold text-[#0B2545] mt-1">Make your food budget go further.</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">Choose the payment method that fits your household and keep track of everything in your account.</p>
            </div>
            <button
              type="button"
              onClick={() => navigate({ view: 'pay-small-small' })}
              className="w-full text-left bg-white border-2 border-green-700 rounded-xl p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-green-800">
                <CheckCircle2 className="w-4 h-4" /> Pay Small Small — our flexible plan
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">Pay daily, weekly or monthly. Track what you have paid, your balance and your expected completion date.</p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-green-800 mt-3">Explore the plan <ArrowRight className="w-3.5 h-3.5" /></span>
            </button>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <p className="text-sm font-bold text-[#0B2545]">Buy &amp; Pay Now</p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">Pay in full through checkout and optionally choose a monthly food subscription where available.</p>
            </div>
            <div className="bg-slate-100 border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">Buy Now Pay Later (BNPL)</span>
                <span className="text-[10px] font-bold text-orange-700 uppercase">Coming soon</span>
              </div>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">Credit-based orders remain disabled until this service is officially launched.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
