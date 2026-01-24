'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { getMyBusinessApplications, type BusinessApplication } from '@/shared/libs/api';

interface BiznesTabViewProps {
  userType?: string;
}

export function BiznesTabView({ userType }: BiznesTabViewProps) {
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadApplications() {
      try {
        const data = await getMyBusinessApplications();
        setApplications(data);
      } catch (err) {
        console.error('Error loading business applications:', err);
      } finally {
        setLoading(false);
      }
    }
    loadApplications();
  }, []);

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    );
  }

  const pendingApplication = applications.find(a => a.status === 'pending');
  const approvedApplication = applications.find(a => a.status === 'approved');

  // User already has business access (approved or is agent)
  if (approvedApplication || userType === 'agent') {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-green-100 rounded-lg">
            <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Biznes hesabınız aktiv</h2>
            <p className="text-sm text-gray-600">
              {approvedApplication?.serviceType === 'agency' || userType === 'agent'
                ? 'Agentlik'
                : 'Yaşayış Kompleksi'}
              {approvedApplication?.companyName ? ` — ${approvedApplication.companyName}` : ''}
            </p>
          </div>
        </div>
        <p className="text-gray-600">
          Paketlər və promosyonlar bölməsindən biznes xidmətlərinizdən istifadə edə bilərsiniz.
        </p>
      </div>
    );
  }

  // User has a pending application
  if (pendingApplication) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-yellow-100 rounded-lg">
            <svg className="w-6 h-6 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Müraciətiniz baxılır</h2>
            <p className="text-sm text-gray-600">Gözləmə müddəti: 1-3 iş günü</p>
          </div>
        </div>
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Şirkət adı:</span>
              <p className="font-medium text-gray-900">{pendingApplication.companyName}</p>
            </div>
            <div>
              <span className="text-gray-500">Xidmət növü:</span>
              <p className="font-medium text-gray-900">
                {pendingApplication.serviceType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi'}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Əlaqə nömrəsi:</span>
              <p className="font-medium text-gray-900">{pendingApplication.mobileNumber}</p>
            </div>
            <div>
              <span className="text-gray-500">E-poçt:</span>
              <p className="font-medium text-gray-900">{pendingApplication.email}</p>
            </div>
          </div>
        </div>
        <p className="mt-4 text-sm text-gray-500">
          Müraciətiniz təsdiqləndikdən sonra biznes funksionallığı aktiv olacaq.
        </p>
      </div>
    );
  }

  // No application - show info and apply button
  return (
    <div className="bg-white rounded-lg shadow-sm p-8">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        Biznes səhifəsi yaradın
      </h2>
      <p className="text-gray-600 mb-6">
        Agentlik və ya Yaşayış Kompleksi səhifəsi yaradaraq biznesinizi böyüdün.
        Brendləşdirilmiş səhifə, xüsusi nişanlar, paketlər və daha çoxu.
      </p>

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        <div className="p-4 bg-blue-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <h3 className="font-semibold text-gray-900">Yaşayış Kompleksi</h3>
          </div>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Brendləşdirilmiş səhifə</li>
            <li>• "Kompleks" nişanı elanlarda</li>
            <li>• Paketlər və xidmətlər</li>
          </ul>
        </div>

        <div className="p-4 bg-green-50 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <h3 className="font-semibold text-gray-900">Agentlik</h3>
          </div>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Brendləşdirilmiş səhifə</li>
            <li>• "Agentlik" nişanı elanlarda</li>
            <li>• Elan balansı və kvotası</li>
          </ul>
        </div>
      </div>

      <Link
        href="/business/apply"
        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Biznes üçün müraciət et
      </Link>
    </div>
  );
}
