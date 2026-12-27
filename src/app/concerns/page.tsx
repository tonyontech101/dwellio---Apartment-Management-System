import { redirect } from 'next/navigation';

export default function LegacyConcernsRedirect() {
  redirect('/owner/concerns');
}
