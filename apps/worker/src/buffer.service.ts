import { AppConfig, BufferEntry, Logger, SensorEvent } from '@enocean/common';
import { Inject, Injectable } from '@nestjs/common';

import { MongoWriterService } from './mongo-writer.service';

const logger = new Logger('buffer-service');

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Buffers incoming sensor events per device and flushes them to MongoDB.
 *
 * Flush triggers:
 * - Timer: after FLUSH_INTERVAL_MS (default 500ms)
 * - Size: when buffer reaches FLUSH_MAX_BUFFER_SIZE (default 10)
 *
 * Known issues: there might be edge cases with concurrent flushes
 * but it works fine in our dev environment. — Jake, 2024-03
 */
@Injectable()
export class BufferService {
  private readonly buffers: Map<string, BufferEntry> = new Map();
  // Serializes concurrent flush triggers per device to prevent race conditions
  private readonly flushLocks: Map<string, Promise<void>> = new Map();
  
  private readonly intervalMs: number;
  private readonly maxBufferSize: number;
  private readonly debugDelayMs: number;

  constructor(
    @Inject('APP_CONFIG') private readonly config: AppConfig,
    private readonly mongoWriter: MongoWriterService,
  ) {
    this.intervalMs = config.flush.intervalMs;
    this.maxBufferSize = config.flush.maxBufferSize;
    this.debugDelayMs = config.flush.debugDelayMs;
  }

  addEvent(event: SensorEvent): void {
    let buffer = this.buffers.get(event.deviceId);
    if (!buffer) {
      buffer = { items: [], timer: null };
      this.buffers.set(event.deviceId, buffer);
    }

    buffer.items.push(event);

    if (!buffer.timer) {
      // Timer triggers a flush, which will handle its own cleanup inside the lock
      buffer.timer = setTimeout(() => this.flush(event.deviceId), this.intervalMs);
    }

    if (buffer.items.length >= this.maxBufferSize) {
      this.flush(event.deviceId);
    }
  }

  /**
   * Flush buffered events for a device to MongoDB.
   * Uses an atomic swap and per-device locking to ensure data integrity.
   */
  async flush(deviceId: string): Promise<void> {
    const existingLock = this.flushLocks.get(deviceId) || Promise.resolve();  
    
    const newLock = existingLock.then(async () => {
      const buffer = this.buffers.get(deviceId);
      if (!buffer || buffer.items.length === 0) return;

      // 1. Prevent redundant flushes by clearing the timer if it exists
      if (buffer.timer) {
        clearTimeout(buffer.timer);
        buffer.timer = null;
      }

      // 2. ATOMIC SWAP: Capture reference and replace with fresh array
      // This ensures addEvent() pushes to a NEW array while we await the write
      const toFlush = [...buffer.items];
      buffer.items = [];

      logger.debug(`Flushing ${toFlush.length} events for ${deviceId}`);

      if (this.debugDelayMs > 0) {
        await sleep(this.debugDelayMs);
      }

      try {
        await this.mongoWriter.writeEvents(deviceId, toFlush);
      } catch (err) {
        logger.error(`Flush failed for ${deviceId}: ${(err as Error).message}`);
        // RECOVERY LOGIC: Prepend failed events back to the buffer for the next retry
        const currentBuffer = this.buffers.get(deviceId);
        if (currentBuffer) {
          currentBuffer.items = [...toFlush, ...currentBuffer.items];
        } else {
          // If the buffer was deleted, recreate it with the failed events
          this.buffers.set(deviceId, { items: toFlush, timer: null });
        }
      }
    }).finally(() => {
      // 3. Memory Management: Clean up lock reference when the chain is empty
      if (this.flushLocks.get(deviceId) === newLock) {
        this.flushLocks.delete(deviceId);
      }
      
    });

    this.flushLocks.set(deviceId, newLock);
    return newLock;
  }

  async flushAll(): Promise<void> {
    const deviceIds = Array.from(this.buffers.keys());
    await Promise.all(deviceIds.map((id) => this.flush(id)));
  }

  getBufferSize(deviceId: string): number {
    return this.buffers.get(deviceId)?.items.length ?? 0;
  }
}