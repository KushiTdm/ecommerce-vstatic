// src/pages/CheckoutPage.tsx (Version sans authentification)
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, CreditCard, Truck, Check } from 'lucide-react';
import { SEOHead } from '../components/SEO/SEOHead';
import { useStore } from '../store/useStore';
import { livePrice, shop, syncCatalog } from '../lib/liveStock';

interface ShippingInfo {
  firstName: string;
  lastName: string;
  email: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export const CheckoutPage: React.FC = () => {
  const { cart, clearCart } = useStore();
  const navigate = useNavigate();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [shippingInfo, setShippingInfo] = useState<ShippingInfo>({
    firstName: '',
    lastName: '',
    email: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'US'
  });
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [error, setError] = useState('');
  const placed = useRef(false); // évite le renvoi vers le panier quand il se vide après la commande
  const [receipt, setReceipt] = useState<{
    reference: string; total: number;
    // Webhook au format Stripe simulé par le serveur : signé, vérifié, journalisé (onglet Paiements de l'app)
    webhook?: { event_id: string; type: string; http_status: number; verdict: string; payment_intent: string };
  } | null>(null);

  useEffect(() => {
    if (cart.length === 0 && !orderComplete && !placed.current) {
      navigate('/cart');
    }
  }, [cart, navigate, orderComplete]);

  const subtotal = cart.reduce((sum, item) => sum + livePrice(item.product.id, item.product.price) * item.quantity, 0);
  const shipping = subtotal > 100 ? 0 : 10;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentStep(2);
  };

