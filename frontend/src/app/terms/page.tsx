import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-6 py-12">
        <div className="mb-8">
          <Link href="/" className="text-primary text-sm hover:underline">← Back to MealBoard</Link>
        </div>

        <h1 className="text-4xl font-bold mb-2">Terms of Service</h1>
        <p className="text-muted-foreground mb-10">Last updated: April 9, 2026</p>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed">

          <section>
            <h2 className="text-xl font-semibold mb-3">1. Acceptance of Terms</h2>
            <p>By accessing or using MealBoard ("the Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Description of Service</h2>
            <p>MealBoard is a collaborative meal planning platform that allows users to plan meals, manage grocery lists, and coordinate with household members or groups ("Circles"). The Service is offered on a subscription basis at $5.99 per month following a 7-day free trial.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Account Registration</h2>
            <p>You must provide accurate and complete information when creating an account. You are responsible for maintaining the security of your password. You must notify us immediately of any unauthorized use of your account. You must be at least 13 years old to use the Service.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Subscription and Billing</h2>
            <p>The Service is billed monthly at $5.99/month after a 7-day free trial. Your subscription automatically renews unless canceled before the renewal date. All payments are processed securely through Stripe. Refunds are handled on a case-by-case basis — contact us within 7 days of a charge for a refund request. You may cancel your subscription at any time through your Billing page.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. User Content</h2>
            <p>You retain ownership of content you post (recipes, photos, messages). By posting content, you grant MealBoard a non-exclusive license to store and display that content to you and your Circle members. You are solely responsible for content you post. Do not post content that is illegal, harmful, or violates others' rights.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Prohibited Uses</h2>
            <p>You agree not to: use the Service for any unlawful purpose; attempt to gain unauthorized access to any part of the Service; upload malicious code or content; harass, abuse, or harm other users; resell or commercially exploit the Service without permission.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Termination</h2>
            <p>We reserve the right to suspend or terminate your account at any time for violations of these Terms. You may delete your account at any time by contacting us.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Disclaimer of Warranties</h2>
            <p>The Service is provided "as is" without warranties of any kind. We do not guarantee that the Service will be uninterrupted, error-free, or meet your specific requirements.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">9. Limitation of Liability</h2>
            <p>MealBoard shall not be liable for any indirect, incidental, or consequential damages arising from your use of the Service. Our total liability shall not exceed the amount you paid us in the 3 months prior to the claim.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">10. Changes to Terms</h2>
            <p>We may update these Terms at any time. Continued use of the Service after changes constitutes acceptance of the new Terms.</p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">11. Contact</h2>
            <p>For questions about these Terms, contact us at <span className="text-primary">support@mealboard.app</span>.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
