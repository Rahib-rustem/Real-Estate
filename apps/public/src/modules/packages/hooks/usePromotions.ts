'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  getMyPromotions,
  getPromotionPricing,
  getMyListingsForPromotion,
  createPromotionPayment,
  renewPromotion,
  getMyPromotionAnalytics,
  getMyScheduledPromotions,
  schedulePromotion,
  cancelScheduledPromotion,
  type UserPromotion,
  type PromotionPricing,
  type ListingResponse,
  type PromotionAnalytics,
  type ScheduledPromotion,
} from '@/shared/libs/api';

export function useMyPromotions(status?: 'active' | 'inactive' | 'expired') {
  const [promotions, setPromotions] = useState<UserPromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPromotions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyPromotions(status);
      setPromotions(data);
    } catch (err: any) {
      setError(err.message || 'Promosiyalar yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchPromotions();
  }, [fetchPromotions]);

  return {
    promotions,
    loading,
    error,
    refresh: fetchPromotions,
    activePromotions: promotions.filter(p => p.status === 'active'),
    expiredPromotions: promotions.filter(p => p.status === 'expired'),
  };
}

export function usePromotionPricing() {
  const [pricing, setPricing] = useState<Record<string, PromotionPricing> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetch() {
      try {
        setLoading(true);
        const data = await getPromotionPricing();
        setPricing(data);
      } catch (err: any) {
        setError(err.message || 'Qiymətlər yüklənə bilmədi');
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  return { pricing, loading, error };
}

export function useMyListingsForPromotion() {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetch() {
      try {
        setLoading(true);
        const data = await getMyListingsForPromotion();
        setListings(data);
      } catch (err: any) {
        setError(err.message || 'Elanlar yüklənə bilmədi');
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  return { listings, loading, error };
}

export function usePromotionActions() {
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const purchasePromotion = useCallback(async (
    listingId: string,
    promotionType: string,
    paymentMethod: 'personal_balance' | 'bank_card' = 'personal_balance',
  ) => {
    try {
      setPurchasing(true);
      setError(null);
      const result = await createPromotionPayment(listingId, promotionType, { paymentMethod });
      return result;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Promosiya alına bilmədi';
      setError(msg);
      throw new Error(msg);
    } finally {
      setPurchasing(false);
    }
  }, []);

  const renewPromotionAction = useCallback(async (
    listingId: string,
    promotionType: string,
  ) => {
    try {
      setPurchasing(true);
      setError(null);
      const result = await renewPromotion(listingId, promotionType);
      return result;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Promosiya yenilənə bilmədi';
      setError(msg);
      throw new Error(msg);
    } finally {
      setPurchasing(false);
    }
  }, []);

  return {
    purchasePromotion,
    renewPromotion: renewPromotionAction,
    purchasing,
    error,
    clearError: () => setError(null),
  };
}

export function usePromotionAnalytics() {
  const [analytics, setAnalytics] = useState<PromotionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyPromotionAnalytics();
      setAnalytics(data);
    } catch (err: any) {
      setError(err.message || 'Analitika yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { analytics, loading, error, refresh: fetchAnalytics };
}

export function useScheduledPromotions() {
  const [scheduledPromotions, setScheduledPromotions] = useState<ScheduledPromotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchScheduledPromotions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getMyScheduledPromotions();
      setScheduledPromotions(data);
    } catch (err: any) {
      setError(err.message || 'Planlaşdırılmış promosiyalar yüklənə bilmədi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScheduledPromotions();
  }, [fetchScheduledPromotions]);

  return {
    scheduledPromotions,
    loading,
    error,
    refresh: fetchScheduledPromotions,
  };
}

export function useSchedulePromotion() {
  const [scheduling, setScheduling] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const schedule = useCallback(async (
    listingId: string,
    promotionType: 'highlight' | 'featured' | 'top_placement',
    scheduledStartDate: Date,
    paymentMethod?: 'service_balance' | 'personal_balance' | 'bank_card',
  ) => {
    try {
      setScheduling(true);
      setError(null);
      const result = await schedulePromotion(listingId, promotionType, scheduledStartDate, paymentMethod);
      return result;
    } catch (err: any) {
      const msg = err.response?.data?.message || err.response?.data?.messageAz || err.message || 'Promosiya planlaşdırıla bilmədi';
      setError(msg);
      throw new Error(msg);
    } finally {
      setScheduling(false);
    }
  }, []);

  const cancel = useCallback(async (promotionId: string) => {
    try {
      setCancelling(true);
      setError(null);
      await cancelScheduledPromotion(promotionId);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Promosiya ləğv edilə bilmədi';
      setError(msg);
      throw new Error(msg);
    } finally {
      setCancelling(false);
    }
  }, []);

  return {
    schedule,
    cancel,
    scheduling,
    cancelling,
    error,
    clearError: () => setError(null),
  };
}
