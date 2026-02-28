import { useState, useEffect, useRef, useCallback } from 'react';
import {
  PageHeader,
  DataTable,
  Badge,
  Button,
  Modal,
  ConfirmModal,
  Input,
  Select,
} from '../../../shared/components';
import { useToast } from '../../../shared/contexts/ToastContext';
import {
  getBackgroundMusicTracks,
  uploadBackgroundMusic,
  updateBackgroundMusic,
  toggleBackgroundMusic,
  deleteBackgroundMusic,
  getBackgroundMusicImportInfo,
  importBackgroundMusicFromUrl,
  getBackgroundMusicStreamBlobUrl,
  BackgroundMusicTrack,
} from '../../../lib/api';

const CATEGORY_OPTIONS = [
  { value: 'MILLI', label: 'Milli' },
  { value: 'KLASSIK', label: 'Klassik' },
  { value: 'SAKIT', label: 'Sakit' },
  { value: 'ENERJILI', label: 'Enerjili' },
  { value: 'MODERN', label: 'Modern' },
  { value: 'DIGER', label: 'Digər' },
  // Legacy (still shown for old records)
  { value: 'JAZZ', label: 'Jazz' },
  { value: 'CLASSICAL', label: 'Classical' },
  { value: 'AMBIENT', label: 'Ambient' },
  { value: 'POP', label: 'Pop' },
  { value: 'ELECTRONIC', label: 'Electronic' },
  { value: 'OTHER', label: 'Other' },
];

const CATEGORY_BADGE_VARIANT: Record<string, 'primary' | 'success' | 'warning' | 'info' | 'gray' | 'error'> = {
  MILLI: 'primary',
  KLASSIK: 'info',
  SAKIT: 'success',
  ENERJILI: 'warning',
  MODERN: 'error',
  DIGER: 'gray',
  JAZZ: 'primary',
  CLASSICAL: 'info',
  AMBIENT: 'success',
  POP: 'warning',
  ELECTRONIC: 'error',
  OTHER: 'gray',
};

