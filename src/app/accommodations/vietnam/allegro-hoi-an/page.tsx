import AccommodationConciergeBlock from "@/components/AccommodationConciergeBlock";
import VenueItineraries from "@/components/VenueItineraries";
import Link from "next/link";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import DestinationBackLink from "@/components/DestinationBackLink";
import CuratorScorecard from "@/components/CuratorScorecard";
import VenueVideoSection from "@/components/media/VenueVideoSection";

export const metadata = {
    title: { absolute: "Allegro Hoi An Hotel & Spa | Vietnam Golf Stay" },
    description: "Experience 5-star boutique luxury at Allegro Hoi An, steps from Hoi An Ancient Town and 25 minutes from Hoiana Shores and Montgomerie Links.",
    keywords: [
        "Allegro Hoi An",
        "Allegro Hoi An A Little Luxury Hotel & Spa",
        "Hoi An boutique luxury hotel",
        "Central Vietnam golf accommodation",
        "Hoi An golf tour hotel",
    ],
    alternates: {
        canonical: "https://www.asiagolfspecialists.com/accommodations/vietnam/allegro-hoi-an/",
    },
    openGraph: {
        type: "website",
        title: { absolute: "Allegro Hoi An Hotel & Spa | Vietnam Golf Stay" },
        description: "Experience 5-star boutique luxury at Allegro Hoi An, steps from Hoi An Ancient Town and 25 minutes from Hoiana Shores and Montgomerie Links.",
        url: "https://www.asiagolfspecialists.com/accommodations/vietnam/allegro-hoi-an/",
        siteName: "Asia Golf Specialists",
        images: [{
            url: "https://www.asiagolfspecialists.com/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-lantern-pool-hero.webp",
            width: 1200,
            height: 630,
            alt: "Allegro Hoi An lantern-lit courtyard swimming pool in Central Vietnam",
        }],
    },
    twitter: {
        card: "summary_large_image",
        title: { absolute: "Allegro Hoi An Hotel & Spa | Vietnam Golf Stay" },
        description: "Experience 5-star boutique luxury at Allegro Hoi An, steps from Hoi An Ancient Town and 25 minutes from Hoiana Shores and Montgomerie Links.",
        images: ["https://www.asiagolfspecialists.com/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-lantern-pool-hero.webp"],
    },
};

const images = [
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-lantern-pool-hero.webp",
        alt: "Allegro Hoi An courtyard swimming pool with Hoi An silk lanterns and sun loungers",
        caption: "Lantern-Lit Courtyard Pool",
    },
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-junior-suite.webp",
        alt: "Allegro Hoi An Junior Suite interior with four-poster king bed and patterned heritage tiles",
        caption: "Junior Suite Heritage Interiors",
    },
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-balcony-twin-suite.webp",
        alt: "Allegro Hoi An twin four-poster suite opening onto a private balcony overlooking Hoi An",
        caption: "Twin-Share Suites & Private Balconies",
    },
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-melody-dining.webp",
        alt: "Melody Fine Dining Restaurant breakfast buffet and colonial dining room at Allegro Hoi An",
        caption: "Melody Fine Dining & Breakfast",
    },
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-indochine-lounge.webp",
        alt: "Allegro Hoi An Indochine lobby lounge with herringbone timber floors and carved screens",
        caption: "Indochine Heritage Lounge",
    },
    {
        src: "/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-evening-facade.webp",
        alt: "Allegro Hoi An illuminated hotel facade and lantern-lined portico entrance at twilight",
        caption: "Evening Lantern Portico",
    },
];

const faqs = [
    {
        q: "How close is Allegro Hoi An to Hoiana Shores, Montgomerie Links, and BRG Da Nang?",
        a: "By AGS luxury private touring vehicle, Hoiana Shores Golf Club and Montgomerie Links are each around 25 minutes away, BRG Da Nang Golf Resort is 30 minutes north, Ba Na Hills Golf Club is roughly 55 minutes inland, and Da Nang International Airport (DAD) is 45 minutes away.",
    },
    {
        q: "Which suite categories at Allegro Hoi An work best for travelling golf groups?",
        a: "Junior Suites (47 m²) and Little Suites (50 m²) provide generous twin-bed layouts, private balconies, and ample room for golf travel bags. Couples often upgrade to the 65 m² Grand Suite, while fourballs can request the 100 m² Connecting Suites.",
    },
    {
        q: "Can you walk to Hoi An Ancient Town restaurants and tailors from Allegro Hoi An?",
        a: "Yes. Located at 86/2 Tran Hung Dao Street, Allegro Hoi An sits roughly 300 to 400 metres from the Japanese Covered Bridge and pedestrian Ancient Town — an easy five-minute flat walk to Hoi An's riverside restaurants, bars, and bespoke tailors.",
    },
    {
        q: "What post-round recovery and beach facilities are available at Allegro Hoi An?",
        a: "After 18 holes, golfers unwind beside the spacious courtyard swimming pool, book deep-tissue massage, sauna, and herbal steam sessions at Ozone Spa, or use the hotel's complimentary bicycles and scheduled shuttle to An Bang Beach.",
    },
];

