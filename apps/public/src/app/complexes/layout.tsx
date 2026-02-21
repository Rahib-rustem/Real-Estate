import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Yaşayış Kompleksləri',
  description: 'Bakıda və Azərbaycanda yeni tikili yaşayış kompleksləri. Qiymətlər, planlar və ətraflı məlumat.',
  openGraph: {
    title: 'Yaşayış Kompleksləri | Apartments.az',
    description: 'Bakıda və Azərbaycanda yeni tikili yaşayış kompleksləri.',
    url: `${baseUrl}/complexes`,
  },
  alternates: {
    canonical: `${baseUrl}/complexes`,
  },
};

export default function ComplexesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
