import { IsBoolean } from 'class-validator';

export class ActualizarEstadoArticuloDto {
  @IsBoolean({ message: 'El estado activo debe ser verdadero o falso.' })
  activo!: boolean;
}