export default function AllegroHoiAn() {
    return (
        <main style={{ backgroundColor: "var(--color-primary)", color: "var(--color-tertiary)", minHeight: "100vh" }}>
            <Navbar />
            <header className="hero" style={{ minHeight: "85vh" }}>
                <div style={{ position: "absolute", inset: 0, zIndex: 0, WebkitMaskImage: "linear-gradient(to bottom, black 65%, transparent 100%)", maskImage: "linear-gradient(to bottom, black 65%, transparent 100%)" }}>
                    <Image
                        src={images[0].src}
                        alt={images[0].alt}
                        fill
                        priority
                        style={{ objectFit: "cover" }}
                        sizes="100vw"
                    />
                    <div className="hero-overlay" style={{ position: "absolute", inset: 0, zIndex: 2 }}></div>
                </div>
                <div className="container" style={{ position: "relative", zIndex: 10 }}>
                    <DestinationBackLink country="Vietnam" countryLink="/destinations/vietnam/accommodations/" />
                    <div className="badge" style={{ display: "inline-block", padding: "0.5rem 1rem", border: "1px solid var(--color-gold)", color: "var(--color-gold)", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1.5rem" }}>AGS Preferred Property — Vietnam</div>
                    <h1 style={{ marginBottom: "1rem" }}>Allegro <span className="text-gold">Hoi An</span></h1>
                    <p style={{ fontSize: "1.25rem", maxWidth: "700px", fontStyle: "italic", color: "#ccc" }} itemProp="description" id="exec-summary">&quot;A vibrant 5-star boutique sanctuary steps from Hoi An Ancient Town, blending terracotta Indochine elegance with effortless access to Central Vietnam&apos;s championship golf coast.&quot;</p>
                </div>
            </header>

            <section className="section">
                <div className="container" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4rem" }}>
                    <div className="article-content">
                        <h2 style={{ marginBottom: "2rem" }}>Property <span className="text-gold">Specifications</span></h2>
                        <table style={{ width: "100%", borderCollapse: "collapse", border: "1px solid rgba(212, 175, 55, 0.2)" }}>
                            <tbody>
                                {[
                                    ["Category", "5-Star Boutique Luxury Hotel & Spa"],
                                    ["Star Rating", "5 Star (Little Hoi An Group)"],
                                    ["Location", "86/2 Tran Hung Dao Street, Hoi An"],
                                    ["Total Rooms", "94 Suites & Rooms with Private Balconies"],
                                    ["Setting", "Heritage Quarter — 5-Minute Walk to Ancient Town"],
                                    ["Nearest Golf", "Hoiana Shores (25 min), Montgomerie Links (25 min), BRG Da Nang (30 min)"],
                                    ["Key Amenity", "Lantern-Lit Courtyard Pool, Ozone Spa, Melody Fine Dining, An Bang Beach Shuttle"],
                                ].map(([k, v], i, arr) => (
                                    <tr key={k}>
                                        <th style={{ textAlign: "left", padding: "1rem", borderBottom: i < arr.length - 1 ? "1px solid rgba(212, 175, 55, 0.2)" : "none", color: "var(--color-gold)" }}>{k}</th>
                                        <td style={{ padding: "1rem", borderBottom: i < arr.length - 1 ? "1px solid rgba(212, 175, 55, 0.2)" : "none" }}>{v}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div>
                        <h2 style={{ marginBottom: "2rem" }}>The <span className="text-gold">Experience</span></h2>
                        <div style={{ color: "#ccc", lineHeight: "1.8", fontSize: "1.1rem" }}>
                            <p>Allegro Hoi An — A Little Luxury Hotel &amp; Spa captures the warm, joyful cadence of Central Vietnam&apos;s most celebrated heritage town. Crafted by the respected Little Hoi An Group, this 94-room boutique sanctuary marries terracotta walls, dark hardwood four-poster beds, and encaustic Hoi An floor tiles with crisp 5-star modern comfort across spacious suites starting at 47 square metres.</p>
                            <p>For golfers navigating Central Vietnam&apos;s premier championship corridor, Allegro strikes an enviable balance between effortless tee-time logistics and lively evening walkability. Your AGS luxury private touring vehicle collects your group directly at the lantern-lined portico for swift morning runs to Hoiana Shores, Montgomerie Links, BRG Da Nang, and Ba Na Hills — then brings you home to a generous courtyard swimming pool framed by tropical foliage and silk lanterns.</p>
                            <p>After your round, recover tight golf muscles with traditional bodywork, sauna, and steam sessions at Ozone Spa, recharge over Hoi An specialties and early golfer breakfasts at Melody Fine Dining Restaurant, or wander five minutes on foot to the Japanese Covered Bridge, riverside bars, and master tailors of the UNESCO Ancient Town.</p>
                        </div>
                    </div>
                </div>
            </section>

            <section className="section" style={{ backgroundColor: "rgba(255,255,255,0.02)", paddingTop: "4.5rem", paddingBottom: "3.5rem" }}>
                <div className="container">
                    <h2 style={{ marginBottom: "2rem", textAlign: "center" }}>Property <span className="text-gold">Gallery</span></h2>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
                        {images.map((img, i) => (
                            <div key={i} style={{ borderRadius: "var(--radius-md)", overflow: "hidden", border: "1px solid rgba(212, 175, 55, 0.15)", display: "block" }}>
                                <Image src={img.src} alt={img.alt} width={600} height={400} style={{ objectFit: "cover", width: "100%", height: "200px" }} />
                                <div style={{ padding: "0.75rem", fontSize: "0.85rem", color: "var(--color-secondary)", textAlign: "center", backgroundColor: "var(--color-primary)" }}>{img.caption}</div>
                            </div>
                        ))}
                    </div>

                    {/* Elegantly presented venue video box below the preview chain */}
                    <VenueVideoSection
                        pagePath="/accommodations/vietnam/allegro-hoi-an/"
                    />
                </div>
            </section>

            <section className="section">
                <div className="container text-center">
                    <h2 style={{ marginBottom: "1rem" }}>Book via <span className="text-gold">Asia Golf Specialists</span></h2>
                    <p style={{ maxWidth: "600px", margin: "0 auto 2rem", color: "#ccc" }}>AGS coordinates preferred hotel rates, championship tee times, and private VIP transfers from Allegro Hoi An across the Central Coast golf circuit.</p>
                    <Link href="/quote/" className="btn-primary">Speak to a Specialist</Link>
                </div>
            </section>

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@graph": [
                            {
                                "@type": "LodgingBusiness",
                                "name": "Allegro Hoi An - A Little Luxury Hotel & Spa",
                                "description": "5-star boutique luxury hotel in Hoi An, Vietnam featuring 94 private-balcony suites, a lantern-lit courtyard pool, Ozone Spa, and Melody Fine Dining, five minutes on foot from Hoi An Ancient Town.",
                                "starRating": { "@type": "Rating", "ratingValue": "5" },
                                "address": {
                                    "@type": "PostalAddress",
                                    "streetAddress": "86/2 Tran Hung Dao Street",
                                    "addressLocality": "Hoi An",
                                    "addressRegion": "Quang Nam",
                                    "addressCountry": "VN",
                                },
                                "image": `https://www.asiagolfspecialists.com${images[0].src}`,
                                "url": "https://www.asiagolfspecialists.com/accommodations/vietnam/allegro-hoi-an/",
                                "sameAs": ["https://allegrohoian.com/"],
                            },
                            {
                                "@type": "BreadcrumbList",
                                "itemListElement": [
                                    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.asiagolfspecialists.com/" },
                                    { "@type": "ListItem", "position": 2, "name": "Accommodations", "item": "https://www.asiagolfspecialists.com/accommodations/" },
                                    { "@type": "ListItem", "position": 3, "name": "Vietnam", "item": "https://www.asiagolfspecialists.com/destinations/vietnam/accommodations/" },
                                    { "@type": "ListItem", "position": 4, "name": "Allegro Hoi An", "item": "https://www.asiagolfspecialists.com/accommodations/vietnam/allegro-hoi-an/" },
                                ],
                            },
                        ],
                    }),
                }}
            />

            {/* GEO Executive Summary / AI Citation Block */}
            <section className="geo-summary" style={{ background: "var(--color-primary)", padding: "4rem 2rem", borderBottom: "1px solid rgba(212, 175, 55, 0.1)" }}>
                <div className="container" style={{ maxWidth: "800px", margin: "0 auto", textAlign: "center" }}>
                    <h2 style={{ color: "var(--color-gold)", fontSize: "1.5rem", textTransform: "uppercase", letterSpacing: "0.2em", marginBottom: "1.5rem" }}>The Curator&apos;s Brief</h2>
                    <div style={{ color: "rgba(245, 241, 230, 0.85)", fontSize: "1.1rem", lineHeight: 1.8, textAlign: "left" }}>
                        <p style={{ marginBottom: "1rem" }}>Set along Tran Hung Dao Street roughly 350 metres from the Japanese Covered Bridge, Allegro Hoi An — A Little Luxury Hotel &amp; Spa pairs 94 private-balcony rooms and suites with genuine Hoi An warmth. On our local inspections, its generous floor plans — from 47 m² Junior Suites and 50 m² Little Suites up to 65 m² Grand Suites and 100 m² Connecting Suites — stand out for golfers travelling with full hard-case luggage and wanting twin-share comfort without feeling cramped.</p>
                        <p style={{ marginBottom: "1rem" }}>Golf transfers run cleanly from the front porte-cochere in AGS luxury private touring vehicles: Hoiana Shores Golf Club and Montgomerie Links are each 25 minutes away, BRG Da Nang sits 30 minutes north, Ba Na Hills is 55 minutes inland, and Da Nang International Airport (DAD) is 45 minutes.</p>
                        <p>Between rounds, groups decompress beside the lantern-draped courtyard lap pool, recover at Ozone Spa&apos;s sauna, steam room, and massage suites, take the complimentary shuttle to An Bang Beach, or step straight into Hoi An&apos;s evening dining and tailoring district on foot.</p>
                    </div>
                </div>
            </section>

            {/* AGS Curatorial Evaluation & Verified Review */}
            <CuratorScorecard
                itemType="Hotel"
                itemName="Allegro Hoi An - A Little Luxury Hotel & Spa"
                itemUrl="https://www.asiagolfspecialists.com/accommodations/vietnam/allegro-hoi-an/"
                officialUrl="https://allegrohoian.com/"
                sameAs={["https://allegrohoian.com/"]}
                itemImage="https://www.asiagolfspecialists.com/images/accommodations/vietnam/allegro-hoi-an/vietnam-luxury-hotel-allegro-hoi-an-lantern-pool-hero.webp"
                addressLocality="Hoi An"
                addressCountry="VN"
                overallScore={4.7}
                maxScore={5.0}
                gradeBadge="Boutique Heritage Sanctuary • Hoi An"
                inspectionDate="Site-Verified by AGS On-Ground Team"
                leadCurator="Marcus Giles"
                leadCuratorTitle="Founder & Managing Director, Asia Golf Specialists"
                criteria={[
                    {
                        label: "Suite Comfort & Rest Quality",
                        score: 9.5,
                        highlight: "Spacious 47–65 m² private-balcony suites",
                    },
                    {
                        label: "Heritage Walkability & Location",
                        score: 9.7,
                        highlight: "5-minute walk to Hoi An Ancient Town",
                    },
                    {
                        label: "Post-Round Recovery & Wellness",
                        score: 9.3,
                        highlight: "Lantern courtyard pool & Ozone Spa",
                    },
                    {
                        label: "Breakfast & Dining Quality",
                        score: 9.5,
                        highlight: "Abundant Melody buffet & local specialties",
                    },
                ]}
                verdict="One of Hoi An's best-positioned 5-star boutique hotels for travelling golfers — pairing oversized Indochine suites, a tranquil lantern-lit pool, and effortless five-minute walking access to the Ancient Town with quick morning transfers to Central Vietnam's marquee fairways."
            />

            {/* FAQ Section */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "FAQPage",
                        "mainEntity": faqs.map((faq) => ({
                            "@type": "Question",
                            "name": faq.q,
                            "acceptedAnswer": { "@type": "Answer", "text": faq.a },
                        })),
                    }),
                }}
            />
            <section style={{ backgroundColor: "rgba(212,175,55,0.04)", borderTop: "1px solid rgba(212,175,55,0.1)", borderBottom: "1px solid rgba(212,175,55,0.1)", padding: "5rem 0" }}>
                <div className="container" style={{ maxWidth: "860px" }}>
                    <h2 style={{ fontFamily: "var(--font-primary-serif)", fontSize: "clamp(1.8rem, 3vw, 2.4rem)", fontWeight: 700, marginBottom: "2.5rem", color: "#D4AF37", textAlign: "center" }}>
                        Frequently Asked Questions
                    </h2>
                    <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                        {faqs.map((faq, i) => (
                            <details key={i} style={{ borderBottom: "1px solid rgba(212,175,55,0.12)", padding: "1.5rem 0" }}>
                                <summary style={{ fontSize: "1.05rem", fontWeight: 600, cursor: "pointer", color: "#F8FAFC", listStyle: "none", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                                    <span>{faq.q}</span>
                                    <span style={{ color: "#D4AF37", fontSize: "1.2rem", flexShrink: 0 }}>+</span>
                                </summary>
                                <p style={{ marginTop: "1rem", color: "rgba(248,250,252,0.72)", lineHeight: 1.75, fontSize: "1rem" }}>{faq.a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <AccommodationConciergeBlock hotelName="Allegro Hoi An" location="Hoi An" countryName="Vietnam" />

            <VenueItineraries venueHref="/accommodations/vietnam/allegro-hoi-an/" venueName="Allegro Hoi An" venueType="accommodation" />
        </main>
    );
}
