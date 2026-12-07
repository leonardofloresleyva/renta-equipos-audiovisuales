import { IsIn, IsOptional } from 'class-validator';
import type { FiltroEstadoArticulo } from 'src/dominio/entidades';
import { FiltrosArticuloDto } from './filtros.articulo.dto';

export class FiltrosArticuloAdminDto extends FiltrosArticuloDto {
  @IsOptional()
  @IsIn(['todos', 'activos', 'inactivos'], {
    message: 'El estado debe ser todos, activos o inactivos.',
  })
  estado?: FiltroEstadoArticulo;
}
