import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { ScanController } from './../src/modules/scan/controllers/scan.controller.js';
import { ScanService } from './../src/modules/scan/services/scan.service.js';

const createScanServiceMock = () => ({
  scanNickname: vi.fn(),
  findStatusNickname: vi.fn(),
});

describe('Scan (e2e)', () => {
  const mockScanService = createScanServiceMock();

  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [ScanController],
      providers: [{ provide: ScanService, useValue: mockScanService }],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    vi.resetAllMocks();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /api/scan/:nickname deve responder 202 e solicitar o scan.', async () => {
    await request(app.getHttpServer()).post('/api/scan/octocat').expect(202);

    expect(mockScanService.scanNickname).toHaveBeenCalledWith('octocat');
  });

  it('GET /api/scan/:nickname/status deve responder 200 com o status do scan.', async () => {
    const expected = {
      notFound: 0,
      failures: 0,
      found: 1,
      length: 1,
      scan: {
        nickname: 'octocat',
        status: 'completed',
        createdAt: 'now',
        startedAt: 'now',
        completedAt: 'now',
      },
      sources: {
        github: {
          sourceId: 'github',
          sourceName: 'Github',
          status: 'found',
        },
      },
    };

    mockScanService.findStatusNickname.mockResolvedValue(expected);

    const response = await request(app.getHttpServer())
      .get('/api/scan/octocat/status')
      .expect(200);

    expect(response.body).toEqual(expected);
    expect(mockScanService.findStatusNickname).toHaveBeenCalledWith('octocat');
  });

  it('GET /api/scan/:nickname/status deve responder 404 quando o scan não existir.', async () => {
    mockScanService.findStatusNickname.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/api/scan/octocat/status')
      .expect(404);
  });
});
