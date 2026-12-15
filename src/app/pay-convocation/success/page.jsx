'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import '@/styles/PayOnline.css';

const btnStyle = {
  display: 'block',
  width: '100%',
  marginBottom: 12,
  border: 'none',
  cursor: 'pointer',
  font: 'inherit',
  textAlign: 'center',
};

export default function PaymentSuccess() {
  const [params, setParams] = useState({});
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState('');
  const autoDownloaded = useRef(false);

  useEffect(() => {
    // Callback redirects here with ?txnid=...&t=<signed token>
    const urlParams = new URLSearchParams(window.location.search);

    const next = {
      txnid: urlParams.get('txnid') || '',
      amount: urlParams.get('amount') || '',
      productinfo: urlParams.get('productinfo') || '',
      firstname: urlParams.get('firstname') || '',
      email: urlParams.get('email') || '',
      status: urlParams.get('status') || 'success',
      t: urlParams.get('t') || '',
    };

    setParams(next);

    // Start the receipt download automatically, only once
    if (next.txnid && next.t && !autoDownloaded.current) {
      autoDownloaded.current = true;
      window.location.href = `/api/convocation/receipt?txnid=${encodeURIComponent(next.txnid)}&t=${next.t}`;
    }
  }, []);

  const receiptUrl =
    params.txnid && params.t
      ? `/api/convocation/receipt?txnid=${encodeURIComponent(params.txnid)}&t=${params.t}`
      : '';

  // Print the receipt: desktop prints through a hidden iframe,
  // phones/tablets open the PDF in a new tab (their viewer has its own Print option).
  const handlePrint = async () => {
    if (!receiptUrl || printing) return;

    setPrinting(true);
    setPrintError('');

    const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

    // open the tab right on click, otherwise popup blockers stop it after the fetch
    const newTab = isMobile ? window.open('', '_blank') : null;

    try {
      const res = await fetch(`${receiptUrl}&inline=1`);
      if (!res.ok) throw new Error('Receipt not available');

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);

      if (isMobile) {
        if (newTab) newTab.location.href = blobUrl;
        else window.location.href = blobUrl;
        return;
      }

      const iframe = document.createElement('iframe');
      iframe.style.cssText =
        'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      iframe.src = blobUrl;

      iframe.onload = () => {
        try {
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
        } catch {
          // browser blocked printing from the iframe: show the PDF instead
          window.open(blobUrl, '_blank');
        }
      };

      document.body.appendChild(iframe);

      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(blobUrl);
      }, 5 * 60 * 1000);
    } catch {
      if (newTab) newTab.close();
      setPrintError('Could not open the receipt for printing. Please download it and print from your device.');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div className="pay-page">
      <div className="pay-card pay-result-card">
        <div className="pay-result-icon success">✓</div>
        <h1 className="pay-result-title success">Payment Successful</h1>
        <p className="pay-result-msg">
          Thank you{params.firstname ? `, ${params.firstname}` : ''}! Your payment has been received successfully.
        </p>

        {params.txnid && (
          <div className="pay-result-details">
            {params.txnid && <div className="pay-detail-row"><span>Transaction ID</span><strong>{params.txnid}</strong></div>}
            {params.amount && <div className="pay-detail-row"><span>Amount Paid</span><strong>₹{parseFloat(params.amount).toLocaleString('en-IN')}</strong></div>}
            {params.productinfo && <div className="pay-detail-row"><span>Purpose</span><strong>{params.productinfo}</strong></div>}
            {params.email && <div className="pay-detail-row"><span>Email</span><strong>{params.email}</strong></div>}
          </div>
        )}

        {receiptUrl && (
          <>
            <p className="pay-result-note">
              Your receipt should download automatically. If it does not, use the buttons below.
            </p>

            <div style={{ display: "flex", textWrap: "nowrap", gap: "5px" }}>


              <a href={receiptUrl} className="pay-result-btn" style={btnStyle}>
                Download Receipt (PDF)
              </a>

              <button
                type="button"
                className="pay-result-btn"
                style={btnStyle}
                onClick={handlePrint}
                disabled={printing}
              >
                {printing ? 'Preparing…' : 'Print Receipt'}
              </button>
            </div>

            {printError && (
              <p className="pay-result-note" role="alert">{printError}</p>
            )}
          </>
        )}

        <p className="pay-result-note">
          A confirmation will be sent to your registered email. Please keep your Transaction ID for future reference.
        </p>

        <Link href="/" className="pay-result-btn">Return to Home</Link>
      </div>
    </div>
  );
}