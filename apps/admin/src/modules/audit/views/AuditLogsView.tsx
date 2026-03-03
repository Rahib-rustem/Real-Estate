import { useState, useEffect, useMemo } from 'react';
import { getAuditLogs } from '../../../lib/api';
import { AuditLog } from '@apartments/shared';
import { useI18n } from '../../../shared/contexts/I18nContext';
import { PageHeader, DataTable, Card, Badge, Input, Select, Button, Skeleton, type Column, SearchIcon, DownloadIcon, XIcon } from '../../../shared/components';
import { downloadCSV, type ExportColumn } from '../../../shared/utils/export';
import { getApiErrorMessage } from '../../../shared/utils/apiError';
import { usePagedQuery } from '../../../shared/hooks/usePagedQuery';
import { useDebouncedValue } from '../../../shared/hooks/useDebouncedValue';

export function AuditLogsView() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebouncedValue(searchTerm, 300);
  const [filterAction, setFilterAction] = useState<string>('all');
  const [exporting, setExporting] = useState(false);
  const { page, setPage, pageSize: limit, setPageSize: setLimit } = usePagedQuery({ initialPageSize: 10 });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    loadLogs();
  }, [page, limit]);

  async function loadLogs() {
    try {
      setLoading(true);
      setError(null);
      const response = await getAuditLogs(undefined, undefined, limit, page);
      setLogs(response.data);
      setTotal(response.total);
    } catch (err) {
      setError(getApiErrorMessage(err, t('errors.generic')));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const translateAction = (action: string): string => {
    if (action.includes('approved')) return t('admin.actionApproved');
    if (action.includes('rejected')) return t('admin.actionRejected');
    if (action.includes('created')) return t('admin.actionCreated');
    if (action.includes('updated')) return t('admin.actionUpdated');
    if (action.includes('deleted')) return t('admin.actionDeleted');
    return action;
  };

  const translateEntityType = (entityType: string): string => {
    const entityMap: Record<string, string> = {
      listing: t('admin.entityListing'),
      agency: t('admin.entityAgency'),
      user: t('admin.entityUser'),
      admin: t('admin.entityAdmin'),
      admin_user: t('admin.entityAdminUser'),
      role: t('admin.entityRole'),
      permission: t('admin.entityPermission'),
    };
    return entityMap[entityType] || entityType;
  };

  const getCategoryLabel = (category: string): string => {
    // Map category values to translation keys
    const categoryMap: Record<string, string> = {
      'all': t('listings.categoryApartments'), // Default fallback
      'apartments': t('listings.categoryApartments'),
      'houses': t('listings.categoryHouses'),
      'new_construction': t('listings.categoryNewConstruction'),
      'old_construction': t('listings.categoryOldConstruction'),
      'commercial': t('listings.categoryCommercial'),
      'garage': t('listings.garage'), // Qaraj
      'office': t('listings.office'), // Ofis
      'object': t('listings.categoryObject'),
      'land': t('listings.categoryLand'),
    };
    return categoryMap[category?.toLowerCase()] || category || '-';
  };

  const getActionBadgeVariant = (action: string): 'primary' | 'success' | 'error' | 'warning' | 'gray' => {
    if (action.includes('approved')) return 'success';
    if (action.includes('rejected')) return 'error';
    if (action.includes('created')) return 'primary';
    if (action.includes('updated')) return 'warning';
    if (action.includes('deleted')) return 'gray';
    return 'gray';
  };

  const getActionIcon = (action: string) => {
    if (action.includes('approved')) return '✓';
    if (action.includes('rejected')) return '✕';
    if (action.includes('created')) return '+';
    if (action.includes('updated')) return '↻';
    if (action.includes('deleted')) return '−';
    return '•';
  };

  const uniqueActions = Array.from(new Set(logs.map((log) => log.action)));

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      debouncedSearch === '' ||
      log.action.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      log.entityType.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      log.entityId.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      log.actorId.toLowerCase().includes(debouncedSearch.toLowerCase());

    const matchesFilter = filterAction === 'all' || log.action === filterAction;

    return matchesSearch && matchesFilter;
  });

  const exportColumns: ExportColumn<AuditLog>[] = [
    { 
      key: 'createdAt', 
      label: t('admin.when'), 
      render: (_, log) => formatDateTime(log.createdAt || log.timestamp) 
    },
    { 
      key: 'actionDescription', 
      label: t('admin.actionLabel'), 
      render: (_, log) => log.actionDescription || `${translateEntityType(log.entityType)} ${translateAction(log.action)}` 
    },
    { 
      key: 'module', 
      label: t('admin.moduleLabel'), 
      render: (value) => value || '-' 
    },
    { 
      key: 'action', 
      label: t('common.actionType'), 
      render: (value) => translateAction(value as string) 
    },
    { 
      key: 'entityName', 
      label: t('admin.subject'), 
      render: (_, log) => log.entityName || translateEntityType(log.entityType) 
    },
    { 
      key: 'actorName', 
      label: t('admin.who'), 
      render: (_, log) => log.actorName || log.actorId || t('common.unknown') 
    },
    { 
      key: 'actorId', 
      label: t('admin.actor') + ' ID', 
      render: (value) => value || '-' 
    },
    { 
      key: 'entityType', 
      label: t('admin.entityType'), 
      render: (value) => translateEntityType(value as string) 
    },
    { 
      key: 'entityId', 
      label: t('admin.entityId') 
    },
  ];

  async function handleExport() {
    try {
      setExporting(true);
      const filename = `audit-logs-${new Date().toISOString().split('T')[0]}`;
      downloadCSV(filteredLogs, exportColumns, filename);
    } catch (err: any) {
      console.error('Export error:', err);
    } finally {
      setExporting(false);
    }
  }

  // Format date/time for display
  const formatDateTime = (date: Date | string | undefined): string => {
    if (!date) return '-';
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleString('az-AZ', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Format relative time (e.g., "2 minutes ago")
  const formatRelativeTime = (date: Date | string | undefined): string => {
    if (!date) return '-';
    const d = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t('common.justNow');
    if (diffMins < 60) return t('common.minutesAgo', { count: diffMins });
    if (diffHours < 24) return t('common.hoursAgo', { count: diffHours });
    if (diffDays < 7) return t('common.daysAgo', { count: diffDays });
    return formatDateTime(d);
  };

  const columns: Column<AuditLog>[] = useMemo(() => [
    {
      key: 'actionDescription',
      label: t('admin.actionLabel'),
      render: (_, log) => {
        // Display: ONLY Entity Image + Entity Name (NO action, NO actor, NO time)
        const entityName = (log as any).entityName || translateEntityType(log.entityType);
        const entityImage = (log as any).entityImage;
        
        return (
          <div className="flex items-center gap-3">
            {entityImage && (
              <div className="flex-shrink-0">
                <img
                  src={entityImage}
                  alt={entityName}
                  className="w-10 h-10 rounded-lg object-cover border border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900">
                <span className="font-semibold">{entityName}</span>
              </div>
            </div>
          </div>
        );
      },
      sortable: true,
    },
    {
      key: 'module',
      label: t('admin.moduleLabel'),
      render: (value) => {
        if (!value) return <span className="text-gray-400">-</span>;
        const moduleNames: Record<string, string> = {
          'listings': t('admin.moduleListings'),
          'users': t('admin.moduleUsers'),
          'agencies': t('admin.moduleAgencies'),
          'admin_users': t('admin.moduleAdminUsers'),
          'roles': t('admin.moduleRoles'),
          'permissions': t('admin.moduleRoles'), // Same as roles
          'transactions': t('admin.moduleTransactions'),
          'promotions': t('admin.modulePromotions'),
          'locations': t('admin.moduleLocations'),
          'residential_complexes': t('admin.moduleResidentialComplexes'),
          'support_tickets': t('admin.moduleSupportTickets'),
          'system': t('admin.moduleSystem'),
          'other': t('admin.moduleSystem'),
        };
        return (
          <Badge variant="gray">
            {moduleNames[value as string] || value}
          </Badge>
        );
      },
    },
    {
      key: 'action',
      label: t('common.actionType'),
      render: (value) => (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{getActionIcon(value as string)}</span>
          <Badge variant={getActionBadgeVariant(value as string)}>
            {translateAction(value as string)}
          </Badge>
        </div>
      ),
    },
    {
      key: 'entity',
      label: t('admin.subject'),
      render: (_, log) => {
        const entityDetails = (log as any).entityDetails;
        const entityType = log.entityType?.toLowerCase();
        
        // Render detailed info based on entity type
        if (entityDetails) {
          if (entityType === 'listing' || entityType === 'listings') {
            const categoryLabel = getCategoryLabel(entityDetails.category);
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900">
                  <span className="font-medium">{categoryLabel}</span>
                  {entityDetails.area !== '-' && ` • ${entityDetails.area}`}
                  {entityDetails.rooms !== '-' && ` • ${entityDetails.rooms} otaq`}
                </div>
                <div className="text-gray-600">
                  {entityDetails.city}
                  {entityDetails.district && `, ${entityDetails.district}`}
                  {entityDetails.street && `, ${entityDetails.street}`}
                </div>
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'agency' || entityType === 'agencies') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.name}</div>
                {entityDetails.address !== '-' && (
                  <div className="text-gray-600">{entityDetails.address}</div>
                )}
                {entityDetails.workingHours !== '-' && (
                  <div className="text-gray-500">{entityDetails.workingHours}</div>
                )}
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'user' || entityType === 'customer' || entityType === 'users' || entityType === 'customers') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.name}</div>
                <div className="text-gray-600">{entityDetails.phone}</div>
                {entityDetails.email !== '-' && (
                  <div className="text-gray-500">{entityDetails.email}</div>
                )}
                <div className="text-gray-500">
                  {entityDetails.userType} • {entityDetails.isVerified}
                </div>
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'admin' || entityType === 'admin_user' || entityType === 'admin_users') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.name}</div>
                <div className="text-gray-600">{entityDetails.phone}</div>
                {entityDetails.email !== '-' && (
                  <div className="text-gray-500">{entityDetails.email}</div>
                )}
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'role' || entityType === 'roles') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.name}</div>
                {entityDetails.description !== '-' && (
                  <div className="text-gray-500">{entityDetails.description}</div>
                )}
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'permission' || entityType === 'permissions') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.key}</div>
                {entityDetails.description !== '-' && (
                  <div className="text-gray-500">{entityDetails.description}</div>
                )}
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          } else if (entityType === 'transaction' || entityType === 'transactions') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.amount}</div>
                <div className="text-gray-600">
                  {t('common.status')}: {entityDetails.status}
                </div>
                {(entityDetails.paymentProvider ?? entityDetails.paymentMethod) !== '-' && (
                  <div className="text-gray-500">{entityDetails.paymentProvider ?? entityDetails.paymentMethod}</div>
                )}
                <div className="text-gray-500 font-mono">
                  {entityDetails.transactionId}
                </div>
              </div>
            );
          } else if (entityType === 'promotion' || entityType === 'promotions') {
            return (
              <div className="space-y-1 text-xs">
                <div className="text-gray-900 font-medium">{entityDetails.type}</div>
                {entityDetails.listingTitle !== '-' && (
                  <div className="text-gray-600">{entityDetails.listingTitle}</div>
                )}
                <div className="text-gray-500">
                  {entityDetails.startAt} - {entityDetails.endAt}
                </div>
                <div className="text-gray-500 font-mono">
                  {log.entityId?.substring(0, 8)}...
                </div>
              </div>
            );
          }
        }
        
        // Fallback for entities without details
        return (
          <div className="space-y-1">
            <div className="text-sm font-medium text-gray-900">
              {log.entityName || translateEntityType(log.entityType)}
            </div>
            <div className="text-xs font-mono text-gray-500">
              {log.entityId?.substring(0, 8)}...
            </div>
          </div>
        );
      },
    },
    {
      key: 'actor',
      label: t('admin.who'),
      render: (_, log) => (
        <div className="space-y-1">
          <div className="text-sm font-medium text-gray-900">
            {log.actorName || t('common.unknown')}
          </div>
          <div className="text-xs font-mono text-gray-500">
            {log.actorId?.substring(0, 8)}...
          </div>
          {log.actorEmail && (
            <div className="text-xs text-gray-500">
              {log.actorEmail}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'createdAt',
      label: t('admin.when'),
      render: (_, log) => {
        const date = log.createdAt || log.timestamp;
        return (
          <div className="space-y-1">
            <div className="text-sm text-gray-900">
              {formatDateTime(date)}
            </div>
            <div className="text-xs text-gray-500">
              {formatRelativeTime(date)}
            </div>
          </div>
        );
      },
      sortable: true,
    },
  ], [
    t,
    translateEntityType,
    getActionIcon,
    getActionBadgeVariant,
    translateAction,
    getCategoryLabel,
    formatDateTime,
    formatRelativeTime,
  ]);

  if (loading) {
    return (
      <div className="py-6 pl-4 sm:pl-6 space-y-6">
        <PageHeader title={t('admin.auditLogs')} description={t('admin.auditLogDescription')} />
        <Skeleton variant="rectangular" />
      </div>
    );
  }

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <PageHeader
        title={t('admin.auditLogs')}
        description={t('admin.auditLogDescription')}
        action={{
          label: t('common.export'),
          onClick: exporting ? () => {} : handleExport,
          variant: 'ghost',
          icon: <DownloadIcon className="w-5 h-5" />,
        }}
      />

      {/* Filters and Search */}
      <Card padding="md">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <Input
            placeholder={t('common.search')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            icon={<SearchIcon className="w-5 h-5" />}
          />
          <Select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            options={[
              { value: 'all', label: t('common.all') },
              ...uniqueActions.map((action) => ({
                value: action,
                label: translateAction(action),
              })),
            ]}
          />
        </div>

        {/* Results Count */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">
            {t('admin.ofLogs', { filtered: filteredLogs.length, total: total })}
          </span>
          {(searchTerm || filterAction !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchTerm('');
                setFilterAction('all');
              }}
              icon={<XIcon className="w-4 h-4" />}
            >
              {t('admin.clearFilters')}
            </Button>
          )}
        </div>
      </Card>

      {/* Logs Table */}
      <DataTable
        columns={columns}
        data={filteredLogs}
        loading={loading}
        error={error}
        onRetry={loadLogs}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        enableSavedViews={true}
        viewStorageKey="admin-audit-logs"
        showLastUpdated={true}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
          onPageSizeChange: (nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          },
        }}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noAuditLogsFound')}
      />
    </div>
  );
}
