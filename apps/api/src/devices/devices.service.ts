import { Inject, Injectable } from '@nestjs/common';
import { Db, Collection, Filter } from 'mongodb';
import { DeviceHistoryDoc } from '@enocean/common';

export interface AggregateBucket {
  ts: number;
  min: number;
  max: number;
  avg: number;
  count: number;
}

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

  async getSensorAggregate(params: {
    deviceId: string;
    sensor: string;
    from: number;
    to: number;
    interval: string;
  }): Promise<AggregateBucket[] | null> {
    const { deviceId, sensor, from, to, interval } = params;

    // Map intervals to milliseconds
    const intervals: Record<string, number> = {
      '1m': 60 * 1000,
      '5m': 5 * 60 * 1000,
      '1h': 60 * 60 * 1000,
      '1d': 24 * 60 * 60 * 1000,
    };

    const intervalMs = intervals[interval];

    const pipeline = [
      // 1. Match relevant documents
      {
        $match: {
          deviceId,
          sensor,
          ts: { $gte: from, $lte: to },
          value: { $type: 'number' }, // Ensure we only aggregate numeric data
        },
      },
      // 2. Project the bucket (snapped timestamp)
      {
        $project: {
          value: 1,
          bucket: {
            $multiply: [
              { $floor: { $divide: ['$ts', intervalMs] } },
              intervalMs,
            ],
          },
        },
      },
      // 3. Group by bucket and calculate metrics
      {
        $group: {
          _id: '$bucket',
          min: { $min: '$value' },
          max: { $max: '$value' },
          avg: { $avg: '$value' },
          count: { $sum: 1 },
        },
      },
      // 4. Final formatting and sort
      {
        $project: {
          _id: 0,
          ts: '$_id',
          min: 1,
          max: 1,
          avg: 1,
          count: 1,
        },
      },
      { $sort: { ts: 1 } },
    ];

    return this.collection.aggregate<AggregateBucket>(pipeline).toArray();
  }
}