import { useState } from 'react';
import { QrCode, Copy, Send, Loader2, Wallet, CheckCircle2, CreditCard } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { usePaymentSettings } from '@/hooks/usePaymentSettings';
import { usePaymentMethods } from '@/hooks/usePaymentMethods';
import { copyToClipboard, formatMoney } from '@/lib/utils';
import { Money } from '@/components/Money';

// ============================================================
// AddFunds — manual payment submission with payment method
// selection. User picks a method (EasyPaisa, JazzCash, etc.),
// sees the QR code and account details, then submits the
// transaction reference. Also retains the gateway card.
// ============================================================

export function AddFunds() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { settings } = usePaymentSettings();
  const { methods, loading: methodsLoading } = usePaymentMethods(true);

  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [amount, setAmount] = useState('');
  const [utr, setUtr] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [gAmount, setGAmount] = useState('');
  const [gPhone, setGPhone] = useState('');
  const [gBusy, setGBusy] = useState(false);

  const selectedMethod = methods.find((m) => m.id === selectedMethodId) || null;

  async function copyText(text: string, label: string) {
    if (!text) return;
    const ok = await copyToClipboard(text);
    toast(ok ? `${label} copied.` : 'Failed to copy.', ok ? 'success' : 'error');
  }

  async function submitManual(e: React.FormEvent) {
    e.preventDefault();
    const amt = parseFloat(amount);
    if (!amt || amt <= 0) return toast('Enter a valid amount.', 'error');
    if (!selectedMethod) return toast('Please select a payment method.', 'error');
    if (!utr.trim()) return toast('Transaction ID is required.', 'error');
    setSubmitting(true);
    const { error } = await supabase.from('payments').insert({
      amount: amt,
      utr: utr.trim(),
      phone: phone.trim(),
      email: user?.email,
      payment_method: selectedMethod.name,
    });
    setSubmitting(false);
    if (error) {
      toast('Failed to submit request.', 'error');
    } else {
      toast('Request submitted. Admin will approve shortly.', 'success');
      setAmount('');
      setUtr('');
      setPhone('');
    }
  }

  function payGateway() {
    const amt = parseFloat(gAmount);
    if (!amt || amt <= 0) return toast('Enter a valid amount.', 'error');
    if (!gPhone || gPhone.length < 10) return toast('Enter a valid 10-digit phone number.', 'error');
    if (!settings?.gateway_api_key) {
      toast('Gateway offline. Admin has not configured the API key.', 'error');
      return;
    }
    setGBusy(true);
    toast('Initiating automatic payment...', 'success');
    setTimeout(() => {
      setGBusy(false);
      toast('Gateway is not yet connected. Use manual payment instead.', 'error');
    }, 1500);
  }

  return (
    <div className="hps-fade-up px-4 pt-24 pb-28 sm:px-6">
      <div className="mx-auto max-w-2xl">
        <h2 className="mb-8 font-display text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Add <span className="text-cyan-400">Funds</span>
        </h2>

        {/* Manual payment card */}
        <div className="hps-card p-6 sm:p-8">
          <h3 className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-cyan-300">
            Deposit via Payment Method
          </h3>
          <p className="mb-6 text-sm text-slate-400">
            Select a payment method, scan the QR or pay to the account details shown, then submit the transaction reference.
          </p>

          {/* Step 1: Select payment method */}
          <div className="mb-6">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
              1. Select Payment Method
            </span>
            {methodsLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="hps-spin h-6 w-6 text-cyan-400" />
              </div>
            ) : methods.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-400/40 bg-amber-400/5 p-4 text-center text-sm text-amber-300">
                No payment methods are configured yet. Please contact support.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {methods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setSelectedMethodId(m.id)}
                    className={`flex flex-col items-center gap-2 rounded-xl border p-3 text-center transition-all ${
                      selectedMethodId === m.id
                        ? 'border-cyan-400 bg-cyan-400/10 text-cyan-300'
                        : 'border-slate-700 bg-slate-950/40 text-slate-300 hover:border-cyan-400/40 hover:bg-cyan-400/5'
                    }`}
                  >
                    {m.logo ? (
                      <img src={m.logo} alt={m.name} className="h-7 w-7 rounded object-contain" />
                    ) : (
                      <CreditCard size={22} />
                    )}
                    <span className="text-xs font-bold">{m.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 2: Show QR + account details for selected method */}
          {selectedMethod && (
            <div className="mb-6 hps-fade-up">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                2. Scan QR & Pay
              </span>

              {/* QR code */}
              <div className="mx-auto mb-4 flex h-48 w-48 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-cyan-400/40 bg-slate-950/60">
                {selectedMethod.qr_image ? (
                  <img
                    src={selectedMethod.qr_image}
                    alt={`${selectedMethod.name} QR`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <QrCode size={56} className="text-slate-600" />
                )}
              </div>

              {/* Account details */}
              <div className="space-y-2">
                <DetailRow
                  label="Payment Method"
                  value={selectedMethod.name}
                  onCopy={() => copyText(selectedMethod.name, 'Method name')}
                />
                {selectedMethod.account_number && (
                  <DetailRow
                    label="Account Number"
                    value={selectedMethod.account_number}
                    onCopy={() => copyText(selectedMethod.account_number!, 'Account number')}
                  />
                )}
                {selectedMethod.account_holder && (
                  <DetailRow
                    label="Account Holder"
                    value={selectedMethod.account_holder}
                    onCopy={() => copyText(selectedMethod.account_holder!, 'Account holder')}
                  />
                )}
                {selectedMethod.description && (
                  <div className="rounded-xl border border-amber-400/30 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
                    {selectedMethod.description}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 3: Submit transaction details */}
          {selectedMethod && (
            <form onSubmit={submitManual} className="hps-fade-up space-y-4">
              <span className="block text-xs font-semibold uppercase tracking-wider text-cyan-300">
                3. Enter Transaction Details
              </span>
              <div>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Amount (PKR)"
                  className="hps-input"
                />
                {amount && parseFloat(amount) > 0 && (
                  <p className="mt-1.5 pl-1 text-xs text-slate-500">
                    <Money amount={parseFloat(amount)} size="sm" />
                  </p>
                )}
              </div>
              <input
                type="text"
                value={utr}
                onChange={(e) => setUtr(e.target.value)}
                placeholder="Transaction ID / TID"
                className="hps-input"
              />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Your Phone Number"
                className="hps-input"
              />
              <button type="submit" disabled={submitting} className="hps-btn-buy w-full">
                {submitting ? <Loader2 className="hps-spin h-5 w-5" /> : <Wallet className="h-5 w-5" />}
                Submit Request
              </button>
            </form>
          )}
        </div>

        {/* Gateway card — only shown if admin has enabled it */}
        {settings?.gateway_visible !== false && (
        <div className="hps-card mt-6 p-6 sm:p-8">
          <h3 className="mb-1 flex items-center gap-2 font-display text-lg font-bold text-emerald-300">
            <CheckCircle2 size={20} /> Instant Gateway
          </h3>
          <p className="mb-6 text-sm text-slate-400">
            Coins are credited instantly upon successful payment.
          </p>
          <div className="space-y-4">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-cyan-300">
                {formatMoney(0).replace('0.00', '')}
              </span>
              <input
                type="number"
                value={gAmount}
                onChange={(e) => setGAmount(e.target.value)}
                placeholder="Amount"
                className="hps-input pl-9"
              />
            </div>
            <input
              type="tel"
              value={gPhone}
              onChange={(e) => setGPhone(e.target.value)}
              placeholder="Phone Number"
              className="hps-input"
            />
            <button onClick={payGateway} disabled={gBusy} className="hps-btn-primary w-full">
              {gBusy ? <Loader2 className="hps-spin h-5 w-5" /> : <Send className="h-5 w-5" />}
              Pay Now
            </button>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value, onCopy }: { label: string; value: string; onCopy: () => void }) {
  return (
    <button
      onClick={onCopy}
      className="flex w-full items-center justify-between rounded-xl border border-cyan-400/30 bg-slate-950/60 px-4 py-3 text-left transition-colors hover:bg-cyan-400/5"
    >
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
        <p className="text-sm font-bold text-cyan-300">{value}</p>
      </div>
      <Copy size={16} className="text-slate-500" />
    </button>
  );
}
