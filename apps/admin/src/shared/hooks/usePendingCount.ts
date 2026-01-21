import { useState, useEffect } from 'react';
import { getPendingListingsCount } from '../../lib/api';

export function usePendingCount() {
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchCount = async () => {
    try {
      setLoading(true);
      const pendingCount = await getPendingListingsCount();
      setCount(pendingCount);
    } catch (error) {
      console.error('Error fetching pending count:', error);
      setCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCount();
    
    // Refresh count every 30 seconds
    const interval = setInterval(fetchCount, 30000);
    
    return () => clearInterval(interval);
  }, []);

  return { count, loading, refresh: fetchCount };
}

