import { SignupOptions } from '@/components/landing/RegistrationInsights';
export const metadata = {
  title: 'Sign In — PropLogAI',
  description: 'Sign in to your PropLogAI trading journal.',
  robots: 'noindex',
};
export default function LoginLayout({ children }) {
  return <SignupOptions enabled={process.env.MARKETING_SIGNUP_ENABLED==='true'}>{children}</SignupOptions>;
}
