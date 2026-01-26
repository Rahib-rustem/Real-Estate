import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PersonalAccountService } from './personal-account.service';
import { PersonalAccount, PersonalAccountTransaction, TransactionType, TransactionStatus, PaymentMethod } from '@apartments/database';
import { createMockRepository } from '../../test/utils/test-utils';

describe('PersonalAccountService', () => {
  let service: PersonalAccountService;
  let accountRepository: jest.Mocked<Repository<PersonalAccount>>;
  let transactionRepository: jest.Mocked<Repository<PersonalAccountTransaction>>;
  let dataSource: jest.Mocked<DataSource>;

  const mockAccount: PersonalAccount = {
    id: 'account-1',
    userId: 'user-1',
    balance: 1000,
    lastUpdated: new Date(),
    createdAt: new Date(),
    deletedAt: null,
  } as PersonalAccount;

  const mockTransaction: PersonalAccountTransaction = {
    id: 'txn-1',
    userId: 'user-1',
    type: TransactionType.TOP_UP,
    amount: 100,
    status: TransactionStatus.PENDING,
    createdAt: new Date(),
  } as PersonalAccountTransaction;

  beforeEach(async () => {
    const mockAccountRepo = createMockRepository();
    const mockTransactionRepo = createMockRepository();

    const mockDataSource = {
      transaction: jest.fn((cb) => cb({
        findOne: jest.fn(),
        save: jest.fn(),
        create: jest.fn(),
      })),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonalAccountService,
        { provide: getRepositoryToken(PersonalAccount), useValue: mockAccountRepo },
        { provide: getRepositoryToken(PersonalAccountTransaction), useValue: mockTransactionRepo },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<PersonalAccountService>(PersonalAccountService);
    accountRepository = module.get(getRepositoryToken(PersonalAccount));
    transactionRepository = module.get(getRepositoryToken(PersonalAccountTransaction));
    dataSource = module.get(DataSource);

    jest.clearAllMocks();
  });

  describe('getOrCreateAccount', () => {
    it('should return existing account', async () => {
      accountRepository.findOne.mockResolvedValue(mockAccount);

      const result = await service.getOrCreateAccount('user-1');

      expect(result).toEqual(mockAccount);
      expect(accountRepository.findOne).toHaveBeenCalledWith({
        where: { userId: 'user-1' },
      });
    });

    it('should create new account if not exists', async () => {
      const newAccount = { ...mockAccount, balance: 0 };
      accountRepository.findOne.mockResolvedValue(null);
      accountRepository.create.mockReturnValue(newAccount as any);
      accountRepository.save.mockResolvedValue(newAccount);

      const result = await service.getOrCreateAccount('user-1');

      expect(accountRepository.create).toHaveBeenCalled();
      expect(accountRepository.save).toHaveBeenCalled();
      expect(result.balance).toBe(0);
    });
  });

  describe('getBalance', () => {
    it('should return account balance', async () => {
      accountRepository.findOne.mockResolvedValue(mockAccount);

      const result = await service.getBalance('user-1');

      expect(result).toBe(1000);
    });

    it('should return 0 for new account', async () => {
      const newAccount = { ...mockAccount, balance: 0 };
      accountRepository.findOne.mockResolvedValue(null);
      accountRepository.create.mockReturnValue(newAccount as any);
      accountRepository.save.mockResolvedValue(newAccount);

      const result = await service.getBalance('user-1');

      expect(result).toBe(0);
    });
  });

  describe('topUp', () => {
    it('should create top-up transaction', async () => {
      transactionRepository.create.mockReturnValue(mockTransaction as any);
      transactionRepository.save.mockResolvedValue(mockTransaction);

      const result = await service.topUp('user-1', 100, PaymentMethod.BANK_CARD);

      expect(result.type).toBe(TransactionType.TOP_UP);
      expect(result.amount).toBe(100);
      expect(transactionRepository.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException for zero amount', async () => {
      await expect(service.topUp('user-1', 0, PaymentMethod.BANK_CARD)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for negative amount', async () => {
      await expect(service.topUp('user-1', -100, PaymentMethod.BANK_CARD)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException for amount exceeding limit', async () => {
      await expect(service.topUp('user-1', 15000, PaymentMethod.BANK_CARD)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('deduct', () => {
    it('should deduct from balance using transaction with pessimistic lock', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue({ ...mockAccount, balance: 500 }),
        save: jest.fn().mockImplementation((entity) => entity),
        create: jest.fn().mockReturnValue({
          ...mockTransaction,
          type: TransactionType.PURCHASE,
          amount: 100,
          status: TransactionStatus.COMPLETED,
        }),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      const result = await service.deduct('user-1', 100, 'Test purchase');

      expect(dataSource.transaction).toHaveBeenCalled();
      expect(mockManager.findOne).toHaveBeenCalledWith(
        PersonalAccount,
        expect.objectContaining({
          lock: { mode: 'pessimistic_write' },
        }),
      );
    });

    it('should throw NotFoundException if account not found', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      await expect(service.deduct('user-1', 100, 'Test')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException for insufficient balance', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue({ ...mockAccount, balance: 50 }),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      await expect(service.deduct('user-1', 100, 'Test')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('completeTransaction', () => {
    it('should complete pending transaction with pessimistic lock', async () => {
      const pendingTxn = { ...mockTransaction, status: TransactionStatus.PENDING };
      const mockManager = {
        findOne: jest.fn()
          .mockResolvedValueOnce(pendingTxn)
          .mockResolvedValueOnce(mockAccount),
        save: jest.fn().mockImplementation((entity) => entity),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      const result = await service.completeTransaction('txn-1');

      expect(result.status).toBe(TransactionStatus.COMPLETED);
      expect(mockManager.save).toHaveBeenCalled();
    });

    it('should return already completed transaction (idempotent)', async () => {
      const completedTxn = { ...mockTransaction, status: TransactionStatus.COMPLETED };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(completedTxn),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      const result = await service.completeTransaction('txn-1');

      expect(result.status).toBe(TransactionStatus.COMPLETED);
    });

    it('should throw NotFoundException for non-existent transaction', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
      };

      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      await expect(service.completeTransaction('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('getTransactions', () => {
    it('should return paginated transactions', async () => {
      const transactions = [mockTransaction];
      transactionRepository.findAndCount.mockResolvedValue([transactions, 1]);

      const result = await service.getTransactions('user-1');

      expect(result.transactions).toHaveLength(1);
      expect(result.total).toBe(1);
    });

    it('should filter by transaction type', async () => {
      transactionRepository.findAndCount.mockResolvedValue([[], 0]);

      await service.getTransactions('user-1', TransactionType.TOP_UP);

      expect(transactionRepository.findAndCount).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ type: TransactionType.TOP_UP }),
        }),
      );
    });
  });

  describe('issueRefund', () => {
    it('should create refund transaction', async () => {
      const refundTxn = {
        ...mockTransaction,
        type: TransactionType.REFUND,
        amount: 50,
      };
      accountRepository.findOne.mockResolvedValue(mockAccount);
      accountRepository.create.mockReturnValue(mockAccount as any);
      accountRepository.save.mockResolvedValue(mockAccount);
      transactionRepository.create.mockReturnValue(refundTxn as any);
      transactionRepository.save.mockResolvedValue(refundTxn);

      const completedTxn = { ...refundTxn, status: TransactionStatus.COMPLETED };
      const mockManager = {
        findOne: jest.fn()
          .mockResolvedValueOnce(refundTxn)
          .mockResolvedValueOnce(mockAccount),
        save: jest.fn().mockResolvedValue(completedTxn),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => {
        return cb(mockManager);
      });

      const result = await service.issueRefund('user-1', 50, 'Test refund');

      expect(transactionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: TransactionType.REFUND,
          amount: 50,
        }),
      );
    });

    it('should throw for zero refund amount', async () => {
      await expect(service.issueRefund('user-1', 0, 'Test')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw for refund exceeding limit', async () => {
      await expect(service.issueRefund('user-1', 60000, 'Test')).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
