import { redirect } from 'next/navigation';

export default function LegacyFinancesRedirect() {
  redirect('/owner/finances');
}
