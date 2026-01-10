import { useState, useEffect } from 'react';
import { getAuditLogs } from '../lib/api';
import { AuditLog } from '@apartments/shared';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, DataTable, Card, Badge, Input, Select, Button, Skeleton, type Column, SearchIcon, DownloadIcon, XIcon } from '../components';
import { downloadCSV, type ExportColumn } from '../utils/export';

export function AuditLogs() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(100);
  const [total, setTotal] = useState(0);
  const [, setTotalPages] = useState(0);

  useEffect(() => {
    loadLogs();
  }, [page]);

  async function loadLogs() {
    try {
      setLoading(true);
      setError(null);
      const response = await getAuditLogs(undefined, undefined, limit, page);
      setLogs(response.data);
      setTotal(response.total);
      setTotalPages(response.totalPages);
    } catch (err) {
      setError(t('errors.generic'));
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
      searchTerm === '' ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.entityId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actorId.toLowerCase().includes(searchTerm.toLowerCase());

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

  const columns: Column<AuditLog>[] = [
    {
      key: 'actionDescription',
      label: t('admin.actionLabel'),
      render: (_, log) => {
        // Display: "Entity Name - Action by Actor • Time"
        const entityName = (log as any).entityName || translateEntityType(log.entityType);
        const action = translateAction(log.action);
        const actor = log.actorName || log.actorId?.substring(0, 8) || t('common.unknown');
        const time = formatRelativeTime(log.createdAt || log.timestamp);
        const entityImage = (log as any).entityImage;
        
        return (
          <div className="flex items-start gap-3">
            {entityImage && (
              <div className="flex-shrink-0">
                <img
                  src={entityImage}
                  alt={entityName}
                  className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 mb-1">
                <span className="font-semibold">{entityName}</span> {action}
              </div>
              <div className="text-xs text-gray-500">
                {t('admin.by')} <span className="font-medium text-gray-700">{actor}</span> • {time}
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
      render: (_, log) => (
        <div className="space-y-1">
          <div className="text-sm font-medium text-gray-900">
            {log.entityName || translateEntityType(log.entityType)}
          </div>
          <div className="text-xs font-mono text-gray-500">
            {log.entityId?.substring(0, 8)}...
          </div>
        </div>
      ),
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
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title={t('admin.auditLogs')} description={t('admin.auditLogDescription')} />
        <Skeleton variant="rectangular" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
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

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Logs Table */}
      <DataTable
        columns={columns}
        data={filteredLogs}
        loading={loading}
        filterable={true}
        searchable={true}
        searchPlaceholder={t('common.search')}
        pagination={{
          page,
          pageSize: limit,
          total,
          onPageChange: setPage,
        }}
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noAuditLogsFound')}
      />
    </div>
  );
}

