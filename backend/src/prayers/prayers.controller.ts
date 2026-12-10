import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PrayersService } from './prayers.service';
import { CreatePrayerDto } from './dto/create-prayer.dto';
import { UpdatePrayerDto } from './dto/update-prayer.dto';
import { DeletePrayersBeforeDto } from './dto/delete-prayers-before.dto';

@Controller('prayers')
export class PrayersController {
  constructor(private prayersService: PrayersService) {}

  @Post()
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  create(@Body() dto: CreatePrayerDto) {
    return this.prayersService.create(dto);
  }

  @UseGuards(AuthGuard)
  @Post(':id/format')
  format(@Param('id', ParseIntPipe) id: number) {
    return this.prayersService.formatById(id);
  }

  @UseGuards(AuthGuard)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdatePrayerDto) {
    return this.prayersService.update(id, dto);
  }

  @UseGuards(AuthGuard)
  @Delete()
  removeUpTo(@Query() query: DeletePrayersBeforeDto) {
    return this.prayersService.removeUpTo(query.before);
  }

  @UseGuards(AuthGuard)
  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.prayersService.remove(id);
  }

  @UseGuards(AuthGuard)
  @Get()
  findAll(
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('type') type?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.prayersService.findAll({
      from,
      to,
      type,
      page: page ? parseInt(page, 10) : undefined,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }
}
