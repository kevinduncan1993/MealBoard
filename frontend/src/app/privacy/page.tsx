import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-8">
          <Link href="/" className="text-primary text-sm hover:underline">← Back to MealBoard</Link>
        </div>

        <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-10">Last updated: April 9, 2026</p>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. Information We Collect</h2>
            <p><strong>Account information:</strong> Email address, username, and password (hashed — never stored in plain text).</p>
            <p className="mt-2"><strong>Profile information:</strong> Profile photo, dietary preferences, and allergies you voluntarily provide.</p>
            <p className="mt-2"><strong>Usage data:</strong> Recipes, meal plans, grocery lists, posts, and messages you create within the Service.</p>
            <p className="mt-2"><strong>Payment information:</strong> Billing is handled entirely by Stripe. We never store your card details.</p>
            <p className="mt-2"><strong>Technical data:</strong> IP address, browser type, and device information collected automatically for security and analytics.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. How We Use Your Information</h2>
            <p>We use your information to: provide and improve the Service; process payments; send account-related emails (password resets, billing notices); respond to support requests; and detect and prevent fraud or abuse.</p>
            <p className="mt-2">We do <strong>not</strong> sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Data Sharing</h2>
            <p>We share data only with:</p>
            <ul className="list-disc ml-5 mt-2 space-y-1">
              <li><strong>Circle members</strong> — content you post within a Circle is visible to its members.</li>
              <li><strong>Stripe</strong> — for payment processing. See <a href="https://stripe.com/privacy" className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">Stripe's Privacy Policy</a>.</li>
              <li><strong>Resend</strong> — for sending transactional emails.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Messages and Content</h2>
            <p>Direct messages are automatically deleted after 24 hours. Recipes, posts, and grocery lists are retained until you delete them or close your account.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Data Retention</h2>
            <p>We retain your account data for as long as your account is active. When you delete your account, your personal data is deleted within 30 days, except where we are required to retain it by law.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Security</h2>
            <p>We use industry-standard security practices including bcrypt password hashing, JWT authentication, HTTPS encryption, and secure database access controls. No method of transmission is 100% secure — use a strong, unique password.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Your Rights</h2>
            <p>You have the right to: access the personal data we hold about you; correct inaccurate data; request deletion of your account and data; export your data. Contact us at <span className="text-primary">support@mealboard.app</span> to exercise these rights.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Cookies</h2>
            <p>We use only essential cookies for authentication (JWT tokens stored in localStorage). We do not use advertising or tracking cookies.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Children's Privacy</h2>
            <p>The Service is not directed at children under 13. We do not knowingly collect personal information from children under 13.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of significant changes by email or a notice within the app.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Contact</h2>
            <p>For privacy questions or data requests, contact us at <span className="text-primary">support@mealboard.app</span>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
