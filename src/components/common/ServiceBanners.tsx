import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Layers,
  ChevronLeft,
  ChevronRight,
  Eye,
  FileText,
  CheckCircle2,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../store/AppContext';
import { ADCSLogo } from '../branding';
import { ServiceBannerItem } from '../../types';

interface ServiceBannersProps {
  sectorFilter?: string;
  mode?: 'carousel' | 'strip';
}

const getTemplatePreviewDetails = (banner: ServiceBannerItem, tag: string) => {
  const lower = tag.toLowerCase();
  if (lower.includes('receipt') || lower.includes('invoice') || lower.includes('slip')) {
    return {
      format: 'A4 GST Tax Invoice & UTR Ledger Slip',
      fields: ['ADCS App Token & Receipt No.', 'HSN/SAC 998311 Tax Breakdown', 'Statutory Govt Fee (0% Markup)', 'Verified UTR / RRN & QR Seal'],
      compliance: 'DPDP Act 2025 Audit Logged • SHA-256 Tamper-Evident',
    };
  }
  if (lower.includes('boq') || lower.includes('quote') || lower.includes('cctv')) {
    return {
      format: 'Itemized Engineering BOQ & Site Estimate',
      fields: ['Unit Area / Camera Channel Specs', 'Material & Hardware Grade Matrix', 'Labor, Cabling & NVR Configuration', '18% GST ITC & Milestone Schedule'],
      compliance: 'Engineer Reviewed • Downloadable Branded PDF',
    };
  }
  if (lower.includes('kundli') || lower.includes('guna') || lower.includes('cert')) {
    return {
      format: 'Branded ADCS PDF Certificate / Chart Dossier',
      fields: ['Verified Holder / Native Birth Coordinates', '12-Bhava / 36-Guna or Module Assessment', 'QR Verification Endpoint & Hash', 'Authorized Signatory & Seal'],
      compliance: 'Instant QR Verification on ds.akuldravin.com',
    };
  }
  if (lower.includes('photo') || lower.includes('pvc') || lower.includes('50kb')) {
    return {
      format: 'Print-Ready 300 DPI Sheet / Exam Upload Packet',
      fields: ['Exact Pixel & 20–50KB Compression Guard', 'CR80 Front/Back PVC Cut Guides', '4x6 / A4 8-Photo Grid Alignment', 'Zero-Retention Auto-Shred Privacy'],
      compliance: 'SSC / UPSC / UIDAI / HP & Epson Printer Ready',
    };
  }
  return {
    format: 'Guided Intake Form & Statutory Verification Checklist',
    fields: ['Applicant Identity & Verhoeff / PAN Check', 'OCR Document Pre-Fill & Resolution Check', 'Transparent Govt vs. Facilitation Fee Split', 'Live SLA Tracking & Digital Acknowledgement'],
    compliance: 'Zero-Bypass Direct Citizen Authentication',
  };
};

/**
 * Multi-Service Enterprise Campaign Banners for Homepage & Sector Pages.
 * True 3D Glassmorphism with /banners/*.jpg backdrop scrims & Template Preview Modal.
 */
