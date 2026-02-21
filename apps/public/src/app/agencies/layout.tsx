import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Agentliklər',
  description: 'Azərbaycanda fəaliyyət göstərən daşınmaz əmlak agentlikləri. Etibarlı agentliklər və onların elanları.',
  openGraph: {
    title: 'Agentliklər | Apartments.az',
    description: 'Azərbaycanda fəaliyyət göstərən daşınmaz əmlak agentlikləri.',
    url: `${baseUrl}/agencies`,
  },
  alternates: {
    canonical: `${baseUrl}/agencies`,
  },
};

export default function AgenciesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
