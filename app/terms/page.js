export const revalidate = 86400; // Revalidate daily (for copyright year)

import StudioSurface from '@/components/layout/StudioSurface';
import Link from 'next/link';
import LandingFooter from '@/components/landing/LandingFooter';
import LandingNav from '@/components/landing/LandingNav';

const gradientText = {
  background: 'linear-gradient(120deg,#a78bfa,#22d3ee)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
};

function Section({ title, children }) {
  return (
    <section className="mb-10">
      <h2 className="mb-4 text-lg font-semibold text-white">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-white/70">{children}</div>
    </section>
  );
}

function Ul({ items }) {
  return (
    <ul className="ml-4 list-disc space-y-1 text-white/70">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

export default function TermsPage() {
  return (
    <StudioSurface kind="reading">
      <>
    <LandingNav />
    <div
      className="min-h-screen px-4 py-16 text-white"
      style={{ background: '#07070b', fontFamily: 'Poppins, sans-serif' }}
    >
      <div className="mx-auto max-w-3xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-sm text-cyan-400 transition-opacity hover:opacity-80"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          Back to PropLogAI
        </Link>

        <div className="mb-12">
          <h1 className="mb-3 text-3xl font-bold" style={gradientText}>
            Terms of Service
          </h1>
          <p className="text-sm text-white/55">Last updated: June 25, 2026</p>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            Please read these Terms of Service (&quot;Terms&quot;) carefully before using
            PropLogAI (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;), accessible at{' '}
            <a
              href="https://proplogai.com"
              className="text-cyan-400 hover:opacity-80"
              target="_blank"
              rel="noopener noreferrer"
            >
              proplogai.com
            </a>{' '}
            (the &quot;Service&quot;).
          </p>
        </div>

        <div className="mb-10 h-px bg-white/10" />

        <div className="mb-10 rounded-2xl border border-amber-400/30 bg-amber-400/[0.06] p-5">
          <p className="mb-1 text-sm font-semibold text-amber-400">
            Important: Not Financial Advice
          </p>
          <p className="text-sm leading-relaxed text-white/70">
            PropLogAI is an educational journaling and self-reflection tool. Nothing on this
            platform — including AI-generated coaching, pattern analysis, performance statistics,
            or any other content — constitutes financial advice, investment advice, trading
            recommendations, or any form of regulated financial service. You are solely
            responsible for your own trading decisions. Past journaled performance is not
            indicative of future results. Always conduct your own research and, where appropriate,
            consult a licensed financial professional.
          </p>
        </div>

        <Section title="1. Acceptance of Terms">
          <p>
            By accessing or using the Service you confirm that you are at least 18 years old,
            have read and understood these Terms, and agree to be bound by them. If you are using
            the Service on behalf of an organisation, you represent that you have the authority
            to bind that organisation to these Terms.
          </p>
          <p>
            If you do not agree to these Terms, you must not access or use the Service.
          </p>
        </Section>

        <Section title="2. Description of Service">
          <p>
            PropLogAI is an AI-powered trading journal designed for prop firm traders and
            independent retail traders. The Service allows you to:
          </p>
          <Ul
            items={[
              'Log and review your trades, including entry/exit prices, P&L, and instrument details.',
              'Write journal entries and attach emotion tags, mistake tags, and screenshots to trades.',
              'Receive AI-generated coaching insights from Propol, your AI Trading Performance Coach, which analyses your journaled behaviour, emotions, discipline, and adherence to your own trading plan to highlight recurring patterns.',
              'View performance statistics, an equity curve, and a trade calendar.',
            ]}
          />
          <p>
            The Service is an educational self-improvement tool. Propol (the AI Trading
            Performance Coach) analyses your journal, trading behaviour, emotions, discipline,
            and adherence to your own trading plan. It does not provide financial, investment,
            or trading advice. All AI analysis is generated automatically based solely on the
            data you provide. It does not account for live market conditions, real-time risk,
            or your personal financial situation.
          </p>
        </Section>

        <Section title="3. Not Financial Advice">
          <p>
            PropLogAI is not a financial adviser, broker, dealer, or investment adviser. The
            Service and all content within it — including but not limited to AI coaching
            responses, statistical summaries, pattern identifications, and any commentary — are
            provided purely for educational and informational purposes.
          </p>
          <p>
            Nothing in the Service should be construed as a solicitation, recommendation, or
            endorsement to buy, sell, or hold any financial instrument. Prop firm trading carries
            substantial risk of loss. You acknowledge that:
          </p>
          <Ul
            items={[
              'Trading decisions are made entirely at your own discretion and risk.',
              'AI coaching reflects patterns in your historical journal data only and is not forward-looking financial guidance.',
              'PropLogAI bears no responsibility for trading losses incurred as a result of actions influenced by the Service.',
              'You should comply with all rules set by your prop firm and applicable financial regulations in your jurisdiction.',
            ]}
          />
        </Section>

        <Section title="4. User Accounts and Responsibilities">
          <p>
            To use the Service you must create an account using an email address and password or
            via Google OAuth. You are responsible for:
          </p>
          <Ul
            items={[
              'Maintaining the confidentiality of your login credentials.',
              'All activity that occurs under your account.',
              'Providing accurate and current information when creating or updating your account.',
              'Notifying us immediately at support@proplogai.com if you suspect unauthorised access to your account.',
            ]}
          />
          <p>
            You must not share your account credentials with any other person. Each account is for
            the sole use of the individual who registered it. Account sharing — including sharing
            access with other traders, teammates, or third-party services acting on your behalf —
            is not permitted without our express written consent.
          </p>
          <p>
            We reserve the right to suspend or terminate accounts that we reasonably believe are
            being shared, compromised, or used in violation of these Terms.
          </p>
        </Section>

        <Section title="5. Acceptable Use">
          <p>
            You agree to use the Service only for lawful purposes and in a manner consistent with
            these Terms. You must not:
          </p>
          <Ul
            items={[
              'Use the Service in any way that violates applicable local, national, or international law or regulation.',
              "Upload or transmit any content that is unlawful, harmful, threatening, abusive, defamatory, or otherwise objectionable.",
              "Attempt to gain unauthorised access to any part of the Service, its infrastructure, or other users' data.",
              'Use automated scripts, bots, or scraping tools to extract data from the Service without our prior written consent.',
              'Abuse AI analysis endpoints by sending artificially constructed or synthetic data in an attempt to manipulate, overload, or exploit the AI system.',
              'Reverse-engineer, decompile, or attempt to extract the source code of the Service.',
              'Resell, sublicense, or commercially exploit the Service or its outputs without our express written permission.',
              'Impersonate any person or entity or misrepresent your affiliation with any person or entity.',
              'Introduce malicious code, viruses, or other harmful material into the Service.',
            ]}
          />
          <p>
            We reserve the right to investigate and take appropriate action — including suspending
            or terminating your account — if we determine, in our sole discretion, that you have
            violated this acceptable use policy.
          </p>
        </Section>

        <Section title="6. Your Content">
          <p>
            You retain ownership of all trade data, journal entries, screenshots, and other
            content you submit to the Service (&quot;Your Content&quot;). By submitting content
            you grant PropLogAI a limited, non-exclusive, royalty-free licence to store,
            process, and display Your Content solely for the purpose of providing the Service to
            you.
          </p>
          <p>
            You are solely responsible for Your Content. You represent and warrant that you have
            all rights necessary to submit Your Content and that it does not violate any
            applicable law or third-party rights.
          </p>
          <p>
            We do not use Your Content to train general-purpose AI models or share it with third
            parties for commercial purposes beyond what is described in our{' '}
            <Link href="/privacy" className="text-cyan-400 hover:opacity-80">
              Privacy Policy
            </Link>
            .
          </p>
        </Section>

        <Section title="7. Intellectual Property">
          <p>
            The Service, including its design, codebase, AI prompting systems, branding, and all
            content created by PropLogAI (excluding Your Content), is the exclusive property of
            PropLogAI and is protected by applicable intellectual property laws.
          </p>
          <p>
            Nothing in these Terms transfers any intellectual property rights in the Service to
            you. You are granted a limited, revocable, non-exclusive, non-transferable licence to
            access and use the Service for personal, non-commercial purposes in accordance with
            these Terms.
          </p>
          <p>
            &quot;PropLogAI&quot;, the PropLogAI logo, and any other product or service names
            displayed on the Service are trademarks or trade dress of PropLogAI. You may not use
            our trademarks without our prior written permission.
          </p>
        </Section>

        <Section title="8. Limitation of Liability">
          <p>
            To the fullest extent permitted by applicable law, PropLogAI and its founders,
            employees, contractors, and affiliates shall not be liable for any indirect,
            incidental, special, consequential, punitive, or exemplary damages, including but not
            limited to:
          </p>
          <Ul
            items={[
              'Loss of profits or trading capital resulting from decisions influenced by the Service.',
              'Loss of data resulting from technical failures, accidental deletion, or third-party service outages.',
              'Unauthorized access to your account or data.',
              'Any interruption, suspension, or discontinuation of the Service.',
              'Errors or inaccuracies in AI-generated analysis or coaching outputs.',
            ]}
          />
          <p>
            In jurisdictions that do not allow the exclusion or limitation of certain damages,
            our liability is limited to the maximum extent permitted by law. In no event shall our
            total aggregate liability to you for all claims arising out of or relating to the
            Service exceed the greater of (a) the total amount you paid us in the 12 months
            preceding the claim or (b) USD $50.
          </p>
          <p>
            The Service is provided &quot;as is&quot; and &quot;as available&quot; without
            warranties of any kind, either express or implied, including but not limited to
            warranties of merchantability, fitness for a particular purpose, and
            non-infringement.
          </p>
        </Section>

        <Section title="9. Termination">
          <p>
            You may stop using the Service and delete your account at any time from your account
            settings. Upon account deletion, your data will be removed in accordance with our{' '}
            <Link href="/privacy" className="text-cyan-400 hover:opacity-80">
              Privacy Policy
            </Link>
            .
          </p>
          <p>
            We reserve the right to suspend or permanently terminate your access to the Service,
            with or without notice, if we determine that you have violated these Terms, engaged in
            fraudulent or abusive behaviour, or for any other reason at our sole discretion.
          </p>
          <p>
            Upon termination, all licences granted to you under these Terms will immediately cease.
            Sections that by their nature should survive termination — including Sections 3, 7, 8, 10,
            11, and 12 — shall survive.
          </p>
        </Section>

        <Section title="10. Referral Program and Credits">
          <p>
            PropLogAI offers a referral program that rewards users with platform credits
            (&quot;Credits&quot;). By participating in the referral program, you agree to the
            following terms:
          </p>
          <Ul
            items={[
              'Credits are earned when a referred user signs up via your referral link and logs at least 3 trades. Both the referrer and the referred user receive $1 in Credits.',
              'Credits can only be redeemed within the PropLogAI platform for Pro subscription discounts, premium feature access, and other platform services as they become available.',
              'Credits are non-transferable. You may not sell, trade, gift, or transfer Credits to another user or third party.',
              'Credits are not redeemable for cash, cryptocurrency, or any form of monetary withdrawal. Credits have no cash value outside the PropLogAI platform.',
              'PropLogAI reserves the right to modify, suspend, or terminate the referral program and adjust Credit values at any time, with reasonable notice to users.',
              'Abuse of the referral program — including creating fake accounts, self-referrals, or any form of manipulation — will result in forfeiture of all Credits and may lead to account termination.',
              'Credits do not expire as long as your account remains active and in good standing.',
            ]}
          />
        </Section>


        <Section title="11. Subscriptions and Billing">
          <p className="mb-3 text-sm text-white/70">
            PropLogAI offers two plans: Basic (free) and Elite (paid subscription). Elite subscriptions are billed on a recurring monthly or annual basis.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm text-white/70 mb-3">
            <li>All new Elite subscriptions include a 14-day free trial.</li>
            <li>After the trial, your payment method is charged automatically at the start of each billing cycle.</li>
            <li>Subscription prices are listed on our <a href="/pricing" className="text-cyan-400 hover:underline">pricing page</a> and may change with notice.</li>
            <li>You can cancel at any time from Settings. Cancellation takes effect at the end of the current billing period.</li>
          </ul>
        </Section>

        <Section title="12. Payment Processing">
          <p className="mb-3 text-sm text-white/70">
            All payments are processed by <strong className="text-white">Razorpay</strong>, a third-party payment gateway. PropLogAI does not store your credit card number, bank account details, or other sensitive payment information.
          </p>
          <p className="text-sm text-white/70">
            By subscribing, you agree to Razorpay's terms of service and authorize recurring charges to your chosen payment method. You are responsible for keeping your payment information current.
          </p>
        </Section>

        <Section title="13. Refunds and Cancellations">
          <p className="mb-3 text-sm text-white/70">
            Please refer to our <a href="/refund-policy" className="text-cyan-400 hover:underline">Refund Policy</a> for full details on cancellations, refunds, and billing disputes.
          </p>
          <p className="text-sm text-white/70">
            In summary: a 14-day free trial is provided; refunds after the trial are considered on a case-by-case basis for billing errors or extended service unavailability; no partial refunds are given for unused subscription time.
          </p>
        </Section>

        <Section title="14. Changes to Terms">
          <p>
            We may revise these Terms at any time. When we make material changes we will update
            the &quot;Last updated&quot; date at the top of this page and notify you via email or
            a prominent in-app notice at least 14 days before the new Terms take effect.
          </p>
          <p>
            Your continued use of the Service after the effective date of any changes constitutes
            your acceptance of the revised Terms. If you do not agree to the revised Terms, you
            must stop using the Service before the changes take effect.
          </p>
        </Section>

        <Section title="15. Governing Law and Disputes">
          <p>
            These Terms are governed by and construed in accordance with applicable law. Any
            disputes arising out of or relating to these Terms or the Service shall be resolved
            through good-faith negotiation between the parties. If the dispute cannot be resolved
            informally, it shall be submitted to the courts of competent jurisdiction under
            applicable law.
          </p>
          <p>
            If any provision of these Terms is found to be invalid or unenforceable, the remaining
            provisions will continue in full force and effect.
          </p>
        </Section>

        <Section title="16. Contact Us">
          <p>
            If you have questions about these Terms or need to report a violation, please contact
            us at:
          </p>
          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <p className="font-semibold text-white">PropLogAI</p>
            <p className="mt-1">
              Email:{' '}
              <a
                href="mailto:support@proplogai.com"
                className="text-cyan-400 hover:opacity-80"
              >
                support@proplogai.com
              </a>
            </p>
          </div>
        </Section>

        <div className="mt-12 border-t border-white/10 pt-8 text-center text-xs text-white/40">
          <p>
            &copy; {new Date().getFullYear()} PropLogAI. All rights reserved.{' '}
            <Link href="/privacy" className="text-cyan-400 hover:opacity-80">
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </div>
    <LandingFooter />
    </>
    </StudioSurface>
  );
}