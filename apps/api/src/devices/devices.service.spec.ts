import { Test, TestingModule } from '@nestjs/testing';
import { DevicesService } from './devices.service';

describe('DevicesService', () => {
  let service: DevicesService;
  let mockCollection: any;

  beforeEach(async () => {
    mockCollection = {
      countDocuments: jest.fn().mockResolvedValue(100),
      find: jest.fn().mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        toArray: jest.fn().mockResolvedValue([{ deviceId: 'dev-1', ts: 123 }]),
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DevicesService,
        {
          provide: 'MONGO_DB',
          useValue: { collection: () => mockCollection },
        },
      ],
    }).compile();

    service = module.get<DevicesService>(DevicesService);
  });

  it('should return paginated history (happy path)', async () => {
    const result = await service.getHistory({
      deviceId: 'dev-1',
      page: 1,
      limit: 10,
    });

    expect(result).toEqual({
      data: [{ deviceId: 'dev-1', ts: 123 }],
      total: 100,
      page: 1,
      limit: 10,
    });
    expect(mockCollection.countDocuments).toHaveBeenCalledWith({ deviceId: 'dev-1' });
  });

  it('should return aggregated sensor data', async () => {
    const mockAgg = [{ ts: 1000, min: 10, max: 20, avg: 15, count: 2 }];
    mockCollection.aggregate = jest.fn().mockReturnValue({
      toArray: jest.fn().mockResolvedValue(mockAgg),
    });

    const result = await service.getSensorAggregate({
      deviceId: 'dev-1',
      sensor: 'temp',
      from: 0,
      to: 2000,
      interval: '1m',
    });

    expect(result).toEqual(mockAgg);
    expect(mockCollection.aggregate).toHaveBeenCalled();
  });
});