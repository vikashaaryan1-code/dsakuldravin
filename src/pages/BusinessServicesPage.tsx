import React, { useState } from 'react';
import { useApp } from '../store/AppContext';
import { ServiceCard } from '../components/cards/ServiceCard';
import { 
  Briefcase, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles,
  ExternalLink
} from 'lucide-react';

export const BusinessServicesPage: React.FC = () => {
  const { services, openApplyModal, openQuantumAI, language } = useApp();
  const [activeTab, setActiveTab] = useState<'all' | 'incorporation' | 'tax' | 'intellectual' | 'compliance'>('all');

  const businessServices = services.filter(s => s.category === 'business');
  const filteredBusinessServices = businessServices.filter((s) => {
    if (activeTab === 'all') return true;
    const text = `${s.slug} ${s.title} ${s.description}`.toLowerCase();
    if (activeTab === 'incorporation') return /pvt|llp|opc|udyam|msme|incorporation|company|startup/.test(text);
    if (activeTab === 'tax') return /gst|itr|tax|tds|accounting|audit/.test(text);
    if (activeTab === 'intellectual') return /trademark|copyright|patent|iso|dsc/.test(text);
    return /fssai|license|roc|compliance|shop|import|iec/.test(text);
  });

  const comparisonTiers = [
    {
      name: 'Sole Proprietorship',
      bestFor: 'Individual Traders & Small Shops',
      timeline: '2 - 3 Days',
      price: '₹1,499',
      features: ['MSME / Udyam Certificate', 'GST Registration', 'Current Bank Account Letter', 'Zero Annual ROC Filings'],
      slug: 'udyam-registration',
    },
    {
      name: 'Private Limited Company',
      bestFor: 'Startups & Scalable Ventures',
      timeline: '7 - 10 Days',
      price: '₹6,999',
      isPopular: true,
      features: ['2 Director DINs & Digital Signatures', 'Name Approval & MOA/AOA', 'PAN, TAN, EPFO & ESIC', 'Eligible for Angel / VC Funding'],
      slug: 'pvt-ltd-incorporation',
    },
    {
      name: 'Limited Liability Partnership (LLP)',
      bestFor: 'Professional Firms & Consultancies',
      timeline: '5 - 7 Days',
      price: '₹4,999',
      features: ['2 DPINs & Class 3 DSC', 'LLP Agreement Drafting', 'Limited Liability Protection', 'Lower ROC Compliance Burden'],
      slug: 'llp-incorporation',
    },
    {
      name: 'One Person Company (OPC)',
      bestFor: 'Solo Entrepreneurs wanting Pvt Ltd status',
      timeline: '7 - 10 Days',
      price: '₹5,999',
      features: ['1 Director + 1 Nominee', 'Separate Legal Entity', 'Corporate Identity Number', 'Seamless Conversion to Pvt Ltd'],
      slug: 'opc-incorporation',
    }
  ];

  return (
    <div className="container-wide" style={{ padding: '2.5rem 1.5rem 4rem' }}>
      {/* 3D Glass Hero Banner */}
      <div className="glass-3d-shell" style={{
        padding: 'clamp(1.75rem, 3.5vw, 3rem) clamp(1.5rem, 3vw, 2.5rem)',
        color: '#FFFFFF',
        marginBottom: '3rem',
      }}>
        <img
          src="/banners/business-gst.jpg"
          alt="Business Setup and Corporate Compliance"
          onError={(e) => { e.currentTarget.style.display = 'none'; }}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: 0.25, pointerEvents: 'none' }}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            background: 'rgba(245, 158, 11, 0.2)',
            border: '1px solid #F59E0B',
            borderRadius: '9999px',
            padding: '0.3rem 0.75rem',
            fontSize: '0.78rem',
            fontWeight: 700,
            color: '#F59E0B',
            marginBottom: '1rem',
          }}>
            <Briefcase size={14} />
            <span>CORPORATE COMPLIANCE &amp; LEGAL ACCELERATION</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.8rem)', fontWeight: 900, marginBottom: '0.75rem', color: '#FFFFFF' }}>
            {language === 'hi' ? 'कंपनी रजिस्ट्रेशन एवं बिज़नेस समाधान' : 'Business Setup & Compliance'}
          </h1>
          <p style={{ fontSize: '1rem', color: '#CBD5E1', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            End-to-end corporate registration (Pvt Ltd, LLP, OPC), GST registration &amp; monthly filings, MSME Udyam, Class 3 DSC, Trademark protection, and full-stack accounting.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const srv = businessServices[0] || services[0];
                if (srv) openApplyModal(srv);
              }}
              className="glass-3d-btn-gold"
            >
              <span>Start Business Registration</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => openQuantumAI('Recommend the right entity type (Proprietorship, LLP, OPC, or Pvt Ltd), GST, and MSME registrations for my business.')}
              className="glass-3d-btn-primary"
            >
              <Sparkles size={15} />
              <span>Ask Business AI Advisor</span>
            </button>
          </div>
        </div>
      </div>

      {/* COMPARISON TIERS (Section 12) */}
      <div style={{ marginBottom: '4rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <span className="badge badge-gold">INCORPORATION MATRIX</span>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#061A36', marginTop: '0.4rem' }}>
            Choose Your Business Entity Structure
          </h2>
          <p style={{ fontSize: '0.9rem', color: '#64748B', maxWidth: '580px', margin: '0.4rem auto 0' }}>
            Compare legal structures, compliance liabilities, and investor readiness.
          </p>
        </div>

        <div className="grid-4" style={{ gap: '1.25rem' }}>
          {comparisonTiers.map((tier, idx) => (
            <div
              key={idx}
              className="glass-3d-card"
              style={{
                padding: '1.75rem',
                border: tier.isPopular ? '2px solid #075ACB' : undefined,
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              {tier.isPopular && (
                <span className="badge badge-blue" style={{ position: 'absolute', top: '-12px', right: '1.5rem' }}>
                  Most Recommended
                </span>
              )}

              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#061A36', marginBottom: '0.25rem' }}>
                  {tier.name}
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginBottom: '1.25rem' }}>
                  {tier.bestFor}
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <div style={{ fontSize: '1.8rem', fontWeight: 900, color: '#061A36' }}>
                    {tier.price}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600 }}>
                    Timeline: {tier.timeline}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.5rem' }}>
                  {tier.features.map((feat, fIdx) => (
                    <div key={fIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', color: '#334155' }}>
                      <CheckCircle2 size={15} color="#059669" style={{ flexShrink: 0 }} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => {
                  const srv = services.find(s => s.slug === tier.slug) || services[0];
                  openApplyModal(srv);
                }}
                className={tier.isPopular ? 'btn-primary' : 'btn-secondary'}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <span>Incorporate Now</span>
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* ALL BUSINESS SERVICES CATALOG */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
          <div>
            <span className="badge badge-blue">ALL BUSINESS VERTICALS</span>
            <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#061A36', marginTop: '0.25rem' }}>
              Full-Stack Business Setup &amp; Filings
            </h2>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All Services' },
              { id: 'incorporation', label: 'Incorporation & MSME' },
              { id: 'tax', label: 'GST & Tax' },
              { id: 'intellectual', label: 'Trademark & IP' },
              { id: 'compliance', label: 'Licenses & ROC' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '10px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  background: activeTab === tab.id ? '#075ACB' : '#FFFFFF',
                  color: activeTab === tab.id ? '#FFFFFF' : '#475569',
                  border: activeTab === tab.id ? '1px solid #075ACB' : '1px solid #CBD5E1',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid-3" style={{ gap: '1.5rem' }}>
          {(filteredBusinessServices.length > 0 ? filteredBusinessServices : businessServices).map(service => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
      </div>

      {/* Authorized Statutory Corporate & Tax Registration Portals */}
      <div className="glass-3d-card" style={{
        marginTop: '3rem',
        padding: '1.5rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#075ACB', textTransform: 'uppercase' }}>
            AUTHORIZED CORPORATE, TAX & FOOD LICENSE PORTALS (MCA V3 / GSTN / FSSAI / UDYAM)
          </div>
          <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.2rem' }}>
            Direct official portal links for company name reservation (SPICe+), GSTIN search, FoSCoS food licensing, and Udyam certificate verification.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {[
            { label: 'MCA V3 Portal', url: 'https://www.mca.gov.in/' },
            { label: 'GST Portal (GSTN)', url: 'https://www.gst.gov.in/' },
            { label: 'FSSAI FoSCoS', url: 'https://foscos.fssai.gov.in/' },
            { label: 'Udyam MSME Registration', url: 'https://udyamregistration.gov.in/' },
          ].map(p => (
            <a
              key={p.label}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', textDecoration: 'none' }}
            >
              <span>{p.label}</span>
              <ExternalLink size={13} />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
