import { Agency } from '@apartments/shared';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { usePermissions } from '../../../shared/hooks/usePermissions';
import { Card, CardHeader, CardTitle, CardContent, Badge, Button, ViewIcon, UsersIcon, EditIcon, DeleteIcon } from '../../../shared/components';

interface AgencyCardProps {
  agency: Agency;
  onView: (agency: Agency) => void;
  onViewMembers: (agency: Agency) => void;
  onEdit: (agency: Agency) => void;
  onDelete: (agencyId: string) => void;
}

export function AgencyCard({ agency, onView, onViewMembers, onEdit, onDelete }: AgencyCardProps) {
  const { t } = useI18n();
  const { hasPermission } = usePermissions();
  const entityStatus = (agency as any).entityStatus || 'active';
  const hasOwner = !!(agency as any).ownerId;
  const ENTITY_STATUS_LABELS: Record<string, string> = {
    draft: 'Qaralama',
    pending_review: 'Baxışda',
    active: 'Aktiv',
    inactive: 'Deaktiv',
    suspended: 'Dayandırılıb',
  };
  const ENTITY_STATUS_COLORS: Record<string, 'gray' | 'info' | 'success' | 'warning' | 'error'> = {
    draft: 'gray',
    pending_review: 'info',
    active: 'success',
    inactive: 'warning',
    suspended: 'error',
  };

  return (
    <Card 
      hover
      className="cursor-pointer"
      onClick={() => onView(agency)}
    >
      {agency.bannerUrl && (
        <div className="h-32 bg-gray-200 -mx-6 -mt-6 mb-6 relative overflow-hidden rounded-t-xl">
          <img src={agency.bannerUrl} alt={agency.name} className="w-full h-full object-cover" />
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/70 via-black/40 to-transparent">
            <div className="flex flex-wrap gap-1.5 justify-start">
              {['Evlərin satışı', 'Məsləhətləşmə', 'Kommersiya obyektləri', 'İcarə'].map((service) => (
                <span
                  key={service}
                  className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/95 hover:bg-white text-gray-800 border border-white/60 text-xs font-medium shadow-sm transition-all duration-200 whitespace-nowrap"
                >
                  {service}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            {agency.logoUrl ? (
              <img src={agency.logoUrl} alt={agency.name} className="w-12 h-12 rounded-lg object-cover" />
            ) : (
              <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center">
                <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
            )}
            <div>
              <CardTitle>{agency.name}</CardTitle>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <Badge variant={agency.isActive ? 'success' : 'gray'}>
                  {agency.isActive ? t('admin.active') : t('admin.inactive')}
                </Badge>
                {hasOwner && (
                  <Badge variant={ENTITY_STATUS_COLORS[entityStatus] || 'gray'}>
                    {ENTITY_STATUS_LABELS[entityStatus] || entityStatus}
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {agency.description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">{agency.description}</p>
        )}

        {agency.address && (
          <div className="flex items-center text-sm text-gray-600 mb-4">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="truncate">{agency.address}</span>
          </div>
        )}

        <div className="flex gap-1.5 mt-4" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="primary"
            size="xs"
            icon={<ViewIcon className="w-3.5 h-3.5" />}
            onClick={() => onView(agency)}
            className="flex-1 whitespace-nowrap text-xs"
            responsive
            tooltip={t('common.view')}
          >
            {t('common.view')}
          </Button>
          <Button
            variant="secondary"
            size="xs"
            icon={<UsersIcon className="w-3.5 h-3.5" />}
            onClick={() => onViewMembers(agency)}
            className="whitespace-nowrap text-xs"
            responsive
            tooltip={t('agencies.members')}
          >
            {t('agencies.members')}
          </Button>
          {hasPermission('agencies.update') && (
            <Button
              variant="ghost"
              size="xs"
              icon={<EditIcon className="w-3.5 h-3.5" />}
              onClick={() => onEdit(agency)}
              className="whitespace-nowrap text-xs"
              responsive
              tooltip={t('common.edit')}
            >
              {t('common.edit')}
            </Button>
          )}
          {hasPermission('agencies.delete') && (
            <Button
              variant="danger"
              size="xs"
              icon={<DeleteIcon className="w-3.5 h-3.5" />}
              onClick={() => onDelete(agency.id)}
              className="whitespace-nowrap text-xs"
              responsive
              tooltip={t('common.delete')}
            >
              {t('common.delete')}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
