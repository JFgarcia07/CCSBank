import { Module } from '@nestjs/common';
import { UnidadesController } from './unidades.controller.js';
import { UnidadesService } from './unidades.service.js';

@Module({
  controllers: [UnidadesController],
  providers: [UnidadesService],
})
export class UnidadesModule {}
