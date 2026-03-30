import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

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
