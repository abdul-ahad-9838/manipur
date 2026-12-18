
import Link from 'next/link';

export default async function Success({ searchParams }) {

    const params = await searchParams;

    const alreadySubmitted = params?.alreadySubmitted === 'true';

    // Redirect if neither valid parameter is present

    const content = alreadySubmitted
        ? {
            title: 'Registration Already Completed!',
            message: 'Our records show that you have already submitted your Convocation Registration Form.',
            cardTitle: 'You Are Already Registered!',
            cardMessage: 'Your convocation registration has already been successfully completed. No further action is required from your side.',
            note: 'Thank you for your interest. Please stay connected for further updates regarding the convocation ceremony.',
            icon: '✓',
            headingColor: '#1d4ed8',
            cardBg: '#eff6ff',
            cardBorder: '#dbeafe',
            cardTitleColor: '#1e40af',
            cardTextColor: '#475569',
            iconBg: '#dbeafe',
            iconColor: '#2563eb'
        }
        : {
            title: 'Form Submitted Successfully!',
            message: 'Thank you for submitting your Convocation Registration Form. Your details have been successfully received.',
            cardTitle: 'Convocation Registration Confirmed',
            cardMessage: 'Your registration has been submitted successfully. Please stay connected for further updates regarding the convocation ceremony.',
            note: 'We are delighted to have you as part of this special celebration. Thank you for being a part of our journey!',
            icon: '✓',
            headingColor: '#202938',
            cardBg: '#f0fdf4',
            cardBorder: '#dcfce7',
            cardTitleColor: '#166534',
            cardTextColor: '#4b6352',
            iconBg: '#e7f8ee',
            iconColor: '#16a34a'
        };

    return (
        <div
            style={{
                display: 'flex',
                paddingBlock: '20px',
                justifyContent: 'center',
                alignItems: 'center',
                background: '#f4f6fb',
                fontFamily: 'Arial, sans-serif',
                boxSizing: 'border-box'
            }}
            className="layout-margin"
        >
            <div style={{
                width: '100%',
                maxWidth: '550px',
                background: '#ffffff',
                borderRadius: '16px',
                padding: '40px 30px',
                boxShadow: '0 5px 30px rgba(0,0,0,0.07)',
                textAlign: 'center',
                boxSizing: 'border-box',
                border: '1px solid #eaeef5'
            }}>

                {/* Status Icon */}
                <div style={{
                    width: '80px',
                    height: '80px',
                    borderRadius: '50%',
                    background: content.iconBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 22px',
                    color: content.iconColor,
                    fontSize: '48px',
                    fontWeight: 'bold'
                }}>
                    {content.icon}
                </div>

                {/* Heading */}
                <h1 style={{
                    fontSize: '28px',
                    fontWeight: '700',
                    color: content.headingColor,
                    margin: '0 0 12px'
                }}>
                    {content.title}
                </h1>

                <p style={{
                    fontSize: '15px',
                    color: '#667085',
                    lineHeight: '1.7',
                    margin: '0 0 28px'
                }}>
                    {content.message}
                </p>

                {/* Information Card */}
                <div style={{
                    background: content.cardBg,
                    border: `1px solid ${content.cardBorder}`,
                    borderRadius: '12px',
                    padding: '22px 18px',
                    marginBottom: '25px'
                }}>

                    <div style={{
                        fontSize: '38px',
                        marginBottom: '12px'
                    }}>
                        🎓
                    </div>

                    <h2 style={{
                        fontSize: '18px',
                        fontWeight: '700',
                        color: content.cardTitleColor,
                        margin: '0 0 10px'
                    }}>
                        {content.cardTitle}
                    </h2>

                    <p style={{
                        fontSize: '14px',
                        color: content.cardTextColor,
                        lineHeight: '1.7',
                        margin: 0
                    }}>
                        {content.cardMessage}
                    </p>
                </div>

                {/* Note */}
                <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    background: '#f8fafc',
                    borderRadius: '10px',
                    padding: '15px',
                    textAlign: 'left',
                    marginBottom: '25px'
                }}>
                    <span style={{ fontSize: '22px' }}>
                        {alreadySubmitted ? 'ℹ️' : '🎉'}
                    </span>

                    <p style={{
                        fontSize: '13px',
                        color: '#64748b',
                        lineHeight: '1.6',
                        margin: 0
                    }}>
                        {content.note}
                    </p>
                </div>

                {/* Home Button */}
                <Link
                    href="/"
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '9px',
                        width: '100%',
                        padding: '14px 20px',
                        backgroundColor: '#e8b919',
                        color: '#ffffff',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        fontSize: '15px',
                        fontWeight: '600',
                        boxSizing: 'border-box'
                    }}
                >
                    ← Return to Home
                </Link>

                <p style={{
                    fontSize: '12px',
                    color: '#98a2b3',
                    margin: '22px 0 0'
                }}>
                    Thank you for your interest in our convocation ceremony.
                </p>

            </div>
        </div>
    );
}
