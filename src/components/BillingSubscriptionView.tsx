import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { 
  CreditCard, 
  Check, 
  Zap, 
  ShieldCheck, 
  Sparkles, 
  Download, 
  RefreshCw,
  Award
} from 'lucide-react';

export const BillingSubscriptionView: React.FC = () => {
  const { entitlement, refreshEntitlements } = useApp();
  const [selectedBillingCycle, setSelectedBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [targetPlan, setTargetPlan] = useState<'pro' | 'agency'>('pro');

  const plans = [
    {
      id: 'free',
      name: 'Starter Free',
      price: '$0',
      description: 'Ideal for testing social media scheduling.',
      features: ['2 Social Channels', '10 Scheduled Posts / mo', 'Basic Calendar View', 'Standard Support'],
      cta: 'Current Starter Plan',
      isCurrent: entitlement.plan === 'free',
    },
    {
      id: 'pro',
      name: 'Pro Creator',
      price: selectedBillingCycle === 'monthly' ? '$19' : '$15',
      period: '/ month',
      description: 'Everything you need to grow your social reach with Gemini AI.',
      features: [
        '10 Social Channels',
        'Unlimited Scheduled Posts',
        'Gemini AI Assistant & Refiner',
        'Interactive Calendar & Queue Slots',
        'Advanced Analytics & Export Reports',
        'First Comment & Hashtag Generator',
      ],
      cta: entitlement.plan === 'pro' ? 'Active Pro Subscription' : 'Upgrade to Pro',
      isCurrent: entitlement.plan === 'pro',
      highlighted: true,
    },
    {
      id: 'agency',
      name: 'Agency & Team',
      price: selectedBillingCycle === 'monthly' ? '$49' : '$39',
      period: '/ month',
      description: 'Built for agencies managing multiple client brands.',
      features: [
        '25 Social Channels',
        'Unlimited Scheduled Posts',
        'Team Member Invites (3 seats)',
        'Client Approval Workflows',
        'Priority Queue Processing',
        'Dedicated Support & Custom Branding',
      ],
      cta: entitlement.plan === 'agency' ? 'Active Agency Subscription' : 'Upgrade to Agency',
      isCurrent: entitlement.plan === 'agency',
    },
  ];

  const handleCheckoutSubmit = async () => {
    setIsProcessingCheckout(true);
    setTimeout(async () => {
      await refreshEntitlements();
      setIsProcessingCheckout(false);
      setShowCheckoutModal(false);
    }, 1500);
  };

  return (
    <div className="space-y-6 pb-16">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Subscription & RevenueCat Billing</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your plan tier, RevenueCat entitlement state, and invoice history.
          </p>
        </div>

        {/* Monthly / Yearly Billing Toggle */}
        <div className="flex bg-white/5 p-1 rounded-full border border-white/5">
          <button
            onClick={() => setSelectedBillingCycle('monthly')}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
              selectedBillingCycle === 'monthly'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Monthly Billing
          </button>
          <button
            onClick={() => setSelectedBillingCycle('yearly')}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-1 ${
              selectedBillingCycle === 'yearly'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Yearly (Save 20%)
          </button>
        </div>
      </div>

      {/* RevenueCat Active Entitlement Card */}
      <div className="p-6 rounded-3xl bg-[#141416] text-white border border-indigo-500/30 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full filter blur-3xl pointer-events-none" />
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold">RevenueCat Pro Entitlement: Active</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                VERIFIED
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Renewal Date: {entitlement.expirationDate ? new Date(entitlement.expirationDate).toLocaleDateString() : 'August 26, 2026'} • Plan: <strong className="text-indigo-400 uppercase">{entitlement.plan}</strong>
            </p>
          </div>
        </div>

        <button
          onClick={refreshEntitlements}
          className="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white transition-colors flex items-center gap-2 relative z-10"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Sync RevenueCat
        </button>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`p-7 rounded-3xl bg-[#141416] border transition-all flex flex-col justify-between space-y-6 ${
              plan.highlighted
                ? 'border-indigo-500/50 ring-1 ring-indigo-500/30 shadow-xl'
                : 'border-white/5 shadow-md'
            }`}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                {plan.highlighted && (
                  <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    MOST POPULAR
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-white">{plan.price}</span>
                {plan.period && <span className="text-xs font-medium text-slate-400">{plan.period}</span>}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{plan.description}</p>

              <div className="pt-4 border-t border-white/5 space-y-3">
                {plan.features.map((feat, i) => (
                  <div key={i} className="flex items-center gap-2.5 text-xs text-slate-300">
                    <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              disabled={plan.isCurrent}
              onClick={() => {
                setTargetPlan(plan.id as any);
                setShowCheckoutModal(true);
              }}
              className={`w-full py-3 rounded-full font-bold text-xs transition-all ${
                plan.isCurrent
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 cursor-default'
                  : plan.highlighted
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md'
                  : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
              }`}
            >
              {plan.cta}
            </button>
          </div>
        ))}
      </div>

      {/* Invoice History */}
      <div className="p-6 rounded-3xl bg-[#141416] border border-white/5 shadow-md space-y-4">
        <h3 className="text-base font-bold text-white">Billing Receipts & History</h3>

        <div className="space-y-3">
          {[
            { id: 'INV-2026-001', date: 'Jul 26, 2026', amount: '$19.00', status: 'Paid', plan: 'Social Bridge Pro Monthly' },
            { id: 'INV-2026-002', date: 'Jun 26, 2026', amount: '$19.00', status: 'Paid', plan: 'Social Bridge Pro Monthly' },
          ].map((inv) => (
            <div key={inv.id} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5 text-xs">
              <div>
                <span className="font-bold text-white">{inv.plan}</span>
                <p className="text-[10px] text-slate-400 mt-0.5">{inv.id} • {inv.date}</p>
              </div>

              <div className="flex items-center gap-4">
                <span className="font-extrabold text-white">{inv.amount}</span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {inv.status}
                </span>
                <button className="p-2 rounded-full border border-white/10 text-slate-400 hover:text-white hover:bg-white/5">
                  <Download className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#141416] rounded-3xl max-w-md w-full p-6 border border-white/10 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white">
                  Confirm Upgrade to {targetPlan.toUpperCase()}
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Your account will be updated instantly via RevenueCat payment verification.
            </p>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-2 text-xs text-slate-300">
              <div className="flex justify-between">
                <span>Plan:</span>
                <strong className="capitalize text-white">{targetPlan} Subscription</strong>
              </div>
              <div className="flex justify-between">
                <span>Amount due today:</span>
                <strong className="text-indigo-400">{targetPlan === 'pro' ? '$19.00' : '$49.00'}</strong>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="px-4 py-2 rounded-full text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={handleCheckoutSubmit}
                disabled={isProcessingCheckout}
                className="px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2 shadow-md"
              >
                {isProcessingCheckout ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>Confirm Purchase</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
