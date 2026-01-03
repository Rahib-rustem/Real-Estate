import { useState, useEffect } from 'react';
import { getAuditLogs } from '../lib/api';
import { AuditLog } from '@apartments/shared';
import { useI18n } from '../contexts/I18nContext';

export function AuditLogs() {
  const { t } = useI18n();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');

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

  const getActionBadge = (action: string) => {
    if (action.includes('approved')) return 'bg-green-100 text-green-800 border-green-200';
    if (action.includes('rejected')) return 'bg-red-100 text-red-800 border-red-200';
    if (action.includes('created')) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (action.includes('updated')) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (action.includes('deleted')) return 'bg-gray-100 text-gray-800 border-gray-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center">
          <svg
            className="animate-spin h-12 w-12 text-blue-600 mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <div className="text-lg font-medium text-gray-700">{t('common.loading')}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center mb-2">
          <svg
            className="w-8 h-8 text-blue-600 mr-3"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h2 className="text-3xl font-bold text-gray-900">{t('admin.auditLogs')}</h2>
        </div>
        <p className="text-gray-600 ml-11">
          {t('admin.auditLogDescription')}
        </p>
      </div>

      {/* Filters and Search */}
      <div className="mb-6 bg-white rounded-xl shadow-md p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search Input */}
          <div className="relative">
            <svg
              className="absolute left-3 top-3.5 w-5 h-5 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder={t('common.search')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            />
          </div>

          {/* Filter Dropdown */}
          <div className="relative">
            <svg
              className="absolute left-3 top-3.5 w-5 h-5 text-gray-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            <select
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors appearance-none bg-white"
            >
              <option value="all">{t('common.all')}</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {translateAction(action)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Results Count */}
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-gray-600">
            {t('admin.ofLogs', { filtered: filteredLogs.length, total: logs.length })}
          </span>
          {(searchTerm || filterAction !== 'all') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setFilterAction('all');
              }}
              className="text-blue-600 hover:text-blue-700 font-medium flex items-center"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              {t('admin.clearFilters')}
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg mb-6 flex items-start shadow-sm">
          <svg
            className="w-6 h-6 text-red-500 mr-3 flex-shrink-0"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
          <div>
            <h3 className="font-semibold text-red-800 mb-1">{t('common.error')}</h3>
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {filteredLogs.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <div className="max-w-md mx-auto">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg
                className="w-10 h-10 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">{t('common.noData')}</h3>
            <p className="text-gray-600">
              {t('common.noData')}
            </p>
          </div>
        </div>
      ) : (
        /* Logs Table */
        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100 border-b-2 border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('admin.timestamp')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('common.actions')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('admin.entityType')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('admin.entityId')}
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                    {t('admin.actor')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredLogs.map((log, index) => (
                  <tr
                    key={log.id}
                    className={`${
                      index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                    } hover:bg-blue-50 transition-colors`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <svg
                          className="w-4 h-4 text-gray-400 mr-2"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {new Date(log.timestamp).toLocaleDateString()}
                          </div>
                          <div className="text-xs text-gray-500">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getActionBadge(
                          log.action
                        )}`}
                      >
                        <span className="mr-1.5">{getActionIcon(log.action)}</span>
                        {translateAction(log.action)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm font-medium text-gray-900 bg-gray-100 px-3 py-1 rounded-md">
                        {translateEntityType(log.entityType)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <code className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded font-mono">
                        {log.entityId.substring(0, 8)}...
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-2">
                          <svg
                            className="w-4 h-4 text-blue-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                        </div>
                        <div>
                          <span className="text-sm text-gray-900 font-medium block">
                            {log.actorId.substring(0, 8)}...
                          </span>
                          {/* Show payload details for listing actions */}
                          {log.payload && log.entityType === 'listing' && (
                            <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                              {log.payload.ownerId && (
                                <div>Owner: {log.payload.ownerId.substring(0, 8)}...</div>
                              )}
                              {log.payload.ownerPhone && (
                                <div>Phone: {log.payload.ownerPhone}</div>
                              )}
                              {log.payload.listingTitle && (
                                <div className="truncate max-w-xs" title={log.payload.listingTitle}>
                                  Title: {log.payload.listingTitle}
                                </div>
                              )}
                              {log.payload.reason && (
                                <div className="text-red-600 font-medium">
                                  Reason: {log.payload.reason}
                                </div>
                              )}
                              {log.payload.autoRejected !== undefined && (
                                <div className="text-orange-600">
                                  {log.payload.autoRejected ? 'Auto-rejected' : 'Manual rejection'}
                                </div>
                              )}
                              {log.payload.autoApproved !== undefined && (
                                <div className="text-green-600">
                                  {log.payload.autoApproved ? 'Auto-approved' : 'Manual approval'}
                                </div>
                              )}
                              {log.payload.adminId && (
                                <div>Admin: {log.payload.adminId.substring(0, 8)}...</div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

