import React from 'react'
import '@/styles/Global-Outreach.css'

const page = () => {
    const scopeItems = [
        {
            title: 'University Information',
            description:
                'General programme details, admission requirements and official university information.',
            image:
                'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=600&q=80',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
            ),
        },
        {
            title: 'Application Guidance',
            description:
                'Guidance on the application process, required documents and related procedures.',
            image:
                'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=600&q=80',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
            ),
        },
        {
            title: 'International Communication',
            description:
                'Coordination and communication support for international applicants with the University.',
            image:
                'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=600&q=80',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="2" y1="12" x2="22" y2="12" />
                    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                </svg>
            ),
        },
        {
            title: 'General Enquiry Assistance',
            description:
                'Assistance with general admission enquiries and official information related to MIU.',
            image:
                'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&w=600&q=80',
            icon: (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    <line x1="8" y1="9" x2="16" y2="9" />
                    <line x1="8" y1="13" x2="13" y2="13" />
                </svg>
            ),
        },
    ];
    return (
        <div className="pageWrapper layout-margin">
            {/* Hero Section */}
            <header className="hero">
                <div className="heroOverlay" />
                <div className="container">
                    <div className="heroContent">
                        <span className="heroEyebrow">CONNECTING ACROSS BORDERS</span>
                        <h1 className="heroTitle">
                            International Outreach &amp;
                            <br />
                            Admission Assistance
                        </h1>
                        <div className="heroDivider" />
                        <p className="heroSubtitle">
                            Facilitating international student enquiries and access to official
                            university information.
                        </p>
                    </div>
                </div>
            </header>

            <main className="mainContent">
                <div className="container">
                    {/* Breadcrumbs */}
                    <nav aria-label="Breadcrumb" className="breadcrumb">
                        <a href="/">Home</a>
                        <span>/</span>
                        <a href="/international">International</a>
                        <span>/</span>
                        <span className="breadcrumbCurrent">Admission Assistance</span>
                    </nav>

                    {/* Intro Section */}
                    <section className="introSection">
                        <div className="introText">
                            <span className="sectionEyebrow">INTERNATIONAL OUTREACH</span>
                            <h2 className="sectionHeading">
                                International Admission Facilitation
                            </h2>
                            <p className="introParagraph">
                                Manipur International University (MIU) facilitates international
                                student enquiries through designated representatives and provides
                                official university information.
                            </p>
                        </div>

                        <div className="introImageWrapper">
                            <img
                                src="https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=800&q=80"
                                alt="MIU International Admission Assistance Representative"
                                className="introImage"
                            />
                            <div className="imageBadge">
                                <div className="badgeCircle">MIU</div>
                                <span>International Admission Assistance</span>
                            </div>
                        </div>
                    </section>

                    {/* International Partner Section */}
                    <section className="partnerSection">
                        <span className="sectionEyebrow">INTERNATIONAL DIRECTORY</span>
                        <h2 className="sectionHeading">Our International Partner</h2>

                        <div className="partnerCard">
                            {/* Left Visual / Logo Box */}
                            <div className="partnerLeft">
                                <img
                                    src="/career_educational_group.png"
                                    alt="Career Educational Group Logo"
                                    className="partnerLogoImg"
                                />
                            </div>

                            {/* Right Partner Details */}
                            <div className="partnerRight">
                                {/* Location Header with Flag */}
                                <div className="partnerLocationRow">
                                    <svg
                                        className="flagIcon"
                                        viewBox="0 0 640 480"
                                        aria-label="UAE Flag"
                                    >
                                        <path fill="#00732f" d="M0 0h640v160H0z" />
                                        <path fill="#fff" d="M0 160h640v160H0z" />
                                        <path fill="#000" d="M0 320h640v160H0z" />
                                        <path fill="red" d="M0 0h220v480H0z" />
                                    </svg>
                                    <div>
                                        <h3 className="countryName">United Arab Emirates</h3>
                                        <p className="cityName">Dubai, UAE</p>
                                    </div>
                                </div>

                                <span className="partnerTag">
                                    INTERNATIONAL ADMISSION FACILITATION PARTNER
                                </span>
                                <h3 className="partnerOrgName">CAREER EDUCATIONAL GROUP</h3>

                                <div className="partnerDetailsGrid">
                                    <div className="detailItem">
                                        <strong>Phone:</strong>
                                        <a href="tel:+971565389810" className="phoneLink">
                                            +971 56 538 9810
                                        </a>
                                    </div>
                                    {/* address */}
                                    <div className="detailItem">
                                        <strong>Address:</strong>
                                        <address className="addressText">
                                            Sharjah Publishing City Free Zone, Sheikh Mohammed Bin Zayed Road, Sharjah, UAE
                                        </address>
                                    </div>
                                </div>

                                <div className="partnerScopeBanner">
                                    <svg
                                        className="scopeBannerIcon"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                        <circle cx="9" cy="7" r="4" />
                                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                    </svg>
                                    <span>
                                        <strong>Scope:</strong> Non-Academic Admission Assistance &amp;
                                        Information Services
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="partnerCard">
                            {/* Left Visual / Logo Box */}
                            <div className="partnerLeft">
                                <img
                                    src="/IITS.webp"
                                    alt="IITS Logo"
                                    className="partnerLogoImg"
                                />
                            </div>

                            {/* Right Partner Details */}
                            <div className="partnerRight">
                                {/* Location Header with Flag */}
                                <div className="partnerLocationRow">
                                    <svg
                                        className="flagIcon"
                                        viewBox="0 0 640 480"
                                        aria-label="UAE Flag"
                                    >
                                        <path fill="#00732f" d="M0 0h640v160H0z" />
                                        <path fill="#fff" d="M0 160h640v160H0z" />
                                        <path fill="#000" d="M0 320h640v160H0z" />
                                        <path fill="red" d="M0 0h220v480H0z" />
                                    </svg>
                                    <div>
                                        <h3 className="countryName">United Arab Emirates</h3>
                                        <p className="cityName">Dubai, UAE</p>
                                    </div>
                                </div>

                                <span className="partnerTag">
                                    INTERNATIONAL ADMISSION FACILITATION PARTNER
                                </span>
                                <h3 className="partnerOrgName">IITS Research and Policy Studies</h3>

                                <div className="partnerDetailsGrid">
                                    {/* <div className="detailItem">
                                        <strong>Phone:</strong>
                                        <a href="tel:+971565389810" className="phoneLink">
                                            +971 56 538 9810
                                        </a>
                                    </div> */}
                                    {/* address */}
                                    <div className="detailItem">
                                        <strong>Address:</strong>
                                        <address className="addressText">
                                            Dubai , UAE
                                        </address>
                                    </div>
                                </div>

                                <div className="partnerScopeBanner">
                                    <svg
                                        className="scopeBannerIcon"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                        <circle cx="9" cy="7" r="4" />
                                        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                    </svg>
                                    <span>
                                        <strong>Scope:</strong> Non-Academic Admission Assistance &amp;
                                        Information Services
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Scope of Assistance Section */}
                    <section className="scopeSection">
                        <span className="sectionEyebrow">NON-ACADEMIC SERVICES</span>
                        <h2 className="sectionHeading">Scope of Assistance</h2>

                        <div className="scopeGrid">
                            {scopeItems.map((item, idx) => (
                                <article key={idx} className="scopeCard">
                                    <div className="scopeCardImageWrapper">
                                        <img
                                            src={item.image}
                                            alt={item.title}
                                            className="scopeCardImage"
                                        />
                                    </div>
                                    <div className="scopeCardBody">
                                        <div className="scopeCardHeader">
                                            <div className="scopeIconBox">{item.icon}</div>
                                            <h3 className="scopeCardTitle">{item.title}</h3>
                                        </div>
                                        <p className="scopeCardDesc">{item.description}</p>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>

                    {/* Regulatory Disclosure Box */}
                    <section className="disclosureSection">
                        <div className="disclosureBox">
                            <div className="disclosureIconWrapper">
                                <svg
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                    <polyline points="9 12 11 14 15 10" />
                                </svg>
                            </div>
                            <div className="disclosureContent">
                                <h3 className="disclosureTitle">
                                    Important Information &amp; Regulatory Disclosure
                                </h3>
                                <p className="disclosureText">
                                    The international admission facilitation partner operates solely in
                                    a non-academic capacity. It is not an offshore campus, study
                                    centre, affiliated institution or academic delivery centre of
                                    Manipur International University. All admission decisions,
                                    university fee payments, academic activities, examinations and
                                    award of qualifications remain under the direct authority of the
                                    University, in accordance with applicable regulations.
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </main>
        </div>
    )
}

export default page
