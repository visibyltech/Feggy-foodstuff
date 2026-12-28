import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, RefreshCw, ShoppingCart, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatNgn } from '../data/catalog';
import { createBuyNowOrderWithPayment, createInstallmentPlanWithPayment } from '../lib/firestoreService';
import { getMinimumInstallment } from '../data/catalog';
import {
  initiateAndVerifyPaystackPayment,
  type PublicGatewayConfig,
} from '../lib/paystack';
import type { CartItem, InstallmentFrequency, RouteState, UserProfile } from '../types';
import { FoodImage } from './FoodImage';
import { getAllStates, getLocalGovernments } from '@eh1z/nigerian-locations';

interface CartCheckoutPageProps {
  cart: CartItem[];
  user: User | null;
  profile: UserProfile | null;
  gatewayConfig: PublicGatewayConfig;
  onUpdateQty: (productId: string, variantLabel: string, qty: number) => void;
  onRemoveItem: (productId: string, variantLabel: string) => void;
  onClearCart: () => void;
  onSignIn: () => void;
  navigate: (route: RouteState) => void;
  goBack: () => void;
  onShowToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}

export function CartCheckoutPage({
  cart,
  user,
  profile,
  gatewayConfig,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onSignIn,
  navigate,
  goBack,
  onShowToast,
}: CartCheckoutPageProps) {
  const [phone, setPhone] = useState(profile?.phone || '');
  const [address, setAddress] = useState(profile?.deliveryAddress || '');
  const [deliveryState, setDeliveryState] = useState('Delta State');
  const [deliveryLga, setDeliveryLga] = useState('');
  const [enableSubscription, setEnableSubscription] = useState(false);
  const [paymentChoice, setPaymentChoice] = useState<'buy_now' | 'pay_small_small'>('buy_now');
  const [frequency, setFrequency] = useState<InstallmentFrequency>('daily');
  const [installmentAmount, setInstallmentAmount] = useState(500);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (profile?.phone && !phone) setPhone(profile.phone);
    if (profile?.deliveryAddress && !address) setAddress(profile.deliveryAddress);
  }, [profile, phone, address]);

  const subtotal = cart.reduce((sum, item) => sum + item.variant.priceNgn * item.quantity, 0);
  const isSingleItemPssEligible = cart.length === 1 && cart[0].quantity === 1;
  const pssTarget = isSingleItemPssEligible ? cart[0].variant.priceNgn : subtotal;
  const minInstallment = getMinimumInstallment(frequency);
  const safeInstallment = Math.min(pssTarget, Math.max(minInstallment, installmentAmount || minInstallment));
  const isDeltaDelivery = deliveryState === 'Delta State';
  const deliveryStates = getAllStates();
  const deliveryLgas = getLocalGovernments(deliveryState);
  const deliveryFee = isDeltaDelivery ? 5000 : 0;
  const deliveryNotice = isDeltaDelivery ? '₦5,000 delivery within Delta State' : 'Delivery fee for this state will be confirmed by our admin before payment.';
  const orderTotal = subtotal + deliveryFee;
  const paymentAmount = paymentChoice === 'pay_small_small' ? safeInstallment + deliveryFee : orderTotal;

  const handlePaystackCheckout = async () => {
    setErrorMsg('');
    if (!user) {
      onSignIn();
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid Nigerian delivery phone number.');
      return;
    }
    if (paymentChoice === 'pay_small_small' && !isSingleItemPssEligible) {
      setErrorMsg('Pay Small Small plans are started one product and pack size at a time. Remove other cart items or set quantity to 1.');
      return;
    }
    if (!deliveryState) {
      setErrorMsg('Please select your delivery state.');
      return;
    }
    if (!isDeltaDelivery) {
      setErrorMsg(`Delivery fee for ${deliveryState} must be confirmed by our admin before payment. Please contact Feggy Foodstuff for your delivery quote.`);
      return;
    }
    if (!deliveryLga.trim()) {
      setErrorMsg('Please select your local government area for delivery.');
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg('Please enter your delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const orderItems = cart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        variantLabel: c.variant.label,
        quantity: c.quantity,
        unitPriceNgn: c.variant.priceNgn,
        imageUrl: c.product.imageUrl,
      }));

      const verified = await initiateAndVerifyPaystackPayment({
        amountNgn: paymentAmount,
        purpose: paymentChoice === 'pay_small_small' ? 'installment_start' : 'buy_now',
        publicKey: gatewayConfig.paystackPublicKey,
        metadata: {
          itemCount: orderItems.length,
          checkoutType: paymentChoice,
          frequency: paymentChoice === 'pay_small_small' ? frequency : undefined,
          enableMonthlySubscription: enableSubscription,
        },
        intentPayload: {
          items: orderItems,
          totalAmountNgn: orderTotal,
          deliveryFeeNgn: deliveryFee,
          deliveryState,
          deliveryLga,
          paymentChoice,
          frequency,
          installmentAmountNgn: safeInstallment,
          customerPhone: phone.trim(),
          deliveryAddress: `${address.trim()}, ${deliveryLga}, ${deliveryState}`,
          enableMonthlySubscription: enableSubscription,
        },
      });

      // Never create an order unless Paystack confirms the exact cart total in NGN.
      if (verified.currency !== 'NGN' || verified.amountNgn !== paymentAmount) {
        throw new Error('Paystack confirmed an amount that does not match your cart. No order was created. Please contact support.');
      }

      if (paymentChoice === 'pay_small_small') {
        const item = cart[0];
        const result = await createInstallmentPlanWithPayment({
          user,
          product: item.product,
          variantLabel: item.variant.label,
          totalTargetNgn: item.variant.priceNgn,
          frequency,
          installmentAmountNgn: safeInstallment,
          reminderPhone: phone.trim(),
          deliveryAddress: `${address.trim()}, ${deliveryLga}, ${deliveryState}`,
          deliveryFeeNgn: deliveryFee,
          verifiedPayment: verified,
        });
        onClearCart();
        onShowToast(`Pay Small Small plan created! Receipt ${result.receiptNumber}.`, 'success');
        navigate({ view: 'dashboard', tab: 'plans' });
        return;
      }

      const result = await createBuyNowOrderWithPayment({
        user,
        items: orderItems,
        totalAmountNgn: orderTotal,
        deliveryFeeNgn: deliveryFee,
        deliveryState,
        deliveryLga,
        customerPhone: phone.trim(),
        deliveryAddress: `${address.trim()}, ${deliveryLga}, ${deliveryState}`,
        verifiedPayment: verified,
        enableMonthlySubscription: enableSubscription,
      });

      onClearCart();
      onShowToast(
        `Payment verified! Receipt ${result.receiptNumber}${
          result.subscriptionId ? ' & Monthly Subscription created' : ''
        }.`,
        'success'
      );
      navigate({ view: 'dashboard', tab: result.subscriptionId ? 'subscriptions' : 'orders' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed.';
      if (msg !== 'REDIRECTING_TO_PAYSTACK') {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <button
          type="button"
          onClick={goBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-green-800 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1 className="font-display text-3xl font-bold text-[#0B2545] mb-8">
          Shopping Cart &amp; Full Checkout
        </h1>

        {cart.length === 0 ? (
          <div className="border border-slate-200 rounded-2xl p-12 text-center bg-slate-50">
            <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h2 className="font-display text-xl font-bold text-slate-900">Your cart is empty</h2>
            <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
              Browse Nigerian foodstuffs or start a Pay Small Small daily/weekly contribution plan.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ view: 'pay-small-small' })}
                className="px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold"
              >
                Start Pay Small Small
              </button>
              <button
                type="button"
                onClick={() => navigate({ view: 'shop', category: 'all' })}
                className="px-5 py-2.5 rounded-xl border border-green-700 text-green-800 text-sm font-semibold"
              >
                Browse Foodstuffs
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-7 space-y-4">
              {cart.map((item) => (
                <div
                  key={`${item.product.id}-${item.variant.label}`}
                  className="border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-16 rounded-xl overflow-hidden bg-white border border-slate-200 p-1 shrink-0">
                      <FoodImage
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        {item.product.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.variant.label} · {formatNgn(item.variant.priceNgn)} each
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          navigate({ view: 'product', productId: item.product.id })
                        }
                        className="text-xs font-semibold text-orange-700 hover:underline mt-1"
                      >
                        Switch this item to Pay Small Small →
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="inline-flex items-center border border-slate-200 rounded-lg">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.product.id, item.variant.label, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-2 text-slate-600 hover:text-slate-900"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQty(item.product.id, item.variant.label, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-2 text-slate-600 hover:text-slate-900"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="font-bold text-sm text-slate-900 tabular-nums min-w-[85px] text-right">
                      {formatNgn(item.variant.priceNgn * item.quantity)}
                    </p>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.product.id, item.variant.label)}
                      aria-label="Remove item"
                      className="p-2 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Buy Now + Subscription Checkout Box */}
            <div className="lg:col-span-5 border border-slate-200 rounded-2xl p-6 bg-slate-50 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#0B2545]">
                Order Summary & Checkout
              </h2>
              {!user && (
                <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 space-y-2">
                  <p className="text-sm font-bold text-slate-900">Sign in or create an account to checkout</p>
                  <p className="text-xs text-slate-600">Your cart is ready. Please sign in or register before continuing to secure Paystack payment.</p>
                  <button type="button" onClick={onSignIn} className="w-full rounded-lg bg-green-700 px-4 py-3 text-sm font-bold text-white hover:bg-green-800">Sign In / Create Account</button>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={() => setPaymentChoice('buy_now')} className={`rounded-xl border p-3 text-left ${paymentChoice === 'buy_now' ? 'border-green-700 bg-green-50 ring-1 ring-green-700' : 'border-slate-200 bg-white'}`}>
                  <span className="block text-sm font-bold text-slate-900">Buy Now</span><span className="block text-xs text-slate-600 mt-1">Pay full amount via Paystack</span>
                </button>
                <button type="button" disabled={!isSingleItemPssEligible} onClick={() => { setPaymentChoice('pay_small_small'); setInstallmentAmount(getMinimumInstallment(frequency)); }} className={`rounded-xl border p-3 text-left disabled:opacity-40 ${paymentChoice === 'pay_small_small' ? 'border-orange-600 bg-orange-50 ring-1 ring-orange-600' : 'border-slate-200 bg-white'}`}>
                  <span className="block text-sm font-bold text-slate-900">Pay Small Small</span><span className="block text-xs text-slate-600 mt-1">Start a payment plan</span>
                </button>
                <button type="button" disabled className="rounded-xl border border-slate-200 bg-slate-100 p-3 text-left cursor-not-allowed opacity-80" title="Buy Now Pay Later is coming soon">
                  <span className="block text-sm font-bold text-slate-900">Buy Now Pay Later</span><span className="block text-xs text-orange-700 mt-1 font-semibold">Coming Soon</span>
                </button>
              </div>
              {paymentChoice === 'pay_small_small' && (
                <div className="rounded-xl border border-orange-200 bg-white p-4 space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">Payment frequency
                    <select value={frequency} onChange={e => { const next=e.target.value as InstallmentFrequency; setFrequency(next); setInstallmentAmount(current => Math.max(getMinimumInstallment(next), current || getMinimumInstallment(next))); }} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm">
                      <option value="daily">Daily (min ₦500)</option><option value="weekly">Weekly (min ₦5,000)</option><option value="monthly">Monthly</option>
                    </select>
                  </label>
                  <div className="space-y-2">
                    <span className="block text-xs font-semibold text-slate-700">Choose a convenient contribution</span>
                    <div className="flex flex-wrap gap-2">
                      {[500, 1000, 2000, 5000].filter(amount => amount >= minInstallment && amount <= pssTarget).map(amount => (
                        <button key={amount} type="button" onClick={() => setInstallmentAmount(amount)} className={installmentAmount === amount ? "rounded-full border border-green-700 bg-green-50 px-3 py-1.5 text-xs font-bold text-green-800" : "rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"}>
                          {formatNgn(amount)}
                        </button>
                      ))}
                    </div>
                    <label className="block text-xs font-semibold text-slate-700">Or enter your own amount (Naira)
                      <input type="number" min={minInstallment} max={pssTarget} step="100" value={installmentAmount} onChange={e => setInstallmentAmount(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm" />
                    </label>
                  </div>
                  <p className="text-xs text-slate-600">Target: {formatNgn(pssTarget)} · First contribution: {formatNgn(safeInstallment)}</p>
                  {!isSingleItemPssEligible && <p className="text-xs text-orange-700">Start a plan for one product at a time (quantity 1).</p>}
                </div>
              )}
              <div className="space-y-2 text-sm border-b border-slate-200 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-600">Items Subtotal</span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatNgn(subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Delivery fee</span><span className="font-semibold text-slate-900">{isDeltaDelivery ? formatNgn(deliveryFee) : 'To be confirmed'}</span>
                </div>
                <div className="flex justify-between font-bold">
                  <span className="text-slate-600">Order Total</span><span>{formatNgn(orderTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment Gateway</span>
                  <span className="font-semibold text-green-800">Paystack (NGN)</span>
                </div>
              </div>

              {/* Monthly Food Subscription Offer — Buy Now only */}
              {paymentChoice === 'buy_now' && (
              <label className="flex items-start gap-3 p-4 rounded-xl border border-green-200 bg-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableSubscription}
                  onChange={(e) => setEnableSubscription(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-green-700"
                />
                <div className="text-xs">
                  <span className="font-bold text-green-900 inline-flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Enroll in Optional Monthly Food Subscription
                  </span>
                  <p className="text-slate-600 mt-1">
                    Automatically schedule monthly bundle renewals for{' '}
                    <span className="font-semibold tabular-nums">{formatNgn(subtotal)}</span>/month.
                    Manage or cancel anytime in your dashboard.
                  </p>
                </div>
              </label>
              )}

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><label htmlFor="delivery-state" className="block text-xs font-medium text-slate-700 mb-1">Delivery State</label><select id="delivery-state" value={deliveryState} onChange={e => {setDeliveryState(e.target.value);setDeliveryLga('');}} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"><option value="Delta">Delta State</option><option value="Outside Delta">Outside Delta State</option></select></div>
                  <div><label htmlFor="delivery-lga" className="block text-xs font-medium text-slate-700 mb-1">Local Government</label><select id="delivery-lga" value={deliveryLga} onChange={e=>setDeliveryLga(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm"><option value="">Select LGA</option>{(deliveryState === 'Delta' ? ['Aniocha North','Aniocha South','Bomadi','Burutu','Ethiope East','Ethiope West','Ika North East','Ika South','Isoko North','Isoko South','Ndokwa East','Ndokwa West','Okpe','Oshimili North','Oshimili South','Patani','Sapele','Udu','Ughelli North','Ughelli South','Ukwuani','Uvwie','Warri North','Warri South','Warri South-West'] : ['To be confirmed by admin']).map(lga=><option key={lga} value={lga}>{lga}</option>)}</select></div>
                </div>
                <p className="text-xs text-slate-600 bg-blue-50 border border-blue-100 rounded-lg p-3">{deliveryNotice}</p>
                <div>
                  <label htmlFor="cart-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="cart-phone"
                    type="tel"
                    placeholder="+234 803 000 0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
                  />
                </div>
                <div>
                  <label htmlFor="cart-address" className="block text-xs font-medium text-slate-700 mb-1">
                    Street / House Address
                  </label>
                  <input
                    id="cart-address"
                    type="text"
                    placeholder="House No, Street, Area, State"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handlePaystackCheckout}
                className="w-full py-3.5 px-5 rounded-xl bg-green-700 text-white text-sm font-semibold hover:bg-green-800 disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? 'Connecting to Paystack...'
                  : user
                  ? paymentChoice === 'pay_small_small' ? `Pay ${formatNgn(paymentAmount)} & Start Plan` : `Pay ${formatNgn(orderTotal)} via Paystack`
                  : 'Sign In / Create Account to Checkout'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
