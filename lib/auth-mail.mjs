// Export only. Supabase sends these independently of the app mail transport.
// Keep the provider's verification URL intact, including the redirect chosen by the app.
import { mail } from './branded-mail.mjs';

const links = [
  ['confirmation','Confirm your email','Confirm this email address to finish creating your PropLogAI account.','Confirm email'],
  ['recovery','Reset your password','Use this secure link to choose a new password for your PropLogAI account. Your password stays the same until you change it.','Reset password'],
  ['email_change','Confirm your email change','Confirm the requested change to your PropLogAI email address. You may also need to confirm from your other inbox.','Confirm change'],
  ['invite','Your PropLogAI invitation','You’ve been invited to join PropLogAI. Follow the link to set up your account.','Accept invitation'],
  ['magic_link','Sign in to PropLogAI','Use this single-use link to sign in. Keep the link private.','Sign in securely'],
];
const notices = [
  ['password_changed','Your password changed'],
  ['email_changed','Your email address changed'],
  ['phone_changed','Your phone number changed'],
  ['identity_linked','A sign-in method was linked'],
  ['identity_unlinked','A sign-in method was removed'],
  ['mfa_factor_enrolled','A verification method was added'],
  ['mfa_factor_unenrolled','A verification method was removed'],
];

export function authTemplates() {
  const result = {};
  for (const [key,title,copy,button] of links) {
    result[key] = mail({subject:key==='magic_link'?title:title+' — PropLogAI',category:'Account access',title,
      blocks:[copy],action:[button,'{{ .ConfirmationURL }}'],
      note:"If you didn't expect this email, ignore it. Never forward this link."});
  }
  result.reauthentication = mail({category:'Account security',subject:'Your PropLogAI security code',
    title:'Confirm your identity',blocks:['Enter this code in PropLogAI to continue.',{code:'{{ .Token }}'}],
    note:"Never share your code. If you didn't request it, ignore this email."});
  for (const [key,title] of notices) {
    result[key] = mail({category:'Account security',subject:title+' — PropLogAI',title,
      blocks:['We recorded this change on your PropLogAI account. If you made the change, no action is needed.',
        {title:'Don’t recognize this change?',copy:'Open PropLogAI directly and review your account security. Contact support immediately if you need help.'}]});
  }
  return result;
}
