"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { captureAttribution, getAttribution, buildTrackedSourceUrl } from "@/lib/attribution";

function getDefaultTravelWindow() {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return {
    month: months[target.getMonth()],
    year: String(target.getFullYear()),
  };
}

const DESTINATION_OPTIONS = ["Vietnam", "Thailand", "Cambodia", "Multi-Country"] as const;
const GROUP_SIZE_OPTIONS = [
  { value: "2", label: "2 Golfers" },
  { value: "4", label: "4 Golfers" },
  { value: "8", label: "8 Golfers" },
  { value: "12", label: "12 Golfers" },
  { value: "16+", label: "16+ Group" },
] as const;

export default function QuoteForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showOptional, setShowOptional] = useState(false);
  const formStartedRef = useRef(false);

  const [configuredBrief, setConfiguredBrief] = useState<{
    packageSlug: string;
    title: string;
    destination: string;
    group: string;
    duration: string;
    estUsd: string;
    estAud: string;
  } | null>(null);
  const defaultTravel = getDefaultTravelWindow();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phonePrefix: '+61',
    phone: '',
    nationality: '',
    destination: 'Vietnam',
    groupSize: '4',
    travelMonth: defaultTravel.month,
    travelYear: defaultTravel.year,
    hotelTier: 'Luxury 5-Star',
    referralCode: '',
    message: '',
    privacy_consent: false,
    marketing_consent: false,
  });

  const [metadata, setMetadata] = useState({
    lead_source: '',
    landing_page: '',
    first_landing_page: '',
    device_type: '',
    browser: '',
    utm_source: '',
    utm_medium: '',
    utm_campaign: '',
    utm_content: '',
    ref: '',
  });

  const emitFormStart = (triggerField: string) => {
    if (formStartedRef.current || typeof window === 'undefined') return;
    formStartedRef.current = true;
    const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push({
      event: 'quote_form_start',
      form_type: 'quote_page',
      trigger_field: triggerField,
      destination: formData.destination,
      group_size: formData.groupSize,
      package_slug: configuredBrief?.packageSlug || undefined,
    });
  };

  useEffect(() => {
    const userAgent = navigator.userAgent;
    const isMobile = /iPhone|iPad|iPod|Android/i.test(userAgent);
    const attr = captureAttribution() || getAttribution();

    if (attr?.ref) {
      setFormData(prev => ({ ...prev, referralCode: prev.referralCode || attr.ref || '' }));
    }

    const queryParams = new URLSearchParams(window.location.search);
    const rawHash = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
    const hashParams = new URLSearchParams(rawHash);
    const readParam = (key: string) => queryParams.get(key) || hashParams.get(key) || '';

    const pkgSlug = readParam('package');
    const pkgTitle = readParam('title');
    const pkgDest = readParam('destination');
    const pkgGroup = readParam('group');
    const pkgDuration = readParam('duration');
    const pkgEstUsd = readParam('estUsd');
    const pkgEstAud = readParam('estAud');

    if (pkgTitle || pkgSlug) {
      setConfiguredBrief({
        packageSlug: pkgSlug,
        title: pkgTitle || pkgSlug,
        destination: pkgDest,
        group: pkgGroup,
        duration: pkgDuration,
        estUsd: pkgEstUsd,
        estAud: pkgEstAud,
      });

      const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({
        event: 'quote_brief_loaded',
        brief_type: pkgSlug ? 'package' : 'course_or_stay',
        package_slug: pkgSlug || undefined,
        venue_name: pkgTitle || pkgSlug,
        destination: pkgDest || undefined,
        group_size: pkgGroup || undefined,
        estimated_aud: pkgEstAud && !Number.isNaN(Number(pkgEstAud)) ? Number(pkgEstAud) : undefined,
      });

      const destLower = pkgDest.toLowerCase();
      const mappedDest = destLower.includes('thailand')
        ? 'Thailand'
        : destLower.includes('cambodia')
        ? 'Cambodia'
        : destLower.includes('multi')
        ? 'Multi-Country'
        : 'Vietnam';

      const grpLower = pkgGroup.toLowerCase();
      const mappedGroup = grpLower.includes('16')
        ? '16+'
        : grpLower.includes('12')
        ? '12'
        : grpLower.includes('8')
        ? '8'
        : grpLower.includes('couple') || grpLower.includes('2')
        ? '2'
        : '4';

      const usdFmt = pkgEstUsd && !Number.isNaN(Number(pkgEstUsd)) ? `$${Number(pkgEstUsd).toLocaleString()} USD` : '';
      const audFmt = pkgEstAud && !Number.isNaN(Number(pkgEstAud)) ? `approx. ~$${Number(pkgEstAud).toLocaleString()} AUD` : '';
      const priceNote = usdFmt && audFmt ? `${usdFmt} (${audFmt})` : usdFmt || audFmt;
      const briefPrefix = pkgSlug ? 'Configured Package' : 'Selected Course / Experience';
      const prefilledMsg = `${briefPrefix}: ${pkgTitle || pkgSlug}${pkgDuration ? ` • ${pkgDuration}` : ''}${pkgGroup ? ` • ${pkgGroup}` : ''}${priceNote ? ` — ${priceNote} per golfer est.` : ''}.`;

      setFormData(prev => ({
        ...prev,
        destination: mappedDest,
        groupSize: mappedGroup,
        message: prev.message || prefilledMsg,
      }));
    }

    setMetadata({
      lead_source: attr?.initial_referrer || document.referrer || 'Direct',
      landing_page: window.location.href,
      first_landing_page: attr?.first_landing_page || window.location.href,
      device_type: isMobile ? 'Mobile' : 'Desktop',
      browser: getBrowserName(userAgent),
      utm_source: attr?.utm_source || '',
      utm_medium: attr?.utm_medium || '',
      utm_campaign: attr?.utm_campaign || '',
      utm_content: attr?.utm_content || '',
      ref: attr?.ref || '',
    });
  }, []);

  const getBrowserName = (ua: string) => {
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Edge')) return 'Edge';
    return 'Other';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target as HTMLInputElement;
    emitFormStart(name);
    setErrorMsg("");
    const val = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));
  };

  const buildWhatsAppFallbackUrl = () => {
    const brief = [
      `Hi Marcus, I'd like a 2026/27 golf quote for ${formData.destination}`,
      `(${formData.groupSize} golfers, est. ${formData.travelMonth} ${formData.travelYear}).`,
      configuredBrief?.title ? `Interested in: ${configuredBrief.title}.` : '',
      formData.name ? `Name: ${formData.name}.` : '',
    ].filter(Boolean).join(' ');
    return `https://wa.me/84935601099?text=${encodeURIComponent(brief)}`;
  };

  const submitLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!formData.name.trim() || !formData.email.trim()) {
      setErrorMsg("Please enter your full name and email address so Marcus can send your proposal.");
      return;
    }
    if (!formData.privacy_consent) {
      setErrorMsg("Please tick the Privacy Policy box below to submit your enquiry.");
      return;
    }
    setIsSubmitting(true);

    let telemetryProfile = null;
    try {
      const raw = localStorage.getItem('ags_telemetry');
      if (raw) telemetryProfile = JSON.parse(raw);
    } catch { /* silent */ }

    const attr = getAttribution();
    const activeRef = (formData.referralCode || metadata.ref || '').trim().toUpperCase();
    const enrichedMetadata = {
      ...metadata,
      landing_page: buildTrackedSourceUrl(metadata.landing_page, attr, activeRef),
      ref: activeRef || undefined,
      utm_source: metadata.utm_source || undefined,
      utm_medium: metadata.utm_medium || undefined,
      utm_campaign: metadata.utm_campaign || undefined,
      utm_content: metadata.utm_content || undefined,
    };

    const payload = { ...formData, referralCode: activeRef || undefined, metadata: enrichedMetadata, telemetry: telemetryProfile };

    try {
      const response = await fetch('/api/leads/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        if (typeof window !== 'undefined') {
          const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
          if (w.dataLayer) {
            w.dataLayer.push({
              event: 'form_submission_enquiry',
              form_type: 'quote_page',
              destination: formData.destination,
              group_size: formData.groupSize,
              package_slug: configuredBrief?.packageSlug || undefined,
              venue_name: configuredBrief?.title || undefined,
              estimated_aud: configuredBrief?.estAud ? Number(configuredBrief.estAud) : undefined,
              referral_code: activeRef || undefined,
              utm_source: metadata.utm_source || undefined,
              utm_medium: metadata.utm_medium || undefined,
              utm_campaign: metadata.utm_campaign || undefined,
              utm_content: metadata.utm_content || undefined,
            });
          }
          // GTM tag 'GA4 generate_lead' fires on form_submission_enquiry above.
          // Do NOT also send a gtag generate_lead event here - leads would double count.
        }
        router.push('/thank-you/');
      } else {
        const errData = await response.json().catch(() => ({} as { error?: string }));
        const msg = errData.error || 'Unable to submit your request right now. Please try again or message Marcus directly on WhatsApp below.';
        setErrorMsg(msg);
        if (typeof window !== 'undefined') {
          const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
          w.dataLayer = w.dataLayer || [];
          w.dataLayer.push({
            event: 'quote_form_error',
            form_type: 'quote_page',
            http_status: response.status,
            destination: formData.destination,
          });
        }
      }
    } catch (error) {
      console.error(error);
      setErrorMsg('Network interruption while sending your proposal request. Please retry or tap WhatsApp Concierge below.');
      if (typeof window !== 'undefined') {
        const w = window as unknown as { dataLayer?: Array<Record<string, unknown>> };
        w.dataLayer = w.dataLayer || [];
        w.dataLayer.push({
          event: 'quote_form_error',
          form_type: 'quote_page',
          http_status: 0,
          destination: formData.destination,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const labelStyle = {
    display: 'block',
    marginBottom: '0.45rem',
    fontWeight: 600,
    color: '#D4AF37',
    fontSize: '0.78rem',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.09em',
  };

  const inputStyle = {
    width: '100%',
    height: '3.15rem',
    padding: '0 1rem',
    borderRadius: '8px',
    border: '1px solid rgba(212, 175, 55, 0.25)',
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    color: 'white',
    fontSize: '0.96rem',
    outline: 'none',
    transition: 'border-color 0.2s ease',
    appearance: 'none' as const,
  };

  return (
    <>
      <Navbar />

      <section
        className="section"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'flex-start',
          paddingTop: 'clamp(4.6rem, 7vw, 6.25rem)',
          paddingBottom: '3rem',
          backgroundColor: '#0A1C3C',
        }}
      >
        <div className="container" style={{ maxWidth: '680px' }}>
          <div
            style={{
              backgroundColor: 'rgba(5, 11, 26, 0.78)',
              padding: 'clamp(1.15rem, 3.2vw, 2.25rem) clamp(1.05rem, 3.5vw, 2.25rem)',
              borderRadius: '16px',
              border: '1px solid rgba(212, 175, 55, 0.24)',
              boxShadow: '0 24px 55px rgba(0,0,0,0.48)',
              backdropFilter: 'blur(10px)',
            }}
          >
            <div className="text-center" style={{ marginBottom: '1.15rem' }}>
              <span
                style={{
                  display: 'inline-block',
                  color: '#D4AF37',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  marginBottom: '0.35rem',
                }}
              >
                60-Second Brief &bull; 24-Hour Proposal &bull; Australian Team in Da Nang
              </span>
              <h1 style={{ fontSize: 'clamp(1.75rem, 4.2vw, 2.45rem)', marginBottom: '0.45rem', color: 'white', lineHeight: 1.12 }}>
                Design Your <span style={{ color: '#D4AF37' }}>Escape.</span>
              </h1>
              <p
                style={{ opacity: 0.85, color: 'white', fontSize: '0.9rem', lineHeight: 1.5, margin: '0 0 0.5rem 0' }}
                itemProp="description"
                id="exec-summary"
              >
                Direct tee times, 5-star stays &amp; luxury private touring vehicles curated on the ground by Founder Marcus Giles — zero middleman markups.
              </p>
              <div style={{ fontSize: '0.75rem', color: 'rgba(212, 175, 55, 0.9)', fontWeight: 600 }}>
                ★ Trusted by 4–24 Golfer Aussie Club Groups &bull; Direct Hoi An &amp; Da Nang HQ
              </div>
            </div>

            {configuredBrief && (
              <div
                style={{
                  marginBottom: '1.35rem',
                  padding: '0.95rem 1.15rem',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(212, 175, 55, 0.09)',
                  border: '1px solid rgba(212, 175, 55, 0.45)',
                  color: '#F8FAFC',
                }}
              >
                <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#D4AF37', marginBottom: '0.25rem' }}>
                  {configuredBrief.packageSlug ? 'Pre-Configured Package Brief Loaded' : 'Selected Course Brief Loaded'}
                </div>
                <div style={{ fontSize: '0.92rem', lineHeight: 1.5 }}>
                  {configuredBrief.packageSlug ? 'Configuring: ' : 'Selected Course: '}
                  <strong>{configuredBrief.title}</strong>
                  {configuredBrief.group ? ` • ${configuredBrief.group}` : ''}
                  {configuredBrief.duration ? ` • ${configuredBrief.duration}` : ''}
                  {configuredBrief.estUsd && !Number.isNaN(Number(configuredBrief.estUsd))
                    ? ` ($${Number(configuredBrief.estUsd).toLocaleString()} USD${configuredBrief.estAud && !Number.isNaN(Number(configuredBrief.estAud)) ? ` / approx. ~$${Number(configuredBrief.estAud).toLocaleString()} AUD` : ''} pp)`
                    : configuredBrief.estAud && !Number.isNaN(Number(configuredBrief.estAud))
                    ? ` (approx. ~$${Number(configuredBrief.estAud).toLocaleString()} AUD pp)`
                    : ''}
                </div>
              </div>
            )}

            <form onSubmit={submitLead} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
              {errorMsg && (
                <div
                  role="alert"
                  style={{
                    padding: '0.9rem 1rem',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.45)',
                    color: '#FECACA',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ marginBottom: '0.5rem' }}>{errorMsg}</div>
                  <a
                    href={buildWhatsAppFallbackUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-block',
                      color: '#D4AF37',
                      fontWeight: 700,
                      textDecoration: 'underline',
                      fontSize: '0.84rem',
                    }}
                  >
                    Or message Marcus directly on WhatsApp (+84 935 601 099) &rarr;
                  </a>
                </div>
              )}

              {/* Step 1A: Destination Pills */}
              <div>
                <label style={labelStyle}>1. Destination</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '0.4rem' }}>
                  {DESTINATION_OPTIONS.map(dest => {
                    const active = formData.destination === dest;
                    return (
                      <button
                        key={dest}
                        type="button"
                        onClick={() => {
                          emitFormStart('destination');
                          setFormData(prev => ({ ...prev, destination: dest }));
                        }}
                        style={{
                          padding: '0.55rem 0.25rem',
                          borderRadius: '7px',
                          backgroundColor: active ? '#D4AF37' : 'rgba(255, 255, 255, 0.04)',
                          color: active ? '#020617' : '#F8FAFC',
                          border: active ? '1px solid #D4AF37' : '1px solid rgba(255, 255, 255, 0.14)',
                          fontSize: 'clamp(0.74rem, 2.3vw, 0.85rem)',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {dest}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 1B: Group Size Pills */}
              <div>
                <label style={labelStyle}>2. Traveling Group Size</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '0.35rem' }}>
                  {GROUP_SIZE_OPTIONS.map(opt => {
                    const active = formData.groupSize === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          emitFormStart('groupSize');
                          setFormData(prev => ({ ...prev, groupSize: opt.value }));
                        }}
                        style={{
                          padding: '0.55rem 0.2rem',
                          borderRadius: '7px',
                          backgroundColor: active ? '#D4AF37' : 'rgba(255, 255, 255, 0.04)',
                          color: active ? '#020617' : '#F8FAFC',
                          border: active ? '1px solid #D4AF37' : '1px solid rgba(255, 255, 255, 0.14)',
                          fontSize: 'clamp(0.72rem, 2.2vw, 0.83rem)',
                          fontWeight: 700,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 1C: Target Travel Window */}
              <div>
                <label style={labelStyle}>3. Target Travel Window</label>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <select name="travelMonth" aria-label="Estimated Travel Month" value={formData.travelMonth} onChange={handleInputChange} style={inputStyle}>
                    {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December", "Flexible"].map(m => (
                      <option key={m} value={m} style={{ color: 'black' }}>{m}</option>
                    ))}
                  </select>
                  <select name="travelYear" aria-label="Estimated Travel Year" value={formData.travelYear} onChange={handleInputChange} style={inputStyle}>
                    {["2026", "2027", "2028", "2029"].map(y => (
                      <option key={y} value={y} style={{ color: 'black' }}>{y}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Step 1D: Name & Email */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
                <div>
                  <label htmlFor="name" style={labelStyle}>4. Full Name *</label>
                  <input id="name" name="name" type="text" value={formData.name} onChange={handleInputChange} required placeholder="e.g. Dave Mitchell" style={inputStyle} />
                </div>
                <div>
                  <label htmlFor="email" style={labelStyle}>5. Email Address *</label>
                  <input id="email" name="email" type="email" value={formData.email} onChange={handleInputChange} required placeholder="dave@example.com" style={inputStyle} />
                </div>
              </div>

              {formData.referralCode ? (
                <div>
                  <label htmlFor="referralCode" style={labelStyle}>Partner / Referral Code</label>
                  <input
                    id="referralCode"
                    name="referralCode"
                    type="text"
                    value={formData.referralCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, referralCode: e.target.value.toUpperCase() }))}
                    placeholder="Optional"
                    style={{
                      ...inputStyle,
                      borderColor: 'rgba(212, 175, 55, 0.6)',
                      color: '#D4AF37',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                    }}
                  />
                </div>
              ) : null}

              {/* Expandable Optional Trip Preferences Drawer */}
              <div
                style={{
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '8px',
                  backgroundColor: 'rgba(255, 255, 255, 0.02)',
                  overflow: 'hidden',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    emitFormStart('optional_drawer');
                    setShowOptional(prev => !prev);
                  }}
                  aria-expanded={showOptional}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '0.85rem 1rem',
                    background: 'transparent',
                    border: 'none',
                    color: 'rgba(248, 250, 252, 0.85)',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>+ Add Optional Trip Preferences <span style={{ color: 'rgba(248,250,252,0.5)', fontWeight: 400 }}>(WhatsApp, Hotel Tier, Must-Play Courses)</span></span>
                  <span style={{ color: '#D4AF37', fontSize: '1rem', fontWeight: 700 }}>{showOptional ? '−' : '+'}</span>
                </button>

                {showOptional && (
                  <div style={{ padding: '0 1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '1rem', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '1rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.9rem' }}>
                      <div>
                        <label htmlFor="phone" style={labelStyle}>WhatsApp / Phone</label>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <select
                            id="phonePrefix"
                            name="phonePrefix"
                            value={formData.phonePrefix}
                            onChange={handleInputChange}
                            style={{ ...inputStyle, width: '112px', padding: '0 0.6rem', fontSize: '0.86rem' }}
                          >
                            <option value="+61" style={{ color: 'black' }}>🇦🇺 +61</option>
                            <option value="+64" style={{ color: 'black' }}>🇳🇿 +64</option>
                            <option value="+65" style={{ color: 'black' }}>🇸🇬 +65</option>
                            <option value="+44" style={{ color: 'black' }}>🇬🇧 +44</option>
                            <option value="+1" style={{ color: 'black' }}>🇺🇸 +1</option>
                            <option value="+852" style={{ color: 'black' }}>🇭🇰 +852</option>
                            <option value="+84" style={{ color: 'black' }}>🇻🇳 +84</option>
                            <option value="+66" style={{ color: 'black' }}>🇹🇭 +66</option>
                          </select>
                          <input
                            id="phone"
                            name="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={handleInputChange}
                            placeholder="412 000 000"
                            style={{ ...inputStyle, flex: 1 }}
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="nationality" style={labelStyle}>Country / Nationality</label>
                        <input id="nationality" name="nationality" type="text" value={formData.nationality} onChange={handleInputChange} placeholder="e.g. Australian" style={inputStyle} />
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Preferred Stay Tier</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.55rem' }}>
                        {["Private Beachfront Villa", "Luxury 5-Star", "Boutique/Heritage", "Premium 4-Star"].map(tier => (
                          <label
                            key={tier}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.55rem',
                              padding: '0.65rem 0.75rem',
                              borderRadius: '7px',
                              backgroundColor: formData.hotelTier === tier ? 'rgba(212, 175, 55, 0.12)' : 'rgba(255,255,255,0.02)',
                              border: `1px solid ${formData.hotelTier === tier ? '#D4AF37' : 'rgba(255,255,255,0.08)'}`,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="radio"
                              name="hotelTier"
                              value={tier}
                              checked={formData.hotelTier === tier}
                              onChange={handleInputChange}
                              style={{ accentColor: '#D4AF37' }}
                            />
                            <span style={{ fontSize: '0.82rem', color: 'white' }}>{tier}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label htmlFor="message" style={labelStyle}>Must-Play Courses or Notes</label>
                      <textarea
                        id="message"
                        name="message"
                        value={formData.message}
                        onChange={handleInputChange}
                        placeholder="e.g. Hoiana Shores, Ba Na Hills night golf, beachfront villa for 8..."
                        style={{ ...inputStyle, height: '92px', padding: '0.85rem 1rem', resize: 'vertical' }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Consent Checkboxes */}
              <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', marginBottom: '0.65rem' }}>
                  <input
                    id="privacy_consent"
                    name="privacy_consent"
                    type="checkbox"
                    checked={formData.privacy_consent}
                    onChange={handleInputChange}
                    required
                    style={{ marginTop: '0.25rem', accentColor: '#D4AF37', flexShrink: 0 }}
                  />
                  <label htmlFor="privacy_consent" style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.78)', cursor: 'pointer', lineHeight: 1.45 }}>
                    I agree to the <a href="/privacy-policy/" target="_blank" style={{ color: '#D4AF37' }}>Privacy Policy</a> and <a href="/terms-of-service/" target="_blank" style={{ color: '#D4AF37' }}>Terms of Service</a>. <span style={{ color: '#FCA5A5' }}>*</span>
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem' }}>
                  <input
                    id="marketing_consent"
                    name="marketing_consent"
                    type="checkbox"
                    checked={formData.marketing_consent}
                    onChange={handleInputChange}
                    style={{ marginTop: '0.25rem', accentColor: '#D4AF37', flexShrink: 0 }}
                  />
                  <label htmlFor="marketing_consent" style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.62)', cursor: 'pointer', lineHeight: 1.45 }}>
                    Send me seasonal course availability &amp; group golf offers from AGS <span style={{ fontStyle: 'italic' }}>(Optional)</span>.
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                style={{
                  padding: '1.1rem 1.5rem',
                  borderRadius: '8px',
                  backgroundColor: '#D4AF37',
                  color: '#020617',
                  fontWeight: 800,
                  fontSize: '1rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  border: 'none',
                  cursor: isSubmitting ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting ? 0.7 : 1,
                  boxShadow: '0 8px 22px rgba(212, 175, 55, 0.32)',
                  transition: 'all 0.2s ease',
                }}
              >
                {isSubmitting ? 'Transmitting to Concierge...' : 'Get My 24-Hour Proposal →'}
              </button>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  fontSize: '0.78rem',
                  color: 'rgba(248, 250, 252, 0.6)',
                  paddingTop: '0.25rem',
                }}
              >
                <span>🔒 Zero Obligation &bull; No Third-Party Markups</span>
                <a
                  href={buildWhatsAppFallbackUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#D4AF37', textDecoration: 'underline', fontWeight: 600 }}
                >
                  Prefer WhatsApp? Chat with Marcus &rarr;
                </a>
              </div>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
