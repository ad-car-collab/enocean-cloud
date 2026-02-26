import { MongoClient, Db } from 'mongodb';
import { DevicesService } from '../devices/devices.service';
import { loadConfig } from '@enocean/common';

describe('Aggregate Integration', () => {
  let client: MongoClient;
  let db: Db;
  let service: DevicesService;

  beforeAll(async () => {
    const config = loadConfig();
    client = await MongoClient.connect(config.mongo.uri);
    db = client.db(config.mongo.dbName);
    service = new DevicesService(db);
    
    // Seed test data
    await db.collection('devices.history').insertMany([
      { deviceId: 'test-1', sensor: 'temp', value: 10, ts: 1000 },
      { deviceId: 'test-1', sensor: 'temp', value: 20, ts: 2000 },
      { deviceId: 'test-1', sensor: 'temp', value: 'invalid', ts: 3000 }, // Should be ignored
    ]);
  });

  afterAll(async () => {
    await db.collection('devices.history').deleteMany({ deviceId: 'test-1' });
    await client.close();
  });

  it('should aggregate 1m buckets correctly and ignore non-numeric values', async () => {
    const result = await service.getSensorAggregate({
      deviceId: 'test-1',
      sensor: 'temp',
      from: 0,
      to: 5000,
      interval: '1m',
    });

    expect(result).not.toBeNull();
    expect(result).toHaveLength(1);
    expect(result![0]).toEqual({
      ts: 0, // 1000 and 2000 both fall into the 0-60000 bucket
      min: 10,
      max: 20,
      avg: 15,
      count: 2,
    });
  });
  
  it('should return an empty array when no data matches the range', async () => {
    const result = await service.getSensorAggregate({
      deviceId: 'non-existent-device',
      sensor: 'temp',
      from: 0,
      to: 5000,
      interval: '1m',
    });

    expect(result).toBeInstanceOf(Array);
    expect(result).toHaveLength(0);
  });
});