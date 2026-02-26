import { Module, Global } from '@nestjs/common';
import { HealthController } from './health.controller';
import { DevicesModule } from './devices/devices.module';
import { MongoService } from './mongo.service'; // Import from standalone file

@Global()
@Module({
  imports: [DevicesModule],
  controllers: [HealthController],
  providers: [
    MongoService,
    {
      provide: 'MONGO_DB',
      // Inject the service to use its connection logic
      useFactory: async (mongoService: MongoService) => mongoService.connect(),
      inject: [MongoService],
    },
  ],
  exports: ['MONGO_DB'],
})
export class ApiModule {}