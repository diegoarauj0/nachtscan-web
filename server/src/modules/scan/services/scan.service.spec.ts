import { SourceScanRepository } from '@/modules/source/repositories/sourceScan.repository.js';
import { SourcesQueueEvents } from '@/modules/source/sources.QueueEvents.js';
import { SourcesRegistry } from '@/modules/source/sources.registry.js';
import { LockService } from '@/modules/redis/services/lock.service.js';
import { QUEUES_CONSTANTS } from '@/modules/queue/queue.constants.js';
import { ScanRepository } from '../repositories/scan.repository.js';
import { SourceId } from '@/modules/source/source.type.js';
import { getQueueToken } from '@nestjs/bullmq';
import { ScanService } from './scan.service.js';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Job, Queue } from 'bullmq';

const createSourcesQueueEventsMock = () => ({
  on: vi.fn(),
  close: vi.fn(),
});

const createSourceScanRepositoryMock = () => ({
  findSourceScans: vi.fn(),
});

const createSourcesRegistryMock = () => ({
  sourcesInArray: vi.fn(),
});

const createScanRepositoryMock = () => ({
  findScan: vi.fn(),
  createPending: vi.fn(),
  updateToPending: vi.fn(),
  updateToFailed: vi.fn(),
  updateToComplete: vi.fn(),
});

const createLockServiceMock = () => ({
  withLock: vi.fn(),
  acquire: vi.fn(),
  release: vi.fn(),
});

const createSourcesQueueMock = () => ({
  addBulk: vi.fn(),
});