function formatDuration(seconds: number | null): string {
  if (!seconds) return '-';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '-';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function BackgroundMusicView() {
  const { showToast } = useToast();
  const [tracks, setTracks] = useState<BackgroundMusicTrack[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Upload modal
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('OTHER');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTrack, setEditTrack] = useState<BackgroundMusicTrack | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [saving, setSaving] = useState(false);

  // Delete confirm
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteTrack, setDeleteTrack] = useState<BackgroundMusicTrack | null>(null);

  // Import modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importUrl, setImportUrl] = useState('');
  const [importName, setImportName] = useState('');
  const [importCategory, setImportCategory] = useState('DIGER');
  const [importDuration, setImportDuration] = useState<number | null>(null);
  const [importInfoLoading, setImportInfoLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // Audio preview
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);
  const playRequestIdRef = useRef(0);

  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;

  const loadTracks = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getBackgroundMusicTracks({ limit: 100 });
      setTracks(data.items);
      setTotal(data.total);
    } catch (err: any) {
      showToastRef.current('Musiqiləri yükləmək mümkün olmadı', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  const [loadingAudio, setLoadingAudio] = useState<string | null>(null);

  const handlePlay = async (track: BackgroundMusicTrack) => {
    if (playingId === track.id) {
      audioRef.current?.pause();
      audioRef.current = null;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setPlayingId(null);
      setLoadingAudio(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    setLoadingAudio(track.id);
    const requestId = ++playRequestIdRef.current;

    const audio = new Audio();
    audio.preload = 'auto';

    audio.oncanplay = () => {
      setLoadingAudio(null);
      audio.play().catch(() => {
        showToast('Musiqi faylı oxuna bilmədi', 'error');
        setPlayingId(null);
      });
    };
    audio.onended = () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setPlayingId(null);
      audioRef.current = null;
    };
    audio.onerror = () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
      setLoadingAudio(null);
      showToast('Musiqi faylı əlçatan deyil — serverə yüklənmiş faylları oxutmağı sınayın', 'error');
      setPlayingId(null);
      audioRef.current = null;
    };

    try {
      const blobUrl = await getBackgroundMusicStreamBlobUrl(track.id);
      // Ignore if user switched to another track before fetch completed
      if (requestId !== playRequestIdRef.current) {
        URL.revokeObjectURL(blobUrl);
        return;
      }
      blobUrlRef.current = blobUrl;
      audio.src = blobUrl;
      audioRef.current = audio;
      setPlayingId(track.id);
    } catch {
      if (requestId === playRequestIdRef.current) {
        setLoadingAudio(null);
        showToast('Musiqi faylı əlçatan deyil — serverə yüklənmiş faylları oxutmağı sınayın', 'error');
      }
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadName.trim()) {
      showToast('Fayl və ad tələb olunur', 'error');
      return;
    }
    setUploading(true);
    try {
      await uploadBackgroundMusic(uploadFile, uploadName.trim(), uploadCategory);
      showToast('Musiqi uğurla yükləndi', 'success');
      setUploadModalOpen(false);
      setUploadFile(null);
      setUploadName('');
      setUploadCategory('OTHER');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadTracks();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Yükləmə xətası', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (track: BackgroundMusicTrack) => {
    setEditTrack(track);
    setEditName(track.name);
    setEditCategory(track.category);
    setEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editTrack || !editName.trim()) return;
    setSaving(true);
    try {
      await updateBackgroundMusic(editTrack.id, {
        name: editName.trim(),
        category: editCategory,
      });
      showToast('Musiqi yeniləndi', 'success');
      setEditModalOpen(false);
      setEditTrack(null);
      await loadTracks();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Yeniləmə xətası', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (track: BackgroundMusicTrack) => {
    try {
      await toggleBackgroundMusic(track.id);
      setTracks((prev) =>
        prev.map((t) => (t.id === track.id ? { ...t, isActive: !t.isActive } : t)),
      );
    } catch (err: any) {
      showToast('Status dəyişmək mümkün olmadı', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTrack) return;
    try {
      // Stop playing if currently playing
      if (playingId === deleteTrack.id) {
        audioRef.current?.pause();
        setPlayingId(null);
      }
      await deleteBackgroundMusic(deleteTrack.id);
      showToast('Musiqi silindi', 'success');
      setDeleteModalOpen(false);
      setDeleteTrack(null);
      await loadTracks();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Silmə xətası', 'error');
    }
  };

  const handleImportInfo = async () => {
    if (!importUrl.trim()) {
      showToast('URL daxil edin', 'error');
      return;
    }
    setImportInfoLoading(true);
    try {
      const info = await getBackgroundMusicImportInfo(importUrl.trim());
      setImportName(info.title);
      setImportDuration(info.duration);
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'URL məlumatları alına bilmədi', 'error');
    } finally {
      setImportInfoLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importUrl.trim() || !importName.trim()) {
      showToast('URL və ad tələb olunur', 'error');
      return;
    }
    setImporting(true);
    try {
      await importBackgroundMusicFromUrl(importUrl.trim(), importName.trim(), importCategory);
      showToast('Musiqi uğurla import edildi', 'success');
      setImportModalOpen(false);
      setImportUrl('');
      setImportName('');
      setImportCategory('DIGER');
      setImportDuration(null);
      await loadTracks();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Import xətası', 'error');
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Ad',
      sortable: true,
      render: (_: any, row: BackgroundMusicTrack) => (
        <div>
          <span className="font-medium text-gray-900">{row.name}</span>
          {row.fileKey.startsWith('external/') && (
            <span className="ml-2 text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">xarici</span>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      label: 'Kateqoriya',
      render: (_: any, row: BackgroundMusicTrack) => {
        const opt = CATEGORY_OPTIONS.find((c) => c.value === row.category);
        return (
          <Badge variant={CATEGORY_BADGE_VARIANT[row.category] || 'gray'} size="sm">
            {opt?.label || row.category}
          </Badge>
        );
      },
    },
    {
      key: 'durationSeconds',
      label: 'Müddət',
      render: (_: any, row: BackgroundMusicTrack) => (
        <span className="text-gray-600 text-sm">{formatDuration(row.durationSeconds)}</span>
      ),
    },
    {
      key: 'fileSizeBytes',
      label: 'Ölçü',
      render: (_: any, row: BackgroundMusicTrack) => (
        <span className="text-gray-600 text-sm">{formatFileSize(row.fileSizeBytes)}</span>
      ),
    },
    {
      key: 'isActive',
      label: 'Aktiv',
      render: (_: any, row: BackgroundMusicTrack) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleToggle(row);
          }}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
            row.isActive ? 'bg-blue-600' : 'bg-gray-300'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              row.isActive ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      ),
    },
    {
      key: 'actions',
      label: '',
      render: (_: any, row: BackgroundMusicTrack) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="xs"
            isLoading={loadingAudio === row.id}
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              handlePlay(row);
            }}
            icon={
              playingId === row.id ? (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )
            }
          >
            {loadingAudio === row.id ? 'Yüklənir...' : playingId === row.id ? 'Dayandır' : 'Oxut'}
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            Redaktə
          </Button>
          <Button
            variant="ghost"
            size="xs"
            className="text-red-600 hover:text-red-700 hover:bg-red-50"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              setDeleteTrack(row);
              setDeleteModalOpen(true);
            }}
          >
            Sil
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Fon musiqisi"
        description={`Video redaktorda istifadə olunan fon musiqiləri (${total} musiqi)`}
        action={{
          label: 'Musiqi yüklə',
          onClick: () => setUploadModalOpen(true),
          variant: 'primary',
        }}
      />
      <div className="flex gap-2 -mt-4 mb-4">
        <Button variant="outline" onClick={() => setImportModalOpen(true)}>
          URL-dən import
        </Button>
      </div>

      {tracks.some((t) => t.fileKey.startsWith('external/')) && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
          <strong>Qeyd:</strong> "xarici" etiketli musiqilər archive.org-dan gəlir və həmişə əlçatan olmaya bilər.
          Etibarlı oxutma üçün öz MP3 fayllarınızı yükləyin.
        </div>
      )}

      <DataTable columns={columns} data={tracks} loading={loading} searchable />

      {/* Upload Modal */}
      <Modal
        isOpen={uploadModalOpen}
        onClose={() => {
          setUploadModalOpen(false);
          setUploadFile(null);
          setUploadName('');
          setUploadCategory('OTHER');
        }}
        title="Yeni musiqi yüklə"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)}>
              Ləğv et
            </Button>
            <Button
              variant="primary"
              onClick={handleUpload}
              isLoading={uploading}
            >
              Yüklə
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">MP3 fayl</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".mp3,audio/mpeg"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setUploadFile(file);
                if (file && !uploadName) {
                  setUploadName(file.name.replace(/\.mp3$/i, ''));
                }
              }}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
            />
            {uploadFile && (
              <p className="mt-1 text-xs text-gray-500">
                {formatFileSize(uploadFile.size)}
              </p>
            )}
          </div>
          <Input
            label="Musiqinin adı"
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
          />
          <Select
            label="Kateqoriya"
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            options={CATEGORY_OPTIONS}
          />
        </div>
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => {
          setEditModalOpen(false);
          setEditTrack(null);
        }}
        title="Musiqini redaktə et"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setEditModalOpen(false)}>
              Ləğv et
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveEdit}
              isLoading={saving}
            >
              Saxla
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label="Musiqinin adı"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <Select
            label="Kateqoriya"
            value={editCategory}
            onChange={(e) => setEditCategory(e.target.value)}
            options={CATEGORY_OPTIONS}
          />
        </div>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => {
          setDeleteModalOpen(false);
          setDeleteTrack(null);
        }}
        onConfirm={handleDelete}
        type="delete"
        title="Musiqini sil"
        message={`"${deleteTrack?.name}" musiqisini silmək istədiyinizə əminsiniz? Bu əməliyyat geri qaytarıla bilməz.`}
      />

      {/* Import Modal */}
      <Modal
        isOpen={importModalOpen}
        onClose={() => {
          setImportModalOpen(false);
          setImportUrl('');
          setImportName('');
          setImportCategory('DIGER');
          setImportDuration(null);
        }}
        title="URL-dən import"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setImportModalOpen(false)}>
              Ləğv et
            </Button>
            <Button
              variant="primary"
              onClick={handleImport}
              isLoading={importing}
              disabled={!importUrl.trim() || !importName.trim()}
            >
              {importing ? 'Import edilir...' : 'Import et'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder="YouTube, SoundCloud və ya birbaşa MP3 linki"
                className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <Button
                variant="outline"
                onClick={handleImportInfo}
                isLoading={importInfoLoading}
                disabled={!importUrl.trim()}
              >
                Məlumat al
              </Button>
            </div>
          </div>
          {importDuration !== null && (
            <p className="text-xs text-gray-500">
              Müddət: {formatDuration(importDuration)}
            </p>
          )}
          <Input
            label="Musiqinin adı"
            value={importName}
            onChange={(e) => setImportName(e.target.value)}
            placeholder="URL-dən avtomatik doldurulacaq"
          />
          <Select
            label="Kateqoriya"
            value={importCategory}
            onChange={(e) => setImportCategory(e.target.value)}
            options={CATEGORY_OPTIONS.slice(0, 6)}
          />
          <p className="text-xs text-gray-400">
            Import prosesi 10-60 saniyə çəkə bilər. Səhifəni bağlamayın.
          </p>
        </div>
      </Modal>
    </div>
  );
}
