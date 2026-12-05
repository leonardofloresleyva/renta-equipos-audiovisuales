import { Module } from '@nestjs/common';
import { ResultadosController } from './resultados.controller';
import { ResultadosService } from './resultados.service';
import { RESULTADOS_REPOSITORY } from './resultados.tokens';
import { ResultadosPrismaRepository } from './infra/resultados.prisma.repository';

@Module({
  controllers: [ResultadosController],
  providers: [ResultadosService, {
    provide: RESULTADOS_REPOSITORY,
    useClass: ResultadosPrismaRepository
  }]
})
export class ResultadosModule {}
