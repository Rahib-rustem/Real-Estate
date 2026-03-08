import { useState, useEffect, useRef } from 'react';
import {
  PageHeader,
  DataTable,
  Badge,
  Button,
  Modal,
  ConfirmModal,
  Input,
  Select,
  Alert,
} from '@/shared/components';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import {
  useGetBackgroundMusicTracksQuery,
  useLazyGetBackgroundMusicStreamBlobQuery,
  useUploadBackgroundMusicMutation,
  useUpdateBackgroundMusicMutation,
  useToggleBackgroundMusicMutation,
  useDeleteBackgroundMusicMutation,
  useGetBackgroundMusicImportInfoMutation,
  useImportBackgroundMusicFromUrlMutation,
  type BackgroundMusicTrack,
} from '@/api/backgroundMusicApi';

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
  const { t } = useI18n();
  const { showToast } = useToast();

  const categoryOptions = [
    { value: 'MILLI', label: t('backgroundMusic.categoriesMilli') },
    { value: 'KLASSIK', label: t('backgroundMusic.categoriesKlassik') },
    { value: 'SAKIT', label: t('backgroundMusic.categoriesSakit') },
    { value: 'ENERJILI', label: t('backgroundMusic.categoriesEnerjili') },
    { value: 'MODERN', label: t('backgroundMusic.categoriesModern') },
    { value: 'DIGER', label: t('backgroundMusic.categoriesDiger') },
    { value: 'JAZZ', label: t('backgroundMusic.categoriesJazz') },
    { value: 'CLASSICAL', label: t('backgroundMusic.categoriesClassical') },
    { value: 'AMBIENT', label: t('backgroundMusic.categoriesAmbient') },
    { value: 'POP', label: t('backgroundMusic.categoriesPop') },
    { value: 'ELECTRONIC', label: t('backgroundMusic.categoriesElectronic') },
    { value: 'OTHER', label: t('backgroundMusic.categoriesOther') },
  ];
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

  const { data: tracksData, isLoading: loading, refetch } = useGetBackgroundMusicTracksQuery({ limit: 100 });
  const tracks = tracksData?.items ?? [];
  const total = tracksData?.total ?? 0;
  const [uploadBackgroundMusic] = useUploadBackgroundMusicMutation();
  const [updateBackgroundMusic] = useUpdateBackgroundMusicMutation();
  const [toggleBackgroundMusic] = useToggleBackgroundMusicMutation();
  const [deleteBackgroundMusic] = useDeleteBackgroundMusicMutation();
  const [getImportInfo] = useGetBackgroundMusicImportInfoMutation();
  const [importFromUrl] = useImportBackgroundMusicFromUrlMutation();
  const [fetchStreamBlob] = useLazyGetBackgroundMusicStreamBlobQuery();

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
        showToast(t('backgroundMusic.playError'), 'error');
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
      showToast(t('backgroundMusic.streamError'), 'error');
      setPlayingId(null);
      audioRef.current = null;
    };

    try {
      const result = await fetchStreamBlob(track.id);
      const blob = result.data;
      if (!blob) throw new Error('No blob');
      const blobUrl = URL.createObjectURL(blob);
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
        showToast(t('backgroundMusic.streamError'), 'error');
      }
    }
  };

  const handleUpload = async () => {
    if (!uploadFile || !uploadName.trim()) {
      showToast(t('backgroundMusic.fileAndNameRequired'), 'error');
      return;
    }
    setUploading(true);
    try {
      await uploadBackgroundMusic({ file: uploadFile, name: uploadName.trim(), category: uploadCategory }).unwrap();
      showToast(t('backgroundMusic.uploadSuccess'), 'success');
      setUploadModalOpen(false);
      setUploadFile(null);
      setUploadName('');
      setUploadCategory('OTHER');
      if (fileInputRef.current) fileInputRef.current.value = '';
      refetch();
    } catch (err: any) {
      showToast(err?.response?.data?.message || t('backgroundMusic.uploadError'), 'error');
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
      await updateBackgroundMusic({
        id: editTrack.id,
        data: { name: editName.trim(), category: editCategory },
      }).unwrap();
      showToast(t('backgroundMusic.editSuccess'), 'success');
      setEditModalOpen(false);
      setEditTrack(null);
      refetch();
    } catch (err: any) {
      showToast(err?.response?.data?.message || t('backgroundMusic.updateError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (track: BackgroundMusicTrack) => {
    try {
      await toggleBackgroundMusic(track.id).unwrap();
      refetch();
    } catch (err: any) {
      showToast(t('backgroundMusic.toggleError'), 'error');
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
      await deleteBackgroundMusic(deleteTrack.id).unwrap();
      showToast(t('backgroundMusic.deleteSuccess'), 'success');
      setDeleteModalOpen(false);
      setDeleteTrack(null);
      refetch();
    } catch (err: any) {
      showToast(err?.response?.data?.message || t('backgroundMusic.deleteError'), 'error');
    }
  };

  const handleImportInfo = async () => {
    if (!importUrl.trim()) {
      showToast(t('backgroundMusic.importUrlRequired'), 'error');
      return;
    }
    setImportInfoLoading(true);
    try {
      const info = await getImportInfo(importUrl.trim()).unwrap();
      setImportName(info.title);
      setImportDuration(info.duration);
    } catch (err: any) {
      showToast(err?.response?.data?.message || t('backgroundMusic.importInfoError'), 'error');
    } finally {
      setImportInfoLoading(false);
    }
  };

  const handleImport = async () => {
    if (!importUrl.trim() || !importName.trim()) {
      showToast(t('backgroundMusic.importRequired'), 'error');
      return;
    }
    setImporting(true);
    try {
      await importFromUrl({
        url: importUrl.trim(),
        name: importName.trim(),
        category: importCategory,
      }).unwrap();
      showToast(t('backgroundMusic.importSuccess'), 'success');
      setImportModalOpen(false);
      setImportUrl('');
      setImportName('');
      setImportCategory('DIGER');
      setImportDuration(null);
      refetch();
    } catch (err: any) {
      showToast(err?.response?.data?.message || t('backgroundMusic.importError'), 'error');
    } finally {
      setImporting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: t('backgroundMusic.columnsName'),
      sortable: true,
      render: (_: any, row: BackgroundMusicTrack) => (
        <div>
          <span className="font-medium text-gray-900">{row.name}</span>
          {row.fileKey.startsWith('external/') && (
            <Badge variant="warning" size="sm" className="ml-2">{t('backgroundMusic.externalLabel')}</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'category',
      label: t('backgroundMusic.columnsCategory'),
      render: (_: any, row: BackgroundMusicTrack) => {
        const opt = categoryOptions.find((c) => c.value === row.category);
        return (
          <Badge variant={CATEGORY_BADGE_VARIANT[row.category] || 'gray'} size="sm">
            {opt?.label || row.category}
          </Badge>
        );
      },
    },
    {
      key: 'durationSeconds',
      label: t('backgroundMusic.columnsDuration'),
      render: (_: any, row: BackgroundMusicTrack) => (
        <span className="text-gray-600 text-sm">{formatDuration(row.durationSeconds)}</span>
      ),
    },
    {
      key: 'fileSizeBytes',
      label: t('backgroundMusic.columnsSize'),
      render: (_: any, row: BackgroundMusicTrack) => (
        <span className="text-gray-600 text-sm">{formatFileSize(row.fileSizeBytes)}</span>
      ),
    },
    {
      key: 'isActive',
      label: t('backgroundMusic.columnsActive'),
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
            {loadingAudio === row.id ? t('backgroundMusic.loading') : playingId === row.id ? t('backgroundMusic.pause') : t('backgroundMusic.play')}
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={(e: React.MouseEvent) => {
              e.stopPropagation();
              handleEdit(row);
            }}
          >
            {t('backgroundMusic.edit')}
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
            {t('backgroundMusic.delete')}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={t('backgroundMusic.title')}
        description={t('backgroundMusic.descriptionWithCount', { count: total.toString() })}
        action={{
          label: t('backgroundMusic.uploadMusic'),
          onClick: () => setUploadModalOpen(true),
          variant: 'primary',
        }}
      />
      <div className="flex gap-2 -mt-4 mb-4">
        <Button variant="secondary" onClick={() => setImportModalOpen(true)}>
          {t('backgroundMusic.importFromUrl')}
        </Button>
      </div>

      {tracks.some((tr) => tr.fileKey.startsWith('external/')) && (
        <Alert variant="warning" className="mb-4">
          {t('backgroundMusic.externalNote')}
        </Alert>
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
        title={t('backgroundMusic.uploadModalTitle')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setUploadModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleUpload}
              isLoading={uploading}
            >
              {t('backgroundMusic.uploadButton')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('backgroundMusic.mp3File')}</label>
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
            label={t('backgroundMusic.trackName')}
            value={uploadName}
            onChange={(e) => setUploadName(e.target.value)}
          />
          <Select
            label={t('backgroundMusic.category')}
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value)}
            options={categoryOptions}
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
        title={t('backgroundMusic.editModalTitle')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setEditModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleSaveEdit}
              isLoading={saving}
            >
              {t('common.save')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label={t('backgroundMusic.trackName')}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <Select
            label={t('backgroundMusic.category')}
            value={editCategory}
            onChange={(e) => setEditCategory(e.target.value)}
            options={categoryOptions}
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
        title={t('backgroundMusic.deleteTitle')}
        message={t('backgroundMusic.deleteConfirm', { name: deleteTrack?.name ?? '' })}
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
        title={t('backgroundMusic.importModalTitle')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setImportModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              onClick={handleImport}
              isLoading={importing}
              disabled={!importUrl.trim() || !importName.trim()}
            >
              {importing ? t('backgroundMusic.importing') : t('backgroundMusic.importButton')}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                label={t('backgroundMusic.urlLabel')}
                type="url"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                placeholder={t('backgroundMusic.urlPlaceholder')}
              />
            </div>
            <Button
              variant="secondary"
              onClick={handleImportInfo}
              isLoading={importInfoLoading}
              disabled={!importUrl.trim()}
              className="self-end"
            >
              {t('backgroundMusic.getInfo')}
            </Button>
          </div>
          {importDuration !== null && (
            <p className="text-xs text-gray-500">
              {t('backgroundMusic.duration')}: {formatDuration(importDuration)}
            </p>
          )}
          <Input
            label={t('backgroundMusic.trackName')}
            value={importName}
            onChange={(e) => setImportName(e.target.value)}
            placeholder={t('backgroundMusic.namePlaceholder')}
          />
          <Select
            label={t('backgroundMusic.category')}
            value={importCategory}
            onChange={(e) => setImportCategory(e.target.value)}
            options={categoryOptions.slice(0, 6)}
          />
          <p className="text-xs text-gray-400">
            {t('backgroundMusic.importNote')}
          </p>
        </div>
      </Modal>
    </div>
  );
}
