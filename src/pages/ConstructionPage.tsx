import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { printBrandedADCSDocument } from '../utils/documentBranding';
import { 
  Hammer, 
  Calculator, 
  Ruler, 
  CheckCircle2, 
  Layers, 
  Clock, 
  HardHat, 
  Compass, 
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Download,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const ConstructionPage: React.FC = () => {
  const { showToast, logAudit, submitApplication, addLead, language, services, openApplyModal, openQuantumAI } = useApp();

  // Calculator State
  const [builtUpArea, setBuiltUpArea] = useState(1500); // in sq.ft
  const [grade, setGrade] = useState<'Standard' | 'Premium' | 'Luxury'>('Premium');
  const [floors, setFloors] = useState<number>(2); // G+1
  const [clientName, setClientName] = useState('Anand Kumar');
  const [clientPhone, setClientPhone] = useState('9431012345');
  const [projectCity, setProjectCity] = useState('Patna');
  const [submittedQuote, setSubmittedQuote] = useState<{
    appId: string;
    totalCost: number;
    totalSqFt: number;
    grade: string;
    floors: number;
  } | null>(null);

  const ratePerSqFt = grade === 'Standard' ? 1650 : grade === 'Premium' ? 1950 : 2450;
  const totalSqFt = builtUpArea * floors;
  const totalCost = totalSqFt * ratePerSqFt;
  const estimatedMonths = Math.ceil(totalSqFt / 400);
  const steelTons = (totalSqFt * 0.004).toFixed(1);
  const cementBags = Math.round(totalSqFt * 0.45);

  const handleRequestQuote = () => {
    const cleanPhone = clientPhone.replace(/\D/g, '').slice(-10);
    if (!clientName.trim() || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      showToast('Invalid Contact Details', 'Please enter client name and a valid 10-digit Indian mobile number.', 'error');
      return;
    }

    const appId = submitApplication({
      serviceId: 'srv-construction-boq',
      serviceName: `Turnkey Construction BOQ (${grade} • ${totalSqFt} sq.ft)`,
      category: 'construction',
      applicantName: clientName.trim(),
      applicantPhone: `+91 ${cleanPhone}`,
      city: projectCity.trim() || 'Patna',
      feePaid: 0,
      documentsUploaded: ['BOQ_Specification_Estimate.pdf'],
      notes: `Grade: ${grade} @ ₹${ratePerSqFt}/sq.ft, Floors: G+${floors - 1}, Est Budget: ₹${totalCost.toLocaleString('en-IN')}`,
    });

    addLead({
      name: clientName.trim(),
      company: `${grade} Turnkey Build (${projectCity})`,
      email: 'civil.desk@ds.akuldravin.com',
      phone: `+91 ${cleanPhone}`,
      serviceInterested: `${totalSqFt} sq.ft ${grade} Construction`,
      estimatedValue: totalCost,
      stage: 'Proposal',
      assignedExecutive: 'ADCS Structural & Architect Desk',
    });

    setSubmittedQuote({
      appId,
      totalCost,
      totalSqFt,
      grade,
      floors,
    });

    showToast('Turnkey Estimate Generated!', `BOQ ${appId} (₹${(totalCost / 100000).toFixed(2)} Lakhs) logged for Architect Survey.`, 'success');
    logAudit(`Construction BOQ Estimated (${appId}): ₹${totalCost}`, `Area: ${totalSqFt} sq.ft, Grade: ${grade}`);
    confetti({ particleCount: 80, spread: 60 });
  };

  const handleDownloadBoq = () => {
    if (!submittedQuote) return;
    printBrandedADCSDocument({
      title: 'Turnkey Architectural & Construction BOQ Estimate',
      documentType: 'BOQ COST ESTIMATE',
      documentNumber: submittedQuote.appId,
      issuedDate: new Date().toLocaleString('en-IN'),
      rows: [
        { label: 'Client Name & Phone', value: `${clientName} (${clientPhone})` },
        { label: 'Project Location', value: projectCity },
        { label: 'Specification & Finish', value: `${submittedQuote.grade} Finish (@ ₹${ratePerSqFt}/sq.ft)` },
        { label: 'Built-Up Dimensions', value: `${submittedQuote.totalSqFt.toLocaleString('en-IN')} sq.ft (${submittedQuote.floors} Floors)` },
        { label: 'Material Provisioning', value: `${steelTons} TMT Metric Tons • ${cementBags} Cement Bags` },
        { label: 'Target Execution Horizon', value: `~${estimatedMonths} Months` },
      ],
      amountSummary: {
        total: submittedQuote.totalCost,
        currency: '₹',
        paymentStatus: `INDICATIVE BOQ (${(submittedQuote.totalCost / 100000).toFixed(2)} LAKHS)`,
      },
      verificationUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://ds.akuldravin.com'}/track?id=${encodeURIComponent(submittedQuote.appId)}`,
    });
  };

  return (
    <div className="container-wide" style={{ padding: '2.5rem 1.5rem 4rem' }}>
      {/* 3D Glass Hero Banner */}
      <div className="glass-3d-shell" style={{
        padding: 'clamp(1.75rem, 3.5vw, 3rem) clamp(1.5rem, 3vw, 2.5rem)',
        color: '#FFFFFF',
        marginBottom: '2.5rem',
      }}>
        <img
          src="/banners/construction-boq.jpg"
          alt="Construction and Architectural Design"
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
            <Hammer size={14} />
            <span>CIVIL INFRASTRUCTURE &amp; 3D ARCHITECTURAL DESIGN</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.8rem)', fontWeight: 900, marginBottom: '0.75rem', color: '#FFFFFF' }}>
            {language === 'hi' ? 'भवन निर्माण एवं वास्तु डिज़ाइन' : 'Construction Super Platform'}
          </h1>
          <p style={{ fontSize: '1rem', color: '#CBD5E1', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            Turnkey residential &amp; commercial construction, 2D/3D architectural house plans, municipal sanction drawings, milestone QA inspections, and structural engineering.
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const svc = services.find((s) => s.category === 'construction') || services[0];
                if (svc) openApplyModal(svc);
              }}
              className="glass-3d-btn-gold"
            >
              <span>Apply for 2D/3D Plan &amp; Sanction</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => openQuantumAI(`Estimate material quantities, municipal sanction checklist, and structural milestones for a ${builtUpArea} sq.ft (${floors} floors, ${grade} grade) project in ${projectCity}.`)}
              className="glass-3d-btn-primary"
            >
              <Sparkles size={15} />
              <span>Ask Architect AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* INTERACTIVE TURNKEY BOQ COST ESTIMATOR (Section 19) */}
      <div className="glass-3d-card" style={{
        padding: 'clamp(1.25rem, 3vw, 2.5rem)',
        marginBottom: '3.5rem',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-gold">INTERACTIVE COST ENGINE</span>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#061A36', marginTop: '0.4rem' }}>
            Instant Turnkey Construction & BOQ Estimator
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748B' }}>
            Calculate accurate material requirements, total budget, and construction timelines.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1.1fr 0.9fr',
          gap: '2.5rem',
          alignItems: 'center',
        }} className="hero-grid">
          {/* Inputs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Client Full Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Client Name"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Mobile Number *</label>
                <input
                  type="text"
                  className="form-input"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="10-digit Mobile"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Project City</label>
                <input
                  type="text"
                  className="form-input"
                  value={projectCity}
                  onChange={(e) => setProjectCity(e.target.value)}
                  placeholder="City"
                />
              </div>
            </div>

            <div>
              <label className="form-label">
                Plot Ground Floor Built-up Area: <strong>{builtUpArea} sq.ft</strong>
              </label>
              <input
                type="range"
                min="500"
                max="5000"
                step="50"
                value={builtUpArea}
                onChange={(e) => setBuiltUpArea(Number(e.target.value))}
                style={{ width: '100%', accentColor: '#075ACB' }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B' }}>
                <span>500 sq.ft</span>
                <span>2,500 sq.ft</span>
                <span>5,000 sq.ft</span>
              </div>
            </div>

            <div>
              <label className="form-label">Number of Floors (Storeys)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
                {[
                  { count: 1, label: 'G (Ground)' },
                  { count: 2, label: 'G + 1 (2 Floors)' },
                  { count: 3, label: 'G + 2 (3 Floors)' },
                  { count: 4, label: 'G + 3 (4 Floors)' },
                ].map(f => (
                  <button
                    key={f.count}
                    onClick={() => setFloors(f.count)}
                    style={{
                      padding: '0.65rem 0.4rem',
                      borderRadius: '10px',
                      border: floors === f.count ? '2px solid #075ACB' : '1px solid #E2E8F0',
                      background: floors === f.count ? '#EFF6FF' : '#FFFFFF',
                      color: floors === f.count ? '#075ACB' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="form-label">Material &amp; Finishing Specification Grade</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                {[
                  { grade: 'Standard', rate: '₹1,650/sq.ft', desc: 'Ultratech/ACC, Tata Tiscon, Kajaria standard' },
                  { grade: 'Premium', rate: '₹1,950/sq.ft', desc: 'Granite flooring, Jaquar bath, Teak doors' },
                  { grade: 'Luxury', rate: '₹2,450/sq.ft', desc: 'Italian marble, Kohler smart fittings, False ceiling' },
                ].map(g => (
                  <button
                    key={g.grade}
                    onClick={() => setGrade(g.grade as any)}
                    style={{
                      padding: '0.85rem 0.65rem',
                      borderRadius: '12px',
                      border: grade === g.grade ? '2px solid #075ACB' : '1px solid #E2E8F0',
                      background: grade === g.grade ? '#EFF6FF' : '#FFFFFF',
                      textAlign: 'left',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.92rem', color: grade === g.grade ? '#075ACB' : '#061A36' }}>
                      {g.grade}
                    </div>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#D97706' }}>{g.rate}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '0.25rem' }}>{g.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Results Box */}
          <div className="glass-3d-shell" style={{
            padding: 'clamp(1.25rem, 2.5vw, 2rem)',
            color: '#FFFFFF',
          }}>
            <div style={{ fontSize: '0.78rem', color: '#F59E0B', fontWeight: 700, textTransform: 'uppercase' }}>
              TOTAL ESTIMATED PROJECT COST:
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#FFFFFF', margin: '0.2rem 0 1.25rem' }}>
              ₹{(totalCost / 100000).toFixed(2)} Lakhs
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: '1rem',
              padding: '1rem 0',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '1.5rem',
              fontSize: '0.82rem',
            }}>
              <div>
                <div style={{ color: '#94A3B8' }}>Total Built-up:</div>
                <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{totalSqFt.toLocaleString()} sq.ft</div>
              </div>
              <div>
                <div style={{ color: '#94A3B8' }}>Completion Timeline:</div>
                <div style={{ fontWeight: 700, color: '#F59E0B' }}>~ {estimatedMonths} Months</div>
              </div>
              <div>
                <div style={{ color: '#94A3B8' }}>Estimated Steel:</div>
                <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{steelTons} TMT Tons</div>
              </div>
              <div>
                <div style={{ color: '#94A3B8' }}>Estimated Cement:</div>
                <div style={{ fontWeight: 700, color: '#FFFFFF' }}>{cementBags} Bags</div>
              </div>
            </div>

            <button
              onClick={handleRequestQuote}
              className="btn-gold btn-lg"
              style={{ width: '100%', fontWeight: 800 }}
            >
              <span>Book Architect Site Survey</span>
              <ArrowRight size={16} />
            </button>

            {submittedQuote && (
              <div style={{
                marginTop: '1rem',
                padding: '0.9rem 1rem',
                borderRadius: '12px',
                background: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid #10B981',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                flexWrap: 'wrap',
              }}>
                <div style={{ fontSize: '0.78rem' }}>
                  <div style={{ fontWeight: 800, color: '#34D399' }}>BOQ SAVED • {submittedQuote.appId}</div>
                  <div style={{ color: '#E2E8F0' }}>Survey scheduled & CRM lead synced</div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button onClick={handleDownloadBoq} className="btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Download size={13} />
                    <span>BOQ</span>
                  </button>
                  <Link to={`/track?id=${encodeURIComponent(submittedQuote.appId)}`} className="btn-gold btn-sm" style={{ textDecoration: 'none', fontWeight: 700 }}>
                    Track
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MILESTONE INSPECTION LIFECYCLE */}
      <div className="glass-3d-card" style={{
        padding: 'clamp(1.25rem, 2.5vw, 2.5rem)',
      }}>
        <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#061A36', marginBottom: '1.5rem', textAlign: 'center' }}>
          Milestone Escrow &amp; Quality Assurance Workflow
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
          {[
            { step: '01', title: 'Architectural 3D Plan', pct: '10%' },
            { step: '02', title: 'Excavation & Plinth Beam', pct: '20%' },
            { step: '03', title: 'RCC Structural Slabs', pct: '25%' },
            { step: '04', title: 'Brickwork & Electrical', pct: '20%' },
            { step: '05', title: 'Plaster, Flooring & Paint', pct: '15%' },
            { step: '06', title: 'Final QA & Handover', pct: '10%' },
          ].map(m => (
            <div key={m.step} className="glass-3d-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#075ACB', marginBottom: '0.25rem' }}>{m.step}</div>
              <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#061A36' }}>{m.title}</div>
              <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 700, marginTop: '0.2rem' }}>Milestone Payout: {m.pct}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Authorized Municipal Plan Approval & Building Code Portals */}
      <div className="glass-3d-card" style={{
        marginTop: '2.5rem',
        padding: '1.5rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        <div>
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#075ACB', textTransform: 'uppercase' }}>
            AUTHORIZED MUNICIPAL SANCTION, BIS BUILDING CODE & RERA PORTALS
          </div>
          <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.2rem' }}>
            Verify National Building Code standards, RERA developer compliance, and MoHUA urban housing guidelines.
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {[
            { label: 'MoHUA Urban Portal', url: 'https://mohua.gov.in/' },
            { label: 'BIS Standards Portal', url: 'https://www.bis.gov.in/' },
            { label: 'Bihar RERA Desk', url: 'https://rera.bihar.gov.in/' },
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
