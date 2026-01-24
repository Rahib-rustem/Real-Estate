import { useState, useEffect } from 'react';
import { useToast } from '../../../shared/contexts/ToastContext';
import { PageHeader, Button, Card, CardContent, EmptyState, Skeleton, Alert } from '../../../shared/components';
import {
  getBusinessApplications,
  approveBusinessApplication,
  rejectBusinessApplication,
  BusinessApplication,
} from '../../../lib/api';

type StatusFilter = 'all' | 'pending' | 'approved' | 'rejected';

export function BusinessApplicationsView() {
  const { showToast } = useToast();
  const [applications, setApplications] = useState<BusinessApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [notesInput, setNotesInput] = useState<{ [id: string]: string }>({});

  useEffect(() => {
    loadApplications();
  }, [statusFilter]);

  async function loadApplications() {
    try {
      setLoading(true);
      setError(null);
      const status = statusFilter === 'all' ? undefined : statusFilter;
      const data = await getBusinessApplications(status);
      setApplications(data);
    } catch (err: any) {
      setError(err.message || 'Xəta baş verdi');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    try {
      setProcessingId(id);
      await approveBusinessApplication(id, notesInput[id]);
      showToast('Müraciət təsdiqləndi', 'success');
      await loadApplications();
    } catch (err: any) {
      showToast(err.message || 'Xəta baş verdi', 'error');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(id: string) {
    try {
      setProcessingId(id);
      await rejectBusinessApplication(id, notesInput[id]);
      showToast('Müraciət rədd edildi', 'success');
      await loadApplications();
    } catch (err: any) {
      showToast(err.message || 'Xəta baş verdi', 'error');
    } finally {
      setProcessingId(null);
    }
  }

  const statusLabels: Record<string, string> = {
    pending: 'Gözləmədə',
    approved: 'Təsdiqlənib',
    rejected: 'Rədd edilib',
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };

  const serviceTypeLabels: Record<string, string> = {
    agency: 'Agentlik',
    residential_complex: 'Yaşayış Kompleksi',
  };

  return (
    <div>
      <PageHeader
        title="Biznes müraciətləri"
        description="İstifadəçilərin biznes səhifəsi yaratmaq üçün müraciətləri"
      />

      {/* Status Filter Tabs */}
      <div className="flex gap-2 mb-6">
        {(['pending', 'all', 'approved', 'rejected'] as StatusFilter[]).map((status) => (
          <Button
            key={status}
            variant={statusFilter === status ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setStatusFilter(status)}
          >
            {status === 'all' ? 'Hamısı' : statusLabels[status]}
          </Button>
        ))}
      </div>

      {error && <Alert variant="error" className="mb-4">{error}</Alert>}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <Skeleton variant="text" width="40%" height={20} />
                  <Skeleton variant="text" width="60%" height={16} />
                  <Skeleton variant="text" width="30%" height={16} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          title="Müraciət tapılmadı"
          description={statusFilter === 'pending' ? 'Hal-hazırda gözləmədə olan müraciət yoxdur' : 'Bu filtrlərə uyğun müraciət yoxdur'}
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <Card key={app.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{app.companyName}</h3>
                      <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${statusColors[app.status]}`}>
                        {statusLabels[app.status]}
                      </span>
                      <span className="px-2.5 py-0.5 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                        {serviceTypeLabels[app.serviceType]}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3 text-sm">
                      <div>
                        <span className="text-gray-500">Ad:</span>
                        <p className="font-medium text-gray-900">{app.name}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Mobil:</span>
                        <p className="font-medium text-gray-900">{app.mobileNumber}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">E-poçt:</span>
                        <p className="font-medium text-gray-900">{app.email}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">Tarix:</span>
                        <p className="font-medium text-gray-900">
                          {new Date(app.createdAt).toLocaleDateString('az-AZ')}
                        </p>
                      </div>
                    </div>

                    {app.adminNotes && (
                      <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                        <span className="text-gray-500">Admin qeydi:</span> {app.adminNotes}
                      </div>
                    )}
                  </div>
                </div>

                {app.status === 'pending' && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-500 mb-1">Qeyd (ixtiyari)</label>
                        <input
                          type="text"
                          value={notesInput[app.id] || ''}
                          onChange={(e) => setNotesInput({ ...notesInput, [app.id]: e.target.value })}
                          placeholder="Admin qeydi..."
                          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleApprove(app.id)}
                        disabled={processingId === app.id}
                      >
                        {processingId === app.id ? 'Gözləyin...' : 'Təsdiq et'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleReject(app.id)}
                        disabled={processingId === app.id}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Rədd et
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
