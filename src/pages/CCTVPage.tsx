import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../store/AppContext';
import { apiClient } from '../services/apiClient';
import { printBrandedADCSDocument } from '../utils/documentBranding';
import { 
  ShieldCheck, 
  Video, 
  HardDrive, 
  Cable, 
  Wrench, 
  Smartphone, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles,
  ShoppingCart,
  Eye,
  Download
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const CCTVPage: React.FC = () => {
  const { addToCart, showToast, logAudit, submitApplication, addLead, language, services, openApplyModal, openQuantumAI } = useApp();

  // Configurator State
  const [cameraCount, setCameraCount] = useState<number>(4);
  const [cameraType, setCameraType] = useState<'2MP HD' | '4MP IP POE' | '4K AI Smart'>('4MP IP POE');
  const [storageDays, setStorageDays] = useState<number>(30); // in days
  const [includeAMC, setIncludeAMC] = useState<boolean>(true);
  const [siteContactName, setSiteContactName] = useState('Prakash Enterprises');
  const [siteContactPhone, setSiteContactPhone] = useState('9835012345');
  const [siteCity, setSiteCity] = useState('Patna');
  const [surveyPass, setSurveyPass] = useState<{ appId: string; totalEstimate: number } | null>(null);

  // Dynamic Pricing Calculation
  const cameraUnitPrice = cameraType === '2MP HD' ? 1200 : cameraType === '4MP IP POE' ? 2100 : 3800;
  const nvrPrice = cameraCount <= 4 ? 3200 : cameraCount <= 8 ? 5800 : 9500;
  const hddPrice = storageDays <= 15 ? 2400 : storageDays <= 30 ? 3800 : storageDays <= 60 ? 6200 : 10500;
  const cablingAndPsu = cameraCount * 350;
  const installationLabour = cameraCount * 450;
  const amcCost = includeAMC ? 1500 : 0;

  const totalEstimate = (cameraCount * cameraUnitPrice) + nvrPrice + hddPrice + cablingAndPsu + installationLabour + amcCost;

  const handleAddToCart = () => {
    addToCart({
      id: 'cctv-custom-' + Date.now(),
      title: `Smart CCTV Package (${cameraCount}x ${cameraType}, ${storageDays}-Day HDD)`,
      titleHi: `स्मार्ट सीसीटीवी पैकेज (${cameraCount} कैमरे)`,
      category: 'cctv',
      description: `Includes ${cameraCount} cameras, NVR, ${storageDays}-day recording, cabling, mobile view & installation.`,
      descriptionHi: 'कैमरा, रिकॉर्डर, हार्ड डिस्क, केबलिंग एवं मोबाइल ऐप सेटअप।',
      icon: 'ShieldCheck',
      basePrice: totalEstimate,
      timeline: '24 - 48 Hours',
      timelineHi: '24 से 48 घंटे',
      requiredDocs: ['Premises Installation Address'],
      requiredDocsHi: ['इंस्टॉलेशन का पता'],
      slug: 'cctv-custom-quote',
    });

    logAudit(`CCTV System Configured: ${cameraCount}x ${cameraType}`, `Estimate: ₹${totalEstimate}`);
    confetti({ particleCount: 70, spread: 60 });
  };

  const handleScheduleSiteSurvey = async () => {
    const cleanPhone = siteContactPhone.replace(/\D/g, '').slice(-10);
    if (!siteContactName.trim() || !/^[6-9]\d{9}$/.test(cleanPhone)) {
      showToast('Contact Details Required', 'Please enter site contact name and a valid 10-digit Indian mobile number.', 'error');
      return;
    }

    const appId = submitApplication({
      serviceId: 'srv-cctv-survey',
      serviceName: `CCTV Site Survey (${cameraCount}x ${cameraType}, ${storageDays}d HDD)`,
      category: 'cctv',
      applicantName: siteContactName.trim(),
      applicantPhone: `+91 ${cleanPhone}`,
      city: siteCity.trim() || 'Patna',
      feePaid: 0,
      documentsUploaded: ['CCTV_BOQ_Site_Survey.pdf'],
      notes: `Quote: ₹${totalEstimate.toLocaleString('en-IN')}, AMC Included: ${includeAMC ? 'Yes' : 'No'}`,
    });

    addLead({
      name: siteContactName.trim(),
      company: `CCTV Setup (${siteCity})`,
      email: 'security.desk@ds.akuldravin.com',
      phone: `+91 ${cleanPhone}`,
      serviceInterested: `${cameraCount}x ${cameraType} Surveillance Package`,
      estimatedValue: totalEstimate,
      stage: 'Proposal',
      assignedExecutive: 'Prakash Kumar Singh (CCTV Field Engineer)',
    });

    await apiClient.createSupportTicket({
      customerName: siteContactName.trim(),
      customerPhone: `+91 ${cleanPhone}`,
      serviceCategory: 'CCTV Installation',
      subject: `Site Survey ${appId}: ${cameraCount}x ${cameraType}`,
      priority: 'High',
      initialMessage: `City: ${siteCity}, Quote: ₹${totalEstimate}`,
    }).catch(() => ({}));

    setSurveyPass({ appId, totalEstimate });
    showToast('Site Survey Scheduled!', `Application ${appId} assigned to Field Engineer. Track in Technician Portal or /track.`, 'success');
    logAudit(`CCTV Site Survey Booked (${appId})`, `Package ${cameraCount}x ${cameraType} — ₹${totalEstimate}`);
    confetti({ particleCount: 50, spread: 60 });
  };

  const handleDownloadQuote = () => {
    const ref = surveyPass?.appId || `QT-${Date.now().toString().slice(-6)}`;
    printBrandedADCSDocument({
      title: 'Itemized ADCS CCTV & Physical Security Commercial Quotation',
      documentType: 'COMMERCIAL QUOTATION',
      documentNumber: ref,
      issuedDate: new Date().toLocaleString('en-IN'),
      rows: [
        { label: 'Client / Premise', value: `${siteContactName} (${siteContactPhone}) • ${siteCity}` },
        { label: 'Camera Array', value: `${cameraCount}x ${cameraType} @ ₹${cameraUnitPrice} = ₹${(cameraCount * cameraUnitPrice).toLocaleString('en-IN')}` },
        { label: 'NVR / DVR Recorder', value: `₹${nvrPrice.toLocaleString('en-IN')}` },
        { label: 'Surveillance Storage', value: `₹${hddPrice.toLocaleString('en-IN')} (${storageDays} Days Retention)` },
        { label: 'Cabling & Power SMPS', value: `₹${cablingAndPsu.toLocaleString('en-IN')}` },
        { label: 'Installation & 1-Yr AMC', value: `₹${installationLabour.toLocaleString('en-IN')} + AMC ₹${amcCost.toLocaleString('en-IN')}` },
      ],
      amountSummary: {
        total: totalEstimate,
        currency: '₹',
        paymentStatus: 'VALID FOR 15 DAYS',
      },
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
          src="/banners/cctv-security.jpg"
          alt="CCTV and Smart Security Systems"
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
            <ShieldCheck size={14} />
            <span>SURVEILLANCE, IP CAMERAS &amp; BIOMETRIC SECURITY</span>
          </div>

          <h1 style={{ fontSize: 'clamp(1.85rem, 3.5vw, 2.8rem)', fontWeight: 900, marginBottom: '0.75rem', color: '#FFFFFF' }}>
            {language === 'hi' ? 'स्मार्ट सीसीटीवी एवं सुरक्षा प्रणाली' : 'CCTV & Security Marketplace'}
          </h1>
          <p style={{ fontSize: '1rem', color: '#CBD5E1', maxWidth: '640px', lineHeight: 1.6, marginBottom: '1.25rem' }}>
            Custom IP &amp; HD camera setups, 24/7 night vision surveillance, NVR storage calculation, biometric attendance systems, and guaranteed annual maintenance (AMC).
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const svc = services.find((s) => s.category === 'cctv') || services[0];
                if (svc) openApplyModal(svc);
              }}
              className="glass-3d-btn-gold"
            >
              <span>Apply for CCTV / Biometric Setup</span>
              <ArrowRight size={15} />
            </button>
            <button
              type="button"
              onClick={() => openQuantumAI(`Recommend optimal camera placement, PoE switch, and HDD retention for ${cameraCount}x ${cameraType} cameras in ${siteCity}.`)}
              className="glass-3d-btn-primary"
            >
              <Sparkles size={15} />
              <span>Ask Security AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* DYNAMIC QUOTATION ENGINE (Section 20) */}
      <div className="glass-3d-card" style={{
        padding: 'clamp(1.25rem, 3vw, 2.5rem)',
        marginBottom: '3.5rem',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <span className="badge badge-gold">DYNAMIC QUOTATION BUILDER</span>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#061A36', marginTop: '0.4rem' }}>
            Build Your Custom Surveillance Package
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#64748B' }}>
            Instant price transparency for cameras, recording storage, cabling, and technician installation.
          </p>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 0.8fr',
          gap: '2.5rem',
          alignItems: 'center',
        }} className="hero-grid">
          {/* Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* 1. Camera Count */}
            <div>
              <label className="form-label">Number of Cameras Required</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
                {[2, 4, 8, 16].map(count => (
                  <button
                    key={count}
                    onClick={() => setCameraCount(count)}
                    style={{
                      padding: '0.75rem 0.5rem',
                      borderRadius: '10px',
                      border: cameraCount === count ? '2px solid #075ACB' : '1px solid #E2E8F0',
                      background: cameraCount === count ? '#EFF6FF' : '#FFFFFF',
                      color: cameraCount === count ? '#075ACB' : '#475569',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                    }}
                  >
                    {count} Cameras
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Camera Grade */}
            <div>
              <label className="form-label">Camera Sensor &amp; Resolution</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                {[
                  { type: '2MP HD', desc: 'Standard 1080p, IR 20m Night Vision' },
                  { type: '4MP IP POE', desc: 'Crisp 2K QHD, ColorVu Night Vision' },
                  { type: '4K AI Smart', desc: 'Ultra HD, Human/Vehicle Detection' },
                ].map(c => (
                  <button
                    key={c.type}
                    onClick={() => setCameraType(c.type as any)}
                    style={{
                      padding: '0.85rem 0.65rem',
                      borderRadius: '12px',
                      border: cameraType === c.type ? '2px solid #075ACB' : '1px solid #E2E8F0',
                      background: cameraType === c.type ? '#EFF6FF' : '#FFFFFF',
                      textAlign: 'left',
                      transition: 'all 0.15s',
                    }}
                  >
                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: cameraType === c.type ? '#075ACB' : '#061A36' }}>
                      {c.type}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '0.2rem' }}>{c.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Storage Days */}
            <div>
              <label className="form-label">Surveillance HDD Video Recording Retention</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
                {[
                  { days: 15, hdd: '500GB' },
                  { days: 30, hdd: '1TB' },
                  { days: 60, hdd: '2TB' },
                  { days: 120, hdd: '4TB' },
                ].map(s => (
                  <button
                    key={s.days}
                    onClick={() => setStorageDays(s.days)}
                    style={{
                      padding: '0.65rem 0.5rem',
                      borderRadius: '10px',
                      border: storageDays === s.days ? '2px solid #075ACB' : '1px solid #E2E8F0',
                      background: storageDays === s.days ? '#EFF6FF' : '#FFFFFF',
                      color: storageDays === s.days ? '#075ACB' : '#475569',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                    }}
                  >
                    <div>{s.days} Days</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748B' }}>({s.hdd} HDD)</div>
                  </button>
                ))}
              </div>
            </div>

            {/* 4. AMC Checkbox */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.75rem',
              padding: '0.85rem 1rem',
              borderRadius: '12px',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
            }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#061A36' }}>
                  Include 1-Year Comprehensive AMC
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  Quarterly camera lens cleaning, cabling check & priority 4-hour breakdown support.
                </div>
              </div>
              <input
                type="checkbox"
                checked={includeAMC}
                onChange={(e) => setIncludeAMC(e.target.checked)}
                style={{ width: '18px', height: '18px', accentColor: '#075ACB' }}
              />
            </div>

            {/* Site Survey Contact Inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Client / Shop Name *</label>
                <input
                  type="text"
                  className="form-input"
                  value={siteContactName}
                  onChange={(e) => setSiteContactName(e.target.value)}
                  placeholder="Business or Owner Name"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Mobile Number *</label>
                <input
                  type="text"
                  className="form-input"
                  value={siteContactPhone}
                  onChange={(e) => setSiteContactPhone(e.target.value)}
                  placeholder="10-digit Mobile"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  value={siteCity}
                  onChange={(e) => setSiteCity(e.target.value)}
                  placeholder="City"
                />
              </div>
            </div>
          </div>

          {/* Quotation Summary Card */}
          <div className="glass-3d-shell" style={{
            padding: 'clamp(1.25rem, 2.5vw, 2rem)',
            color: '#FFFFFF',
          }}>
            <div style={{ fontSize: '0.78rem', color: '#F59E0B', fontWeight: 700, textTransform: 'uppercase' }}>
              ITEMIZED DYNAMIC QUOTE:
            </div>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#FFFFFF', margin: '0.2rem 0 1.25rem' }}>
              ₹{totalEstimate.toLocaleString('en-IN')}
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.6rem',
              padding: '1rem 0',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              marginBottom: '1.5rem',
              fontSize: '0.82rem',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>{cameraCount}x {cameraType} Cameras:</span>
                <span style={{ fontWeight: 700 }}>₹{(cameraCount * cameraUnitPrice).toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>NVR / DVR System:</span>
                <span style={{ fontWeight: 700 }}>₹{nvrPrice.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>Surveillance HDD ({storageDays} Days):</span>
                <span style={{ fontWeight: 700 }}>₹{hddPrice.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>Cabling & Connectors:</span>
                <span style={{ fontWeight: 700 }}>₹{cablingAndPsu.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#94A3B8' }}>Certified Installation & Mobile App:</span>
                <span style={{ fontWeight: 700 }}>₹{installationLabour.toLocaleString('en-IN')}</span>
              </div>
              {includeAMC && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#F59E0B' }}>
                  <span>1-Year AMC Maintenance:</span>
                  <span style={{ fontWeight: 700 }}>₹{amcCost.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>

            <button
              onClick={handleAddToCart}
              className="btn-gold btn-lg"
              style={{ width: '100%', fontWeight: 800, gap: '0.5rem' }}
            >
              <ShoppingCart size={18} />
              <span>Add Package to Unified Cart</span>
            </button>

            <button
              onClick={handleScheduleSiteSurvey}
              style={{
                width: '100%',
                marginTop: '0.75rem',
                padding: '0.75rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.1)',
                color: '#38BDF8',
                border: '1px solid #38BDF8',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem'
              }}
            >
              <Wrench size={16} /> Schedule Site Survey & Dispatch Technician
            </button>

            <button
              onClick={handleDownloadQuote}
              style={{
                width: '100%',
                marginTop: '0.6rem',
                padding: '0.6rem',
                borderRadius: '10px',
                background: 'rgba(255, 255, 255, 0.06)',
                color: '#E2E8F0',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                fontWeight: 600,
                fontSize: '0.8rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.4rem'
              }}
            >
              <Download size={14} /> Print / Download Itemized Quote (PDF)
            </button>

            {surveyPass && (
              <div style={{
                marginTop: '0.85rem',
                padding: '0.75rem 0.9rem',
                borderRadius: '10px',
                background: 'rgba(16, 185, 129, 0.18)',
                border: '1px solid #10B981',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.78rem',
              }}>
                <div>
                  <div style={{ fontWeight: 800, color: '#34D399' }}>SURVEY LOGGED • {surveyPass.appId}</div>
                  <div style={{ color: '#CBD5E1' }}>Technician ticket queued</div>
                </div>
                <Link to={`/track?id=${encodeURIComponent(surveyPass.appId)}`} className="btn-gold btn-sm" style={{ textDecoration: 'none', fontWeight: 700 }}>
                  Track
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
