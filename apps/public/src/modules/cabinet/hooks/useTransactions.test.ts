/**
 * Unit tests for transaction filter logic (bina.az approach).
 * Run with: npm test --workspace=@apartments/public
 */
import { getTransactionFilterSources } from './useTransactions';

describe('getTransactionFilterSources', () => {
  it('all: fetches listing transactions, entity history, and personal account', () => {
    const sources = getTransactionFilterSources('all');
    expect(sources.fetchListingTransactions).toBe(true);
    expect(sources.fetchEntityStatusHistory).toBe(true);
    expect(sources.fetchPersonalAccount).toBe(true);
  });

  it('personal_account: fetches only personal account', () => {
    const sources = getTransactionFilterSources('personal_account');
    expect(sources.fetchListingTransactions).toBe(false);
    expect(sources.fetchEntityStatusHistory).toBe(false);
    expect(sources.fetchPersonalAccount).toBe(true);
  });

  it('packages_promotions: fetches only listing transactions and entity history', () => {
    const sources = getTransactionFilterSources('packages_promotions');
    expect(sources.fetchListingTransactions).toBe(true);
    expect(sources.fetchEntityStatusHistory).toBe(true);
    expect(sources.fetchPersonalAccount).toBe(false);
  });

  it('packages_promotions does not include personal account (Paketlər və yerləşdirmələr tab)', () => {
    const sources = getTransactionFilterSources('packages_promotions');
    expect(sources.fetchPersonalAccount).toBe(false);
  });
});
