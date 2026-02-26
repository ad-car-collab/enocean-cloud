import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { MongoClient, Db } from 'mongodb';
import { loadConfig } from '@enocean/common';

const config = loadConfig();

@Injectable()
export class MongoService implements OnModuleDestroy {
  private client!: MongoClient;
  private db!: Db;

  async connect(): Promise<Db> {
    if (!this.db) {
      this.client = await MongoClient.connect(config.mongo.uri);
      this.db = this.client.db(config.mongo.dbName);
    }
    return this.db;
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.close();
    }
  }
}