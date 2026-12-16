import { useEffect, useState } from 'react';
import CreateVendor from './CreateVendor';
import { getVendorOnboardingExpiry } from '../data/vendorOnboardingStore';
import './VendorOnboarding.css';

export default function VendorOnboarding({ token }) {
  const [expiresAt, setExpiresAt] = useState(() => getVendorOnboardingExpiry(token));
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const timer = window.setTimeout(() => setExpiresAt(null), Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt]);

  if (!expiresAt) {
    return (
      <main className="vendor-onboarding-page">
        <section className="vendor-onboarding-state">
          <h1>Link expired</h1>
        </section>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="vendor-onboarding-page">
        <section className="vendor-onboarding-state">
          <h1>Thank you</h1>
          <p>Your vendor information has been submitted.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="vendor-onboarding-page">
      <CreateVendor publicOnboarding onBack={() => setSubmitted(true)} />
    </main>
  );
}
