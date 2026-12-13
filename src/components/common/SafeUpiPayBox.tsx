import React, { useState } from 'react';
import { Check, Copy, Maximize2, Phone, QrCode, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ScannableQRImage } from './ScannableQRImage';

interface SafeUpiPayBoxProps {
  amount: number;
  note?: string;
  compact?: boolean;
  darkSurface?: boolean;
}

/**
 * NPCI-Resilient 3D Glass UPI Payment Box.
 * PhonePe & Paytm block dynamic `?am=` UPI intents on personal P2P handles (`@ptaxis`).
 * Defaults safely to the Official Verified Paytm QR Standee + Copy Mobile / Copy VPA,
 * while also offering Dynamic Amount QR when a Business Merchant VPA is configured.
 */
export const SafeUpiPayBox: React.FC<SafeUpiPayBoxProps> = ({
  amount,
  note = 'ADCS Payment',
  compact = false,
  darkSurface = true,
}) => {
  const { qrShopConfig, language, showToast } = useApp();
  const isHi = language === 'hi';

  const vpa = (qrShopConfig.upiVpa || 'vikashaaryan@ptaxis').trim();
  const merchantName = (qrShopConfig.upiMerchantName || 'Vikash Kumar').trim();
  const rawPhone = (qrShopConfig.phone || '+91 92882 71791').trim();
  const cleanDigitsPhone = rawPhone.replace(/\D/g, '').slice(-10);

  const isMerchantHandle = /paytmqr|bharatpe|okbiz|yespay|icici|hdfc|sbin|razorpay|cashfree|pine/i.test(vpa);
  const [mode, setMode] = useState<'standee' | 'mobile_vpa' | 'dynamic_qr'>(isMerchantHandle ? 'dynamic_qr' : 'standee');
  const [copiedKey, setCopiedKey] = useState<'vpa' | 'phone' | 'amount' | null>(null);
  const [zoomStandee, setZoomStandee] = useState(false);

  // Use purpose=00&mode=02 format without unsafe characters when generating dynamic merchant QR
  const dynamicUpiUri = `upi://pay?pa=${encodeURIComponent(vpa)}&pn=${encodeURIComponent(merchantName)}&am=${Math.max(1, amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note.replace(/[^a-zA-Z0-9 -]/g, '').slice(0, 28) || 'ADCS')}`;

  const copyVal = (text: string, key: 'vpa' | 'phone' | 'amount', label: string) => {
    try {
      navigator.clipboard?.writeText(text);
    } catch {}
    setCopiedKey(key);
    showToast(isHi ? 'कॉपी हो गया' : 'Copied', `${label}: ${text}`, 'success');
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div
      className={darkSurface ? 'glass-3d-panel' : ''}
      style={{
        padding: compact ? '0.85rem' : '1.05rem',
        borderRadius: '16px',
        textAlign: 'center',
        background: darkSurface
          ? 'linear-gradient(145deg, rgba(6, 26, 54, 0.9), rgba(7, 90, 203, 0.28))'
          : '#F8FAFC',
        border: darkSurface ? '1.5px solid rgba(0, 186, 242, 0.45)' : '1.5px solid #BFDBFE',
        color: darkSurface ? '#FFFFFF' : '#061A36',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      {/* Safe Mode Selector Tabs */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
        <button
          type="button"
          onClick={() => setMode('standee')}
          style={{
            padding: '0.3rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.71rem',
            fontWeight: 800,
            cursor: 'pointer',
            border: mode === 'standee' ? '1.5px solid #00BAF2' : '1px solid rgba(148,163,184,0.35)',
            background: mode === 'standee' ? '#00BAF2' : darkSurface ? 'rgba(255,255,255,0.1)' : '#FFFFFF',
            color: mode === 'standee' ? '#031126' : darkSurface ? '#E2E8F0' : '#334155',
          }}
        >
          ✓ Official Standee QR
        </button>
        <button
          type="button"
          onClick={() => setMode('mobile_vpa')}
          style={{
            padding: '0.3rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.71rem',
            fontWeight: 800,
            cursor: 'pointer',
            border: mode === 'mobile_vpa' ? '1.5px solid #F3D477' : '1px solid rgba(148,163,184,0.35)',
            background: mode === 'mobile_vpa' ? '#F3D477' : darkSurface ? 'rgba(255,255,255,0.1)' : '#FFFFFF',
            color: mode === 'mobile_vpa' ? '#031126' : darkSurface ? '#E2E8F0' : '#334155',
          }}
        >
          Mobile / UPI ID Pay
        </button>
        <button
          type="button"
          onClick={() => setMode('dynamic_qr')}
          style={{
            padding: '0.3rem 0.65rem',
            borderRadius: '999px',
            fontSize: '0.71rem',
            fontWeight: 800,
            cursor: 'pointer',
            border: mode === 'dynamic_qr' ? '1.5px solid #38BDF8' : '1px solid rgba(148,163,184,0.35)',
            background: mode === 'dynamic_qr' ? '#38BDF8' : darkSurface ? 'rgba(255,255,255,0.1)' : '#FFFFFF',
            color: mode === 'dynamic_qr' ? '#031126' : darkSurface ? '#E2E8F0' : '#334155',
          }}
        >
          ₹{amount} Dynamic QR
        </button>
      </div>

      {/* Mode 1: Official Verified Paytm Standee QR (Zero PhonePe/Paytm Risk Policy Block!) */}
      {mode === 'standee' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.55rem' }}>
          <div
            onClick={() => setZoomStandee(true)}
            title={isHi ? 'ज़ूम करके देखें' : 'Tap to zoom Standee QR'}
            style={{
              position: 'relative',
              display: 'inline-block',
              background: '#FFFFFF',
              padding: '0.45rem',
              borderRadius: '14px',
              border: '2.5px solid #00BAF2',
              boxShadow: '0 8px 22px rgba(0, 186, 242, 0.25)',
              cursor: 'pointer',
            }}
          >
            <img
              src="/paytm-qr-vikash.jpg"
              alt={`Paytm Verified Standee QR — ${merchantName}`}
              style={{
                maxHeight: compact ? '155px' : '215px',
                width: 'auto',
                maxWidth: '100%',
                borderRadius: '10px',
                display: 'block',
                objectFit: 'contain',
              }}
            />
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                marginTop: '4px',
                fontSize: '0.68rem',
                fontWeight: 800,
                color: '#0369A1',
              }}
            >
              <Maximize2 size={11} /> {isHi ? 'बड़ा QR देखें • Paytm/PhonePe/GPay स्कैन' : 'Zoom QR • Safe Scan on All UPI Apps'}
            </span>
          </div>

          <div
            style={{
              background: 'rgba(16, 185, 129, 0.16)',
              border: '1px solid rgba(52, 211, 153, 0.45)',
              color: darkSurface ? '#A7F3D0' : '#065F46',
              borderRadius: '10px',
              padding: '0.42rem 0.7rem',
              fontSize: '0.73rem',
              fontWeight: 800,
              maxWidth: '100%',
            }}
          >
            <ShieldCheck size={13} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            {isHi
              ? `Paytm / PhonePe / GPay से ऊपर का QR स्कैन करें और ₹${amount} भेजें (Zero Decline)`
              : `Scan standee in Paytm / PhonePe / GPay & enter ₹${amount} (Bypasses P2P intent block)`}
          </div>
        </div>
      )}

      {/* Mode 2: Pay via Verified Mobile Number or UPI ID (Suggested by PhonePe & Paytm) */}
      {mode === 'mobile_vpa' && (
        <div
          style={{
            background: darkSurface ? 'rgba(255,255,255,0.08)' : '#FFFFFF',
            borderRadius: '12px',
            padding: '0.85rem',
            border: '1px solid rgba(243, 212, 119, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.55rem',
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: '0.76rem', fontWeight: 800, color: darkSurface ? '#F3D477' : '#061A36' }}>
            {isHi
              ? `PhonePe / Paytm में "Pay to Mobile Number" या "Pay to UPI ID" चुनकर ₹${amount} भेजें:`
              : `In PhonePe / Paytm, choose "Pay to Mobile Number" or "UPI ID" and send ₹${amount}:`}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', background: darkSurface ? 'rgba(3,17,38,0.65)' : '#F1F5F9', padding: '0.45rem 0.7rem', borderRadius: '8px' }}>
            <div>
              <div style={{ fontSize: '0.66rem', color: darkSurface ? '#94A3B8' : '#64748B' }}>Verified Mobile No.</div>
              <div style={{ fontWeight: 900, fontSize: '0.86rem' }}>{cleanDigitsPhone || rawPhone}</div>
            </div>
            <button
              type="button"
              onClick={() => copyVal(cleanDigitsPhone || rawPhone, 'phone', 'Mobile Number')}
              style={{ padding: '0.32rem 0.65rem', borderRadius: '7px', background: '#075ACB', color: '#FFF', border: 'none', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedKey === 'phone' ? <Check size={12} /> : <Phone size={12} />}
              <span>{copiedKey === 'phone' ? 'Copied' : 'Copy No.'}</span>
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', background: darkSurface ? 'rgba(3,17,38,0.65)' : '#F1F5F9', padding: '0.45rem 0.7rem', borderRadius: '8px' }}>
            <div>
              <div style={{ fontSize: '0.66rem', color: darkSurface ? '#94A3B8' : '#64748B' }}>UPI ID ({merchantName})</div>
              <div style={{ fontWeight: 900, fontSize: '0.84rem' }}>{vpa}</div>
            </div>
            <button
              type="button"
              onClick={() => copyVal(vpa, 'vpa', 'UPI ID')}
              style={{ padding: '0.32rem 0.65rem', borderRadius: '7px', background: '#075ACB', color: '#FFF', border: 'none', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedKey === 'vpa' ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedKey === 'vpa' ? 'Copied' : 'Copy UPI'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Mode 3: Dynamic Merchant QR (Requires Business/Merchant VPA for auto-amount) */}
      {mode === 'dynamic_qr' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.45rem' }}>
          <ScannableQRImage
            value={dynamicUpiUri}
            size={compact ? 132 : 168}
            label={`Pay ₹${amount} to ${merchantName}`}
            caption={`UPI: ${vpa}`}
          />
          {!isMerchantHandle && (
            <div style={{ fontSize: '0.69rem', color: darkSurface ? '#FDE68A' : '#92400E', background: 'rgba(245, 158, 11, 0.16)', border: '1px solid rgba(245, 158, 11, 0.4)', padding: '0.35rem 0.6rem', borderRadius: '8px' }}>
              {isHi
                ? 'सूचना: Personal @ptaxis VPA पर PhonePe/Paytm Risk Alert आए तो ऊपर "Official Standee QR" या "Mobile / UPI ID" टैब चुनें।'
                : 'Note: Personal @ptaxis handles may show UPI Risk Alert on PhonePe/Paytm dynamic QR. Switch to "Official Standee QR" or "Mobile / UPI ID" tab.'}
            </div>
          )}
          {isMerchantHandle && (
            <a
              href={dynamicUpiUri}
              className="glass-3d-btn-primary"
              style={{ minHeight: '34px', padding: '0.38rem 0.85rem', fontSize: '0.75rem', textDecoration: 'none' }}
            >
              <Smartphone size={14} />
              <span>Open in UPI App (₹{amount})</span>
            </a>
          )}
        </div>
      )}

      {/* Bottom Copy Pills Always Available */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.45rem', flexWrap: 'wrap', marginTop: '0.65rem' }}>
        <button
          type="button"
          onClick={() => copyVal(vpa, 'vpa', 'UPI ID')}
          style={{
            padding: '0.34rem 0.72rem',
            borderRadius: '999px',
            background: darkSurface ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
            border: darkSurface ? '1px solid rgba(255,255,255,0.28)' : '1px solid #CBD5E1',
            color: darkSurface ? '#FFFFFF' : '#061A36',
            fontSize: '0.72rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            cursor: 'pointer',
          }}
        >
          {copiedKey === 'vpa' ? <Check size={12} color="#34D399" /> : <QrCode size={12} />}
          <span>{vpa}</span>
        </button>

        <button
          type="button"
          onClick={() => copyVal(cleanDigitsPhone || rawPhone, 'phone', 'Mobile')}
          style={{
            padding: '0.34rem 0.72rem',
            borderRadius: '999px',
            background: darkSurface ? 'rgba(255,255,255,0.12)' : '#E2E8F0',
            border: darkSurface ? '1px solid rgba(255,255,255,0.28)' : '1px solid #CBD5E1',
            color: darkSurface ? '#F3D477' : '#075ACB',
            fontSize: '0.72rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.3rem',
            cursor: 'pointer',
          }}
        >
          {copiedKey === 'phone' ? <Check size={12} color="#34D399" /> : <Phone size={12} />}
          <span>{cleanDigitsPhone || rawPhone}</span>
        </button>
      </div>

      {/* Fullscreen Zoom Modal for Official Standee */}
      {zoomStandee && (
        <div
          onClick={() => setZoomStandee(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'rgba(3, 17, 38, 0.88)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#FFFFFF',
              color: '#061A36',
              borderRadius: '22px',
              padding: '1.15rem',
              maxWidth: '400px',
              width: '100%',
              position: 'relative',
              border: '3px solid #00BAF2',
              textAlign: 'center',
            }}
          >
            <button
              type="button"
              onClick={() => setZoomStandee(false)}
              style={{ position: 'absolute', top: '10px', right: '10px', width: '30px', height: '30px', borderRadius: '50%', border: 'none', background: '#F1F5F9', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <X size={16} />
            </button>
            <div style={{ fontWeight: 900, fontSize: '0.9rem', color: '#0369A1', marginBottom: '0.5rem' }}>
              Scan & Pay Exactly ₹{amount}
            </div>
            <img src="/paytm-qr-vikash.jpg" alt="Full Standee QR" style={{ width: '100%', height: 'auto', borderRadius: '12px', display: 'block', marginBottom: '0.6rem' }} />
            <div style={{ fontSize: '0.78rem', fontWeight: 800 }}>
              {merchantName} • {vpa} • Mob: {cleanDigitsPhone || rawPhone}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
