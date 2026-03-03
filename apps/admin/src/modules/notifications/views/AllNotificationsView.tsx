import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../../../lib/api";
import { useI18n } from "../../../shared/contexts/I18nContext";
import { useToast } from "../../../shared/contexts/ToastContext";
import {
  PageHeader,
  Button,
  Badge,
  Card,
  Skeleton,
  EmptyState,
  SegmentedControl,
  type SegmentedControlOption,
  type Notification,
} from "../../../shared/components";
import { CheckIcon } from "../../../shared/components/icons";
import { getApiErrorMessage } from "../../../shared/utils/apiError";
import { getNotificationLink } from "../../../shared/utils/notificationLinks";

export interface AllNotificationsViewProps {
  /** When provided, fetch notifications with these filters (e.g. for /system/errors, /system/backup) */
  presetFetchParams?: { category?: string; type?: string; metadataSource?: string };
  /** Custom page title when using preset filters */
  presetTitle?: string;
}

export function AllNotificationsView({ presetFetchParams, presetTitle }: AllNotificationsViewProps = {}) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "unread" | Notification["type"]>(
    "all",
  );
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<string | null>(null);
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  useEffect(() => {
    // Get filters from URL params (when not using preset)
    if (!presetFetchParams) {
      const category = searchParams.get("category");
      const action = searchParams.get("action");
      if (category) setCategoryFilter(category);
      if (action) setActionFilter(action);
    }
    loadNotifications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, presetFetchParams]);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getNotifications({
        limit: presetFetchParams ? 500 : 1000,
        ...presetFetchParams,
      });
      setNotifications(response.notifications || []);
    } catch (err: any) {
      const errorMessage = getApiErrorMessage(err, t("errors.generic"));
      if (errorMessage) {
        setError(errorMessage);
        showToast(errorMessage, "error");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setIsMarkingAll(true);
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      showToast(t("admin.allNotificationsMarkedAsRead"), "success");
    } catch (err: any) {
      showToast(getApiErrorMessage(err, t("errors.generic")), "error");
    } finally {
      setIsMarkingAll(false);
    }
  };

  const handleNotificationClick = (notification: Notification) => {
    handleMarkAsRead(notification.id);

    let targetLink: string | undefined;
    if (notification.metadata?.listingId) {
      targetLink = `/listings/${notification.metadata.listingId}`;
    } else if (
      presetFetchParams?.type === "error" &&
      (notification.type === "error" || notification.metadata?.source === "error")
    ) {
      // On system errors page: go to detail view for this specific error
      targetLink = `/system/errors/${notification.id}`;
    } else if (notification.link) {
      targetLink = getNotificationLink(notification.link);
    }
    if (targetLink) {
      navigate(targetLink);
    }
  };

  const filteredNotifications = useMemo(() => {
    let filtered = notifications;

    // Apply type filter
    if (filter === "unread") {
      filtered = filtered.filter((n) => !n.read);
    } else if (filter !== "all") {
      filtered = filtered.filter((n) => n.type === filter);
    }

    // Apply category filter (from preset or URL)
    const effectiveCategory = presetFetchParams?.category ?? categoryFilter;
    if (effectiveCategory) {
      filtered = filtered.filter((n) => n.category === effectiveCategory);
    }

    // Apply action filter
    if (actionFilter) {
      filtered = filtered.filter((n) => n.metadata?.action === actionFilter);
    }

    return filtered;
  }, [notifications, filter, presetFetchParams?.category, categoryFilter, actionFilter]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filterOptions: SegmentedControlOption[] = [
    { value: "all", label: `${t("common.all")} (${notifications.length})` },
    { value: "unread", label: `${t("admin.unread")} (${unreadCount})` },
    { value: "info", label: t("common.info") },
    { value: "success", label: t("common.success") },
    { value: "warning", label: t("common.warning") },
    { value: "error", label: t("common.error") },
  ];

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return t("common.justNow");
    if (diffMins < 60) return `${diffMins} ${t("common.minutesAgo")}`;
    if (diffHours < 24) return `${diffHours} ${t("common.hoursAgo")}`;
    if (diffDays < 7) return `${diffDays} ${t("common.daysAgo")}`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type: Notification["type"]) => {
    const baseClasses =
      "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0";
    switch (type) {
      case "success":
        return (
          <div className={`${baseClasses} bg-green-100 text-green-600`}>
            <CheckIcon className="w-5 h-5" />
          </div>
        );
      case "warning":
        return (
          <div className={`${baseClasses} bg-yellow-100 text-yellow-600`}>
            <span className="text-xl">⚠</span>
          </div>
        );
      case "error":
        return (
          <div className={`${baseClasses} bg-red-100 text-red-600`}>
            <span className="text-xl">✕</span>
          </div>
        );
      default:
        return (
          <div className={`${baseClasses} bg-blue-100 text-blue-600`}>
            <span className="text-xl">ℹ</span>
          </div>
        );
    }
  };

  const getFilterLabel = () => {
    if (categoryFilter && actionFilter) {
      return `${categoryFilter} - ${actionFilter}`;
    }
    if (categoryFilter) {
      return categoryFilter;
    }
    if (actionFilter) {
      return actionFilter;
    }
    return null;
  };

  const clearFilters = () => {
    setCategoryFilter(null);
    setActionFilter(null);
    setSearchParams({});
  };

  return (
    <div className="py-6 pl-4 sm:pl-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <PageHeader title={presetTitle ?? t("admin.allNotifications")} />
          {!presetFetchParams && getFilterLabel() && (
            <div className="mt-2 flex items-center gap-2">
              <Badge variant="info" size="sm">
                {t("admin.filteredBy", { defaultValue: "Filtered by" })}:{" "}
                {getFilterLabel()}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs"
              >
                {t("common.clear", { defaultValue: "Clear" })}
              </Button>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMarkAllAsRead}
              disabled={isMarkingAll}
              isLoading={isMarkingAll}
            >
              {t("admin.markAllAsRead")}
            </Button>
          )}
          <Button variant="secondary" size="sm" onClick={loadNotifications}>
            {t("common.refresh")}
          </Button>
        </div>
      </div>

      {/* Filters - hide when using preset (e.g. system errors/backups) */}
      {!presetFetchParams && (
      <Card>
        <div className="p-4">
          <div className="overflow-x-auto">
            <SegmentedControl
              options={filterOptions}
              value={filter}
              onChange={(value) => setFilter(value as typeof filter)}
              size="sm"
              className="min-w-max"
            />
          </div>
        </div>
      </Card>
      )}

      {/* Notifications List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Card key={i}>
              <div className="p-4">
                <Skeleton variant="text" width="100%" height={80} />
              </div>
            </Card>
          ))}
        </div>
      ) : error ? (
        <Card>
          <div className="p-8 text-center">
            <div className="text-red-500 text-4xl mb-2">⚠</div>
            <p className="text-sm text-gray-600 mb-4">{error}</p>
            <Button variant="secondary" size="sm" onClick={loadNotifications}>
              {t("common.retry")}
            </Button>
          </div>
        </Card>
      ) : filteredNotifications.length === 0 ? (
        <Card>
          <div className="p-8">
            <EmptyState
              icon="🔔"
              title={t("admin.noNotifications")}
              description={
                filter === "unread"
                  ? t("admin.noUnreadNotifications")
                  : t("admin.noNotificationsDescription")
              }
            />
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification) => (
            <Card
              key={notification.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                !notification.read ? "border-l-4 border-indigo-500" : ""
              }`}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="p-4">
                <div className="flex gap-4 items-start">
                  {getNotificationIcon(notification.type)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4
                        className={`text-base font-semibold ${!notification.read ? "text-gray-900" : "text-gray-700"}`}
                      >
                        {notification.title}
                      </h4>
                      {!notification.read && (
                        <div className="w-2 h-2 bg-indigo-600 rounded-full flex-shrink-0 mt-2" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-gray-400">
                      <span>{formatTime(notification.createdAt)}</span>
                      {notification.category && (
                        <Badge variant="gray" size="sm">
                          {notification.category === "listing" &&
                            t("admin.notificationCategoryListing")}
                          {notification.category === "user" &&
                            t("admin.notificationCategoryUser")}
                          {notification.category === "system" &&
                            t("admin.notificationCategorySystem")}
                          {notification.category === "moderation" &&
                            t("admin.notificationCategoryModeration")}
                          {notification.category === "transaction" &&
                            t("admin.notificationCategoryTransaction")}
                          {![
                            "listing",
                            "user",
                            "system",
                            "moderation",
                            "transaction",
                          ].includes(notification.category) &&
                            notification.category}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