export const ServiceBanners: React.FC<ServiceBannersProps> = ({
  sectorFilter,
  mode = 'carousel',
}) => {
  const { serviceBanners, services, language, openQuantumAI, openApplyModal } = useApp();
  const navigate = useNavigate();

  const matching = sectorFilter
    ? serviceBanners.filter((b) => b.sectorKey === sectorFilter || b.sectorKey === 'pricing')
    : serviceBanners;

  const list = matching.length > 0 ? matching : serviceBanners;
  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [previewBanner, setPreviewBanner] = useState<ServiceBannerItem | null>(null);
  const [selectedTagIdx, setSelectedTagIdx] = useState(0);

  useEffect(() => {
    if (mode !== 'carousel' || list.length <= 1 || previewBanner) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % list.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [mode, list.length, previewBanner]);

  useEffect(() => {
    if (!previewBanner) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewBanner(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewBanner]);

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const themeScrim = (variant: 'navy' | 'royal' | 'gold', hasImage: boolean) => {
    const a1 = hasImage ? 0.9 : 0.96;
    const a2 = hasImage ? 0.78 : 0.92;
    const a3 = hasImage ? 0.72 : 0.9;
    if (variant === 'royal') {
      return `linear-gradient(125deg, rgba(3, 17, 38, ${a1}) 0%, rgba(7, 90, 203, ${a2}) 58%, rgba(6, 26, 54, ${a3}) 100%)`;
    }
    if (variant === 'gold') {
      return `linear-gradient(125deg, rgba(3, 17, 38, ${a1}) 0%, rgba(6, 26, 54, ${a2}) 62%, rgba(92, 65, 6, ${a3}) 100%)`;
    }
    return `linear-gradient(125deg, rgba(3, 17, 38, ${a1}) 0%, rgba(6, 26, 54, ${a2}) 58%, rgba(11, 42, 87, ${a3}) 100%)`;
  };

  const openTemplateModal = (banner: ServiceBannerItem) => {
    setSelectedTagIdx(0);
    setPreviewBanner(banner);
  };

  const matchedServiceForPreview = previewBanner?.serviceId
    ? services.find((s) => s.id === previewBanner.serviceId || s.slug === previewBanner.serviceId)
    : undefined;

  const previewTags =
    previewBanner?.templateTags && previewBanner.templateTags.length > 0
      ? previewBanner.templateTags
      : ['Guided Intake Template', 'GST Tax Receipt', 'Compliance Checklist'];

  const activePreviewTag = previewTags[selectedTagIdx] || previewTags[0];
  const activeTemplateDetails = previewBanner
    ? getTemplatePreviewDetails(previewBanner, activePreviewTag)
    : null;

  const renderModal = () => {
    if (!previewBanner || !activeTemplateDetails) return null;
    const modalImgKey = `modal-${previewBanner.id}`;
    const showModalImg = Boolean(previewBanner.imageUrl && !brokenImages[modalImgKey]);

    return (
      <div
        onClick={() => setPreviewBanner(null)}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(3, 17, 38, 0.82)',
          backdropFilter: 'blur(10px)',
          WebkitBackdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99998,
          padding: '1rem',
        }}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="glass-3d-shell"
          style={{
            maxWidth: '640px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '1.75rem',
            color: '#FFFFFF',
            position: 'relative',
          }}
        >
          <button
            type="button"
            aria-label="Close template preview"
            onClick={() => setPreviewBanner(null)}
            style={{
              position: 'absolute',
              top: '1rem',
              right: '1rem',
              width: '34px',
              height: '34px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.14)',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 4,
            }}
          >
            <X size={16} />
          </button>

          {showModalImg && (
            <div
              style={{
                position: 'relative',
                height: '130px',
                borderRadius: '14px',
                overflow: 'hidden',
                marginBottom: '1.1rem',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              <img
                src={previewBanner.imageUrl}
                alt={previewBanner.title}
                onError={() => markImageBroken(modalImgKey)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(180deg, rgba(3,17,38,0.15) 0%, rgba(3,17,38,0.85) 100%)',
                }}
              />
              <div style={{ position: 'absolute', bottom: '0.65rem', left: '0.85rem', right: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#F3D477' }}>{previewBanner.badge}</span>
                <span style={{ fontSize: '0.7rem', color: '#E2E8F0' }}>TEMPLATE STUDIO PREVIEW</span>
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#F3D477', letterSpacing: '0.05em', marginBottom: '0.35rem' }}>
            {previewBanner.badge} • SERVICE TEMPLATE &amp; AUTO-APPLY
          </div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.4rem', paddingRight: '2rem' }}>
            {language === 'hi' ? previewBanner.titleHi : previewBanner.title}
          </h3>
          <p style={{ fontSize: '0.84rem', color: '#CBD5E1', lineHeight: 1.5, marginBottom: '1rem' }}>
            {language === 'hi' ? previewBanner.subtitleHi : previewBanner.subtitle}
          </p>

          {/* Template Tag Switcher */}
          <div className="adcs-scroll-tabs" style={{ marginBottom: '1rem' }}>
            {previewTags.map((tag, i) => {
              const active = i === selectedTagIdx;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTagIdx(i)}
                  style={{
                    padding: '0.42rem 0.85rem',
                    borderRadius: '999px',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                    background: active ? '#F3D477' : 'rgba(255,255,255,0.1)',
                    color: active ? '#061A36' : '#E2E8F0',
                    border: active ? '1px solid #F3D477' : '1px solid rgba(255,255,255,0.22)',
                  }}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          {/* Template Schema Card */}
          <div className="glass-3d-panel" style={{ padding: '1.1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 800, fontSize: '0.86rem', color: '#FFFFFF' }}>
                <FileText size={16} color="#00BAF2" />
                <span>{activePreviewTag}</span>
              </div>
              <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#7DD3FC' }}>{activeTemplateDetails.format}</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.55rem' }}>
              {activeTemplateDetails.fields.map((field) => (
                <div
                  key={field}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    padding: '0.5rem 0.65rem',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.06)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    fontSize: '0.78rem',
                    color: '#E2E8F0',
                  }}
                >
                  <CheckCircle2 size={14} color="#34D399" style={{ flexShrink: 0 }} />
                  <span>{field}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: '0.75rem', fontSize: '0.72rem', color: '#F3D477', fontWeight: 700 }}>
              ✓ {activeTemplateDetails.compliance}
            </div>
          </div>

          {/* Modal Action Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => {
                const title = previewBanner.title;
                setPreviewBanner(null);
                openQuantumAI(`Pre-fill & guide me through template "${activePreviewTag}" for: ${title}`);
              }}
              style={{
                padding: '0.6rem 1rem',
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#FFFFFF',
                fontWeight: 700,
                fontSize: '0.82rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Sparkles size={14} color="#F3D477" />
              <span>AI Auto-Fill Workflow</span>
            </button>

            {matchedServiceForPreview && (
              <button
                type="button"
                onClick={() => {
                  setPreviewBanner(null);
                  openApplyModal(matchedServiceForPreview);
                }}
                className="glass-3d-btn-primary"
                style={{ minHeight: '40px', padding: '0.55rem 1.1rem', fontSize: '0.84rem' }}
              >
                <Zap size={14} />
                <span>Auto-Apply Now</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const route = previewBanner.targetRoute;
                setPreviewBanner(null);
                navigate(route);
              }}
              className="glass-3d-btn-gold"
              style={{ minHeight: '40px', padding: '0.55rem 1.15rem', fontSize: '0.84rem' }}
            >
              <span>{previewBanner.ctaLabel}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (mode === 'strip') {
    return (
      <>
        <div
          style={{
            margin: '0 0 1.75rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '1.1rem',
          }}
        >
          {list.slice(0, 3).map((b) => {
            const imgKey = `strip-${b.id}`;
            const hasImage = Boolean(b.imageUrl && !brokenImages[imgKey]);
            return (
              <div
                key={b.id}
                className="glass-3d-shell glass-3d-interactive"
                style={{
                  color: '#FFFFFF',
                  borderRadius: '18px',
                  padding: '1.25rem 1.35rem',
                  border: '1.5px solid rgba(214, 161, 43, 0.36)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.85rem',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.24s ease',
                }}
              >
                {hasImage && (
                  <img
                    src={b.imageUrl}
                    alt=""
                    aria-hidden="true"
                    onError={() => markImageBroken(imgKey)}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      opacity: 0.36,
                      zIndex: 0,
                      pointerEvents: 'none',
                    }}
                  />
                )}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: themeScrim(b.themeVariant, hasImage),
                    zIndex: 1,
                    pointerEvents: 'none',
                  }}
                />

                <div style={{ position: 'relative', zIndex: 2 }}>
                  <span
                    className="glass-3d-panel"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      color: '#F3D477',
                      padding: '0.22rem 0.65rem',
                      borderRadius: '999px',
                      marginBottom: '0.5rem',
                    }}
                  >
                    <Layers size={11} />
                    {b.badge}
                  </span>
                  <h3 style={{ fontSize: '1.02rem', fontWeight: 800, color: '#FFFFFF', marginBottom: '0.35rem' }}>
                    {language === 'hi' ? b.titleHi : b.title}
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: '#E2E8F0', lineHeight: 1.5, margin: 0 }}>
                    {language === 'hi' ? b.subtitleHi : b.subtitle}
                  </p>

                  {b.templateTags && b.templateTags.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginTop: '0.7rem' }}>
                      {b.templateTags.map((tag) => (
                        <span
                          key={tag}
                          style={{
                            fontSize: '0.67rem',
                            fontWeight: 700,
                            color: '#BAE6FD',
                            background: 'rgba(0, 186, 242, 0.16)',
                            border: '1px solid rgba(125, 211, 252, 0.3)',
                            padding: '0.16rem 0.5rem',
                            borderRadius: '999px',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Link
                    to={b.targetRoute}
                    className="glass-3d-btn-gold"
                    style={{
                      minHeight: '34px',
                      padding: '0.4rem 0.85rem',
                      borderRadius: '10px',
                      fontSize: '0.76rem',
                      textDecoration: 'none',
                    }}
                  >
                    <span>{b.ctaLabel}</span>
                    <ArrowRight size={13} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => openTemplateModal(b)}
                    className="glass-3d-panel"
                    style={{
                      padding: '0.4rem 0.72rem',
                      borderRadius: '10px',
                      color: '#FFFFFF',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
                    <Eye size={12} color="#7DD3FC" />
                    <span>View Template</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuantumAI(`Explain workflow & pricing for: ${b.title}`)}
                    style={{
                      padding: '0.4rem 0.7rem',
                      borderRadius: '10px',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#FFFFFF',
                      border: '1px solid rgba(255,255,255,0.22)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.3rem',
                    }}
                  >
                    <Sparkles size={12} color="#F3D477" />
                    <span>Ask AI</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {renderModal()}
      </>
    );
  }

  const current = list[activeIndex % list.length];
  const heroImgKey = `hero-${current.id}`;
  const hasHeroImage = Boolean(current.imageUrl && !brokenImages[heroImgKey]);

  return (
    <>
      <section className="container-wide">
        <div
          className="glass-3d-shell"
          style={{
            color: '#FFFFFF',
            borderRadius: '22px',
            padding: '1.85rem 2rem',
            border: '1.5px solid rgba(214, 161, 43, 0.42)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {hasHeroImage && (
            <img
              src={current.imageUrl}
              alt=""
              aria-hidden="true"
              onError={() => markImageBroken(heroImgKey)}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.34,
                zIndex: 0,
                pointerEvents: 'none',
              }}
            />
          )}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              background: themeScrim(current.themeVariant, hasHeroImage),
              zIndex: 1,
              pointerEvents: 'none',
            }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.25rem',
            }}
          >
            <div style={{ flex: '1 1 320px', minWidth: 0 }}>
              <div
                className="glass-3d-panel"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  border: '1px solid rgba(243, 212, 119, 0.45)',
                  padding: '0.28rem 0.78rem',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#F3D477',
                  marginBottom: '0.65rem',
                }}
              >
                <ShieldCheck size={13} />
                <span>{current.badge} • ADCS MULTI-SERVICE CAMPAIGN</span>
              </div>
              <h2 style={{ fontSize: 'clamp(1.25rem, 2.3vw, 1.85rem)', fontWeight: 900, color: '#FFFFFF', marginBottom: '0.45rem' }}>
                {language === 'hi' ? current.titleHi : current.title}
              </h2>
              <p style={{ fontSize: '0.9rem', color: '#E2E8F0', lineHeight: 1.6, maxWidth: '720px' }}>
                {language === 'hi' ? current.subtitleHi : current.subtitle}
              </p>

              {current.templateTags && current.templateTags.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginTop: '0.75rem' }}>
                  {current.templateTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        const idx = current.templateTags?.indexOf(tag) ?? 0;
                        setSelectedTagIdx(Math.max(0, idx));
                        setPreviewBanner(current);
                      }}
                      className="glass-3d-panel"
                      style={{
                        padding: '0.24rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#BAE6FD',
                        border: '1px solid rgba(125, 211, 252, 0.35)',
                      }}
                    >
                      📄 {tag}
                    </button>
                  ))}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: '1.05rem' }}>
                <button
                  type="button"
                  onClick={() => navigate(current.targetRoute)}
                  className="glass-3d-btn-gold"
                  style={{ fontWeight: 800 }}
                >
                  <span>{current.ctaLabel}</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => openTemplateModal(current)}
                  className="glass-3d-btn-primary"
                >
                  <Eye size={14} />
                  <span>View Template / Auto-Apply</span>
                </button>
                <button
                  type="button"
                  onClick={() => openQuantumAI(`Guide me on ${current.title} with UTR payment steps.`)}
                  className="glass-3d-panel"
                  style={{
                    padding: '0.65rem 1.05rem',
                    borderRadius: '14px',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <Sparkles size={14} color="#F3D477" />
                  <span>AI Workflow Guide</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.75rem' }}>
              {hasHeroImage ? (
                <div
                  className="glass-3d-panel"
                  style={{
                    width: '210px',
                    height: '112px',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    position: 'relative',
                    border: '1.5px solid rgba(243, 212, 119, 0.45)',
                  }}
                >
                  <img
                    src={current.imageUrl}
                    alt={current.title}
                    onError={() => markImageBroken(heroImgKey)}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, transparent 35%, rgba(3, 17, 38, 0.85) 100%)',
                    }}
                  />
                  <div style={{ position: 'absolute', bottom: '0.45rem', left: '0.6rem', right: '0.6rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#F3D477' }}>{current.badge}</span>
                    <ADCSLogo variant="compact" theme="dark" height={24} decorative />
                  </div>
                </div>
              ) : (
                <ADCSLogo variant="compact" theme="dark" height={72} decorative />
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <button
                  type="button"
                  aria-label="Previous service banner"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + list.length) % list.length)}
                  className="glass-3d-panel"
                  style={{ width: '36px', height: '36px', borderRadius: '10px', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <ChevronLeft size={16} />
                </button>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#F3D477', minWidth: '42px', textAlign: 'center' }}>
                  {(activeIndex % list.length) + 1} / {list.length}
                </span>
                <button
                  type="button"
                  aria-label="Next service banner"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % list.length)}
                  className="glass-3d-panel"
                  style={{ width: '36px', height: '36px', borderRadius: '10px', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

          {/* Compact Banner Quick Switcher Pills */}
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '0.55rem',
              paddingTop: '0.85rem',
              borderTop: '1px solid rgba(255,255,255,0.16)',
            }}
          >
            {list.map((b, idx) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="glass-3d-panel"
                style={{
                  textAlign: 'left',
                  padding: '0.58rem 0.78rem',
                  borderRadius: '12px',
                  background: idx === activeIndex ? 'rgba(243, 212, 119, 0.2)' : 'rgba(255,255,255,0.06)',
                  border: idx === activeIndex ? '1.5px solid #F3D477' : '1px solid rgba(255,255,255,0.14)',
                  color: '#FFFFFF',
                  fontSize: '0.76rem',
                }}
              >
                <div style={{ fontWeight: 800, color: idx === activeIndex ? '#F3D477' : '#93C5FD', fontSize: '0.68rem' }}>
                  {b.badge}
                </div>
                <div style={{ fontWeight: 700, marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.ctaLabel}
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>
      {renderModal()}
    </>
  );
};