  // Paiement SIMULÉ : aucun numéro de carte n'est demandé ; la commande arrive dans l'application de gestion.
  const pay = async (outcome: 'ok' | 'refused') => {
    if (isProcessing) return;
    setIsProcessing(true);
    setError('');
    try {
      const r = await shop.order({
        name: `${shippingInfo.firstName} ${shippingInfo.lastName}`.trim(), email: shippingInfo.email,
        address: [shippingInfo.address, shippingInfo.zipCode, shippingInfo.city, shippingInfo.state].filter(Boolean).join(', '),
        lines: cart.map((i) => ({ item: i.product.id, qty: i.quantity, variant: i.variant?.value })),
        payment: outcome, locale: 'en',
      });
      placed.current = true;
      setReceipt(r);
      setOrderComplete(true);
      clearCart();
      setCurrentStep(3);
      window.scrollTo(0, 0);
      syncCatalog().catch(() => {});
    } catch (ex) {
      const code = (ex as { code?: string }).code;
      setError(code === 'payment_refused' ? 'Payment refused (simulation). Your cart is kept, you can try again.'
        : code === 'order_stock' ? 'Stock has changed: one item is no longer available in that quantity. Please adjust your cart.'
        : code === 'rate_limited' ? 'Too many orders. Please try again later.' : 'Could not place the order. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };
  const handlePaymentSubmit = (e: React.FormEvent) => { e.preventDefault(); void pay('ok'); };

  const steps = [
    { number: 1, title: 'Shipping', icon: Truck },
    { number: 2, title: 'Payment', icon: CreditCard },
    { number: 3, title: 'Complete', icon: Check }
  ];

  if (orderComplete && currentStep === 3) {
    return (
      <div className="min-h-screen bg-gray-50">
        <SEOHead
          title="Order Complete - Minimal Store"
          description="Your order has been successfully placed"
        />
        
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-lg shadow-sm text-center"
          >
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check size={32} className="text-green-600" />
            </div>
            
            <h1 className="text-3xl font-bold text-black mb-4">Order Complete!</h1>
            <p className="text-gray-600 mb-8">
              Your simulated payment went through and the order reached the staff app.
            </p>
            
            <div className="bg-gray-50 p-6 rounded-lg mb-8">
              <h2 className="font-semibold text-black mb-4">Order Summary</h2>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Reference:</span>
                  <span className="font-semibold">{receipt?.reference}</span>
                </div>
                <div className="flex justify-between">
                  <span>Order Total (simulated payment):</span>
                  <span className="font-semibold">${Number(receipt?.total ?? 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Delivery:</span>
                  <span>3-5 business days</span>
                </div>
              </div>
            </div>

            {receipt?.webhook && (
              <div className="text-left border border-gray-200 rounded-lg p-5 mb-8">
                <h2 className="font-semibold text-black mb-1">Payment confirmation (webhook)</h2>
                <p className="text-xs text-gray-500 mb-4">
                  The payment provider notified the shop in Stripe format. The signature was checked before the order was marked paid. Simulation, no Stripe account involved.
                </p>
                <p className="font-mono text-xs text-black bg-gray-50 rounded px-2 py-1.5 mb-3 break-all">{receipt.webhook.type}</p>
                <ol className="space-y-2 text-sm">
                  {[
                    ['Stripe-Signature (HMAC-SHA256)', receipt.webhook.http_status === 200 ? 'verified' : 'rejected'],
                    ['Shop response', `HTTP ${receipt.webhook.http_status}`],
                    ['Order status', receipt.webhook.verdict === 'accepte' ? 'paid' : receipt.webhook.verdict],
                  ].map(([k, v]) => (
                    <li key={k} className="flex justify-between items-start gap-3">
                      <span className="flex items-start gap-2 text-gray-600 min-w-0"><Check size={14} className="text-green-600 shrink-0 mt-0.5" />{k}</span>
                      <span className="font-mono text-xs text-black whitespace-nowrap mt-0.5">{v}</span>
                    </li>
                  ))}
                </ol>
                <p className="font-mono text-[11px] text-gray-400 mt-3 break-all">{receipt.webhook.event_id}</p>
              </div>
            )}
            
            <button
              onClick={() => navigate('/products')}
              className="bg-black text-white px-8 py-3 font-medium hover:bg-gray-800 transition-colors"
            >
              Continue Shopping
            </button>
          </motion.div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <SEOHead
        title="Checkout - Minimal Store"
        description="Complete your purchase securely"
        canonical="https://minimal-store.com/checkout"
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Progress Steps */}
        <div className="mb-12">
          <div className="flex items-center justify-center space-x-8">
            {steps.map((step, index) => {
              const Icon = step.icon;
              const isActive = currentStep === step.number;
              const isCompleted = currentStep > step.number;
              
              return (
                <div key={step.number} className="flex items-center">
                  <div className={`flex items-center space-x-2 ${
                    isActive ? 'text-black' : isCompleted ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      isActive ? 'bg-black text-white' : 
                      isCompleted ? 'bg-green-600 text-white' : 'bg-gray-200'
                    }`}>
                      <Icon size={20} />
                    </div>
                    <span className="font-medium">{step.title}</span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-0.5 mx-4 ${
                      isCompleted ? 'bg-green-600' : 'bg-gray-200'
                    }`} />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {currentStep === 1 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-8 rounded-lg shadow-sm"
              >
                <h2 className="text-2xl font-bold text-black mb-6">Shipping Information</h2>
                
                <form onSubmit={handleShippingSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">First Name</label>
                      <input
                        type="text"
                        required
                        value={shippingInfo.firstName}
                        onChange={(e) => setShippingInfo({...shippingInfo, firstName: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Last Name</label>
                      <input
                        type="text"
                        required
                        value={shippingInfo.lastName}
                        onChange={(e) => setShippingInfo({...shippingInfo, lastName: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      required
                      value={shippingInfo.email}
                      onChange={(e) => setShippingInfo({...shippingInfo, email: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                    <input
                      type="text"
                      required
                      value={shippingInfo.address}
                      onChange={(e) => setShippingInfo({...shippingInfo, address: e.target.value})}
                      className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                      <input
                        type="text"
                        required
                        value={shippingInfo.city}
                        onChange={(e) => setShippingInfo({...shippingInfo, city: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                      <input
                        type="text"
                        required
                        value={shippingInfo.state}
                        onChange={(e) => setShippingInfo({...shippingInfo, state: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">ZIP Code</label>
                      <input
                        type="text"
                        required
                        value={shippingInfo.zipCode}
                        onChange={(e) => setShippingInfo({...shippingInfo, zipCode: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-black"
                      />
                    </div>
                  </div>
                  
                  <button
                    type="submit"
                    className="w-full bg-black text-white py-3 font-medium hover:bg-gray-800 transition-colors"
                  >
                    Continue to Payment
                  </button>
                </form>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white p-8 rounded-lg shadow-sm"
              >
                <div className="flex items-center space-x-2 mb-6">
                  <Lock size={20} />
                  <h2 className="text-2xl font-bold text-black">Payment Information</h2>
                </div>
                
                <form onSubmit={handlePaymentSubmit} className="space-y-6">
                  <div className="border border-dashed border-gray-300 rounded p-5 text-sm text-gray-600">
                    No card details are requested on this site. Your details are used only to handle this request and are deleted automatically within 1 hour.
                  </div>
                  {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                  <button type="button" disabled={isProcessing} onClick={() => void pay('refused')} className="text-sm underline text-gray-600">
                    Simulate a refused payment
                  </button>

                  <div className="flex space-x-4">
                    <button
                      type="button"
                      onClick={() => setCurrentStep(1)}
                      className="flex-1 border-2 border-black text-black py-3 font-medium hover:bg-black hover:text-white transition-colors"
                    >
                      Back to Shipping
                    </button>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="flex-1 bg-black text-white py-3 font-medium hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isProcessing ? 'Processing...' : 'Pay (simulation)'}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white p-6 rounded-lg shadow-sm sticky top-8"
            >
              <h3 className="text-lg font-semibold text-black mb-4">Order Summary</h3>
              
              <div className="space-y-3 mb-6">
                {cart.map((item) => (
                  <div key={item.id} className="flex items-center space-x-3">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-12 h-12 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-black truncate">{item.product.name}</p>
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <p className="text-sm font-medium">${(livePrice(item.product.id, item.product.price) * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
              </div>
              
              <div className="space-y-2 border-t pt-4">
                <div className="flex justify-between text-sm">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Tax</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-semibold text-lg border-t pt-2">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};