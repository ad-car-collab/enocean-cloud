import { Inject, Injectable } from '@nestjs/common';
import { Db, Collection, Filter } from 'mongodb';
import { DeviceHistoryDoc } from '@enocean/common';

@Injectable()
export class DevicesService {
  private readonly collection: Collection<DeviceHistoryDoc>;

  constructor(@Inject('MONGO_DB') private readonly db: Db) {
    this.collection = this.db.collection('devices.history');
  }

  async getHistory(params: {
    deviceId: string;
    sensor?: string;
    from?: number;
    to?: number;
    page: number;
    limit: number;
  }) {
    const { deviceId, sensor, from, to, page, limit } = params;
    
    // Using proper Filter typing instead of 'any'
    const query: Filter<DeviceHistoryDoc> = { deviceId };

    if (sensor) query.sensor = sensor;
    
    // Explicit null/undefined checks to support timestamp 0
    if (from !== undefined || to !== undefined) {
      query.ts = {};
      if (from !== undefined) query.ts.$gte = from;
      if (to !== undefined) query.ts.$lte = to;
    }

    const [total, data] = await Promise.all([
      this.collection.countDocuments(query),
      this.collection
        .find(query)
        .sort({ ts: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray(),
    ]);

    return { data, total, page, limit };
  }
}