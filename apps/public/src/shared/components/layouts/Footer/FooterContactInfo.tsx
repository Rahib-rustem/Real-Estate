'use client';

import { PhoneIcon } from './icons/PhoneIcon';
import { EmailIcon } from './icons/EmailIcon';
import { LocationIcon } from './icons/LocationIcon';
import { NewsletterForm } from './NewsletterForm';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ContactItemProps {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}

function ContactItem({ icon, label, children }: ContactItemProps) {
  return (
    <div className="group flex items-start gap-4 transition-all duration-300 hover:translate-y-[-2px]">
      <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl group-hover:scale-110 transition-all duration-300 border border-gray-700/50">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{label}</p>
        <div className="text-white">{children}</div>
      </div>
    </div>
  );
}

export function FooterContactInfo() {
  const { t } = useI18n();
  return (
    <div className="border-b border-gray-800/50 pb-10 mb-10">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
        {/* Phone */}
        <ContactItem
          icon={<PhoneIcon />}
          label={t('footer.phone')}
        >
          <a
            href="tel:+994125269494"
            className="text-lg font-semibold text-white hover:text-green-400 transition-colors duration-200 inline-block"
          >
            (012) 526-94-94
          </a>
        </ContactItem>

        {/* Email */}
        <ContactItem
          icon={<EmailIcon />}
          label={t('footer.email')}
        >
          <a
            href="mailto:info@apartments.az"
            className="text-lg font-semibold text-white hover:text-green-400 transition-colors duration-200 break-all"
          >
            info@apartments.az
          </a>
        </ContactItem>

        {/* Address & Hours */}
        <ContactItem
          icon={<LocationIcon />}
          label={t('footer.address')}
        >
          <p className="text-lg font-semibold text-white mb-2">{t('footer.addressValue')}</p>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{t('footer.workingHours')}</span>
          </div>
        </ContactItem>

        {/* Newsletter Subscription */}
        <div className="lg:col-span-1">
          <NewsletterForm />
        </div>
      </div>
    </div>
  );
}

