import { Agency } from '@apartments/shared';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { Modal, Button, EditIcon } from '../../../shared/components';

interface AgencyDetailModalProps {
  agency: Agency;
  onClose: () => void;
  onViewMembers: (agency: Agency) => void;
  onEdit: (agency: Agency) => void;
}

export function AgencyDetailModal({ agency, onClose, onViewMembers, onEdit }: AgencyDetailModalProps) {
  const { t } = useI18n();
  const { hasPermission } = usePermissions();

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={agency.name}
      size="xl"
    >
      <div className="space-y-6">
        <div className="p-6">
          {/* Banner Image */}
          {agency.bannerUrl && (
            <div className="mb-6 rounded-lg overflow-hidden">
              <img 
                src={agency.bannerUrl} 
                alt={agency.name} 
                className="w-full h-64 object-cover"
              />
            </div>
          )}
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Column - Logo and Basic Info */}
            <div className="md:col-span-1">
              {agency.logoUrl ? (
                <div className="mb-4">
                  <img 
                    src={agency.logoUrl} 
                    alt={agency.name} 
                    className="w-full max-w-48 h-48 object-contain bg-gray-50 rounded-lg p-4"
                  />
                </div>
              ) : (
                <div className="w-full max-w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
              )}
              
              <div className="mb-4">
                <span className={`inline-block px-3 py-1 text-sm rounded-full ${
                  agency.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                }`}>
                  {agency.isActive ? t('admin.activeListings') : t('admin.inactiveListings')}
                </span>
              </div>
              
              {agency.members && agency.members.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">{t('agencies.members')}:</p>
                  <p className="text-lg font-semibold text-gray-900">{agency.members.length}</p>
                </div>
              )}
            </div>
            
            {/* Right Column - Details */}
            <div className="md:col-span-2 space-y-4">
              {agency.description && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2">{t('common.description')}</h3>
                  <p className="text-gray-600 whitespace-pre-wrap">{agency.description}</p>
                </div>
              )}
              
              {agency.address && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    {t('common.address')}
                  </h3>
                  <p className="text-gray-600">{agency.address}</p>
                </div>
              )}
              
              {agency.workingHours && (
                <div>
                  <h3 className="text-sm font-semibold text-gray-700 mb-2 flex items-center">
                    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Working Hours
                  </h3>
                  <p className="text-gray-600">{agency.workingHours}</p>
                </div>
              )}
              
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center text-sm text-gray-500">
                  <span>Created: {new Date(agency.createdAt).toLocaleDateString()}</span>
                  {agency.updatedAt && (
                    <span className="ml-4">Updated: {new Date(agency.updatedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
              
              <div className="flex space-x-3 pt-4">
                <Button
                  onClick={() => {
                    onClose();
                    onViewMembers(agency);
                  }}
                  variant="primary"
                >
                  {t('agencies.members')}
                </Button>
                {hasPermission('agencies.update') && (
                  <Button
                    onClick={() => {
                      onClose();
                      onEdit(agency);
                    }}
                    variant="ghost"
                    icon={<EditIcon className="w-4 h-4" />}
                  >
                    {t('common.edit')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
