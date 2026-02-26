import { Controller, Get, Param, Query, BadRequestException } from '@nestjs/common';
import { DevicesService } from './devices.service';

@Controller('devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Get(':deviceId/history')
  async getHistory(
    @Param('deviceId') deviceId: string,
    @Query('sensor') sensor?: string,
    @Query('from') fromRaw?: string,
    @Query('to') toRaw?: string,
    @Query('page') pageRaw = '1',
    @Query('limit') limitRaw = '50',
  ) {
    const parseNum = (val: string, name: string) => {
      const parsed = Number(val);
      if (val !== undefined && isNaN(parsed)) {
        throw new BadRequestException(`Invalid ${name} parameter`);
      }
      return parsed;
    };

    const page = parseNum(pageRaw, 'page');
    const limit = Math.min(parseNum(limitRaw, 'limit'), 200);
    const from = (fromRaw !== undefined && fromRaw !== '') ? parseNum(fromRaw, 'from') : undefined;
    const to = (toRaw !== undefined && toRaw !== '') ? parseNum(toRaw, 'to') : undefined;

    if (page < 1) throw new BadRequestException('Page must be >= 1');
    if (limit < 1) throw new BadRequestException('Limit must be >= 1');
    if (from !== undefined && to !== undefined && from > to) {
      throw new BadRequestException('from cannot be greater than to');
    }

    return this.devicesService.getHistory({
      deviceId,
      sensor,
      from,
      to,
      page,
      limit,
    });
  }
}