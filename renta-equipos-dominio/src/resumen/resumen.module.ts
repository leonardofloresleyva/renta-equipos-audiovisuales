import { Module } from '@nestjs/common';
import { ResultadosController } from './resultados.controller';
import { ResumenService } from './resumen.service';
import { RESUMEN_REPOSITORY } from './resumen.tokens';
import { ResumenPrismaRepository } from './infra/resumen.prisma.repository';

@Module({
  controllers: [ResultadosController],
  providers: [ResumenService, {
    provide: RESUMEN_REPOSITORY,
    useClass: ResumenPrismaRepository
  }]
})
export class ResumenModule {}
