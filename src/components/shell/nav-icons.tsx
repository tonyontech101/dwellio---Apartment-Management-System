function solidIcon(path: string) {
  return function NavigationIcon({ className }: { className?: string }) {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
        <path fillRule="evenodd" d={path} />
      </svg>
    );
  };
}

export const LayoutGrid = solidIcon("M3 3h8v10H3zM13 3h8v6h-8zM3 15h8v6H3zM13 11h8v10h-8z");
export const Building2 = solidIcon("M2 21V5l12-3v19H9v-5H7v5zM5 7v2h2V7zm5 0v2h2V7zm-5 4v2h2v-2zm5 0v2h2v-2zm6-3 6 2v11h-6zm2 4v2h2v-2zm0 4v2h2v-2z");
export const Users = solidIcon("M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M1 20a8 7 0 0 1 16 0zM14 5a3.6 3.6 0 1 1 0 5q1.5-2.5 0-5M16 13q7 0 7 7h-4q0-4-3-7");
export const CreditCard = solidIcon("M2 8V6q0-2 2-2h16q2 0 2 2v2zM2 10h20v8q0 2-2 2H4q-2 0-2-2zm3 5v2h6v-2z");
export const Wallet = solidIcon("M2 7q0-2 3-2l13-3v3H6v1h14q2 0 2 2v2h-6a4 4 0 0 0 0 8h6v1q0 2-2 2H5q-3 0-3-3zm14 5h7v4h-7a2 2 0 0 1 0-4");
export const MessageSquareWarning = solidIcon("M2 6q0-3 3-3h14q3 0 3 3v10q0 3-3 3h-9l-6 4v-4q-2 0-2-3zM11 6v6h2V6zm0 8v2h2v-2z");
export const Bell = solidIcon("M3 18v-2q2-2 2-6 0-6 5-7a2 2 0 0 1 4 0q5 1 5 7 0 4 2 6v2zm6 2h6q-3 6-6 0");
export const UserCog = solidIcon("M9 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8M1 21q0-10 12-8v4q0 2 2 4zm14-11h8v6q0 3-4 5-4-2-4-5zm2 3v2h4v-2z");
export const BadgeCheck = solidIcon("M3 3h18v19l-4-2-5 2-5-2-4 2zm3 8 5 5 7-8-2-2-5 6-3-3z");
export const Home = solidIcon("M2 10 12 2l10 8v11h-8v-7h-4v7H2z");
export const ClipboardList = solidIcon("M8 2h8v4H8zM4 4h2v4h12V4h2v18H4zm3 7v2h10v-2zm0 5v2h7v-2z");
export const Wrench = solidIcon("M13 11Q10 1 20 2l-4 4 3 3 4-4q1 9-8 8l-8 9a3 3 0 0 1-5-5z");
export const Layers = solidIcon("M1 8 12 2l11 6-11 6zm0 5 3-2 8 5 8-5 3 2-11 6zm0 5 3-2 8 5 8-5 3 2-11 6z");
export const ShieldCheck = solidIcon("M3 5 12 2l9 3v6q0 8-9 12-9-4-9-12zm3 7 5 5 7-8-2-2-5 6-3-3z");
export const Occupancy = solidIcon("M11 2a10 10 0 1 0 11 11h-6a4 4 0 1 1-5-5zM13 2v9h9a10 10 0 0 0-9-9");