describe('ScanService', () => {
  const mockSourcesQueueEvents = createSourcesQueueEventsMock();
  const mockSourceScanRepository = createSourceScanRepositoryMock();
  const mockSourcesRegistry = createSourcesRegistryMock();
  const mockScanRepository = createScanRepositoryMock();
  const mockLockService = createLockServiceMock();
  const mockSourcesQueue = createSourcesQueueMock();

  let scanService: ScanService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ScanService,
        {
          provide: getQueueToken(QUEUES_CONSTANTS.SOURCES),
          useValue: mockSourcesQueue,
        },
        { provide: SourceScanRepository, useValue: mockSourceScanRepository },
        { provide: SourcesQueueEvents, useValue: mockSourcesQueueEvents },
        { provide: SourcesRegistry, useValue: mockSourcesRegistry },
        { provide: ScanRepository, useValue: mockScanRepository },
        { provide: LockService, useValue: mockLockService },
      ],
    }).compile();

    scanService = moduleRef.get(ScanService);

    vi.resetAllMocks();
    vi.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
  });

  describe('ScanService.scanNickname', () => {
    it("Deve criar um 'scan' pendente e enfileirar as fontes quando o 'scan' não existir.", async () => {
      mockLockService.withLock.mockImplementation(
        async (_key: string, _ttl: number, callback: () => Promise<unknown>) =>
          callback(),
      );
      mockSourcesRegistry.sourcesInArray.mockReturnValue([
        { sourceName: 'github', sourceId: SourceId.GitHub },
      ]);
      mockScanRepository.findScan.mockResolvedValue(null);

      await scanService.scanNickname('test');

      expect(mockLockService.withLock).toHaveBeenCalledWith(
        'lock:scan:test',
        60 * 5,
        expect.any(Function),
      );
      expect(mockScanRepository.createPending).toHaveBeenCalledWith('test');
      expect(mockSourcesQueue.addBulk).toHaveBeenCalledWith([
        { name: 'github', data: { nickname: 'test' } },
      ]);
    });

    it("Deve ignorar a criação do 'scan' quando ele já existir com status pendente.", async () => {
      mockLockService.withLock.mockImplementation(
        async (_key: string, _ttl: number, callback: () => Promise<unknown>) =>
          callback(),
      );
      mockSourcesRegistry.sourcesInArray.mockReturnValue([
        { sourceName: 'github', sourceId: SourceId.GitHub },
      ]);
      mockScanRepository.findScan.mockResolvedValue({
        nickname: 'test',
        status: 'pending',
      });

      await scanService.scanNickname('test');

      expect(mockScanRepository.createPending).not.toHaveBeenCalled();
      expect(mockScanRepository.updateToPending).not.toHaveBeenCalled();
      expect(mockSourcesQueue.addBulk).toHaveBeenCalled();
    });

    it("Deve atualizar o 'scan' existente para pendente quando ele estiver em um status não pendente.", async () => {
      mockLockService.withLock.mockImplementation(
        async (_key: string, _ttl: number, callback: () => Promise<unknown>) =>
          callback(),
      );
      mockSourcesRegistry.sourcesInArray.mockReturnValue([
        { sourceName: 'github', sourceId: SourceId.GitHub },
      ]);
      mockScanRepository.findScan.mockResolvedValue({
        nickname: 'test',
        status: 'completed',
      });

      await scanService.scanNickname('test');

      expect(mockScanRepository.updateToPending).toHaveBeenCalledWith('test');
      expect(mockSourcesQueue.addBulk).toHaveBeenCalled();
    });

    it("Deve atualizar para 'failed' quando ocorrer um erro durante o 'scan'.", async () => {
      mockLockService.withLock.mockImplementation(
        async (_key: string, _ttl: number, callback: () => Promise<unknown>) =>
          callback(),
      );
      mockSourcesRegistry.sourcesInArray.mockReturnValue([
        { sourceName: 'github', sourceId: SourceId.GitHub },
      ]);
      mockScanRepository.findScan.mockRejectedValue(new Error('find error'));

      await scanService.scanNickname('test');

      expect(mockScanRepository.updateToFailed).toHaveBeenCalledWith('test');
    });

    it("Não deve prosseguir quando o 'lock' não for adquirido.", async () => {
      mockLockService.withLock.mockResolvedValue(undefined);

      await scanService.scanNickname('test');

      expect(mockScanRepository.findScan).not.toHaveBeenCalled();
      expect(mockSourcesQueue.addBulk).not.toHaveBeenCalled();
    });

    it("Deve lidar com erros do 'updateToFailed'.", async () => {
      mockLockService.withLock.mockImplementation(
        async (_key: string, _ttl: number, callback: () => Promise<unknown>) =>
          callback(),
      );
      mockSourcesRegistry.sourcesInArray.mockReturnValue([
        { sourceName: 'github', sourceId: SourceId.GitHub },
      ]);
      mockScanRepository.findScan.mockRejectedValue(new Error('find error'));
      mockScanRepository.updateToFailed.mockRejectedValue(
        new Error('save error'),
      );

      await expect(scanService.scanNickname('test')).resolves.toBeUndefined();

      expect(mockScanRepository.updateToFailed).toHaveBeenCalledWith('test');
    });
  });

  describe('ScanService.onModuleDestroy', () => {
    it("Deve fecha o 'sourcesQueueEvents'.", async () => {
      mockSourcesQueueEvents.close.mockResolvedValue(undefined);

      await scanService.onModuleDestroy();

      expect(mockSourcesQueueEvents.close).toHaveBeenCalledWith();
    });
  });

  describe('ScanService.onModuleInit', () => {
    it("Deve adicionar 'failed' event.", () => {
      scanService.onModuleInit();

      expect(mockSourcesQueueEvents.on).toHaveBeenCalledWith(
        'failed',
        expect.anything(),
      );
    });

    it("Deve adicionar 'completed' event.", () => {
      scanService.onModuleInit();

      expect(mockSourcesQueueEvents.on).toHaveBeenCalledWith(
        'completed',
        expect.anything(),
      );
    });

    it("Deve chamar o método 'completeScanIfFinished' quando o event 'failed' for chamado.", async () => {
      const completeSpy = vi.spyOn(
        scanService as unknown as {
          completeScanIfFinished: (nickname: string) => Promise<void>;
        },
        'completeScanIfFinished',
      );
      completeSpy.mockResolvedValue(undefined);

      scanService.onModuleInit();

      const callback = mockSourcesQueueEvents.on.mock.calls.find(
        ([event]) => event === 'failed',
      )?.[1] as (props: { jobId: string }) => void;

      vi.spyOn(Job, 'fromId').mockResolvedValue({
        data: { nickname: 'test' },
      } as unknown as Job);

      callback({ jobId: 'jobId' });

      await vi.waitFor(() => expect(completeSpy).toHaveBeenCalledWith('test'));

      expect(Job.fromId).toHaveBeenCalledWith(
        mockSourcesQueue as unknown as Queue,
        'jobId',
      );
    });

    it("Deve chamar o método 'completeScanIfFinished' quando o event 'completed' for chamado.", async () => {
      const completeSpy = vi.spyOn(
        scanService as unknown as {
          completeScanIfFinished: (nickname: string) => Promise<void>;
        },
        'completeScanIfFinished',
      );
      completeSpy.mockResolvedValue(undefined);

      scanService.onModuleInit();

      const callback = mockSourcesQueueEvents.on.mock.calls.find(
        ([event]) => event === 'completed',
      )?.[1] as (props: { jobId: string }) => void;

      vi.spyOn(Job, 'fromId').mockResolvedValue({
        data: { nickname: 'test' },
      } as unknown as Job);

      callback({ jobId: 'jobId' });

      await vi.waitFor(() => expect(completeSpy).toHaveBeenCalledWith('test'));

      expect(Job.fromId).toHaveBeenCalledWith(
        mockSourcesQueue as unknown as Queue,
        'jobId',
      );
    });
  });

  describe('ScanService.findStatusNickname', () => {
    it("Deve retornar o 'scan' e os 'sources' quando o 'scan' existir.", async () => {
      const scan = {
        nickname: 'test',
        status: 'pending',
        createdAt: 'now',
        startedAt: 'now',
        completedAt: null,
      };
      const sources = { github: { sourceId: 'github', status: 'pending' } };

      mockScanRepository.findScan.mockResolvedValue(scan);
      mockSourceScanRepository.findSourceScans.mockResolvedValue(
        sources as never,
      );

      const result = await scanService.findStatusNickname('test');

      expect(result).toEqual({ scan, sources });
    });

    it("Deve retornar 'null' quando o 'scan' não existir.", async () => {
      mockScanRepository.findScan.mockResolvedValue(null);

      const result = await scanService.findStatusNickname('test');

      expect(result).toBeNull();
    });
  });
});
