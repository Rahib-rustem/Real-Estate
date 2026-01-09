import { useState, useEffect } from 'react';
import { getAuditLogs } from '../lib/api';
import { AuditLog } from '@apartments/shared';
import { useI18n } from '../contexts/I18nContext';
import { PageHeader, DataTable, Card, Badge, Input, Select, Button, EmptyState, Skeleton, type Column, ViewIcon, FilterIcon, SearchIcon, DownloadIcon } from '../components';
import { downloadCSV, type ExportColumn } from '../utils/export';

export function AuditLogs() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    loadLogs();
  }, []);

  async function loadLogs() {
    try {
      setLoading(true);
      setError(null);
      const data = await getAuditLogs();
      setLogs(data);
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
    { key: 'timestamp', label: t('admin.timestamp'), render: (_, log) => new Date(log.timestamp).toLocaleString() },
    { key: 'action', label: t('common.actions'), render: (value) => translateAction(value as string) },
    { key: 'entityType', label: t('admin.entityType'), render: (value) => translateEntityType(value as string) },
    { key: 'entityId', label: t('admin.entityId') },
    { key: 'actorId', label: t('admin.actor') },
    { key: 'metadata', label: t('admin.metadata'), render: (_, log) => log.metadata ? JSON.stringify(log.metadata) : '' },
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

  const columns: Column<AuditLog>[] = [
    {
      key: 'timestamp',
      label: t('admin.timestamp'),
      render: (_, log) => (
        <div className="text-sm text-gray-900">
          {new Date(log.timestamp).toLocaleString()}
        </div>
      ),
      sortable: true,
    },
    {
      key: 'action',
      label: t('common.actions'),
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
      key: 'entityType',
      label: t('admin.entityType'),
      render: (value) => (
        <div className="text-sm text-gray-900">{translateEntityType(value as string)}</div>
      ),
    },
    {
      key: 'entityId',
      label: t('admin.entityId'),
      render: (value) => (
        <div className="text-sm font-mono text-gray-600">{String(value).substring(0, 8)}...</div>
      ),
    },
    {
      key: 'actorId',
      label: t('admin.actor'),
      render: (value) => (
        <div className="text-sm font-mono text-gray-600">{String(value).substring(0, 8)}...</div>
      ),
    },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader title={t('admin.auditLogs')} description={t('admin.auditLogDescription')} />
        <Skeleton variant="table" rows={5} columns={5} />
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
          onClick: handleExport,
          variant: 'ghost',
          icon: <DownloadIcon className="w-5 h-5" />,
          disabled: exporting,
          isLoading: exporting,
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
            {t('admin.ofLogs', { filtered: filteredLogs.length, total: logs.length })}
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
        emptyTitle={t('common.noData')}
        emptyDescription={t('admin.noAuditLogsFound')}
      />
    </div>
  );
}

