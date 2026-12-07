import { Transform } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class ActualizarArticuloDto {
  @IsOptional()
  @IsString({ message: 'El nombre debe ser texto.' })
  @IsNotEmpty({ message: 'El nombre es obligatorio.' })
  @MaxLength(200, { message: 'El nombre no puede superar los 200 caracteres.' })
  nombre?: string;

  @IsOptional()
  @IsString({ message: 'La descripción debe ser texto.' })
  @IsNotEmpty({ message: 'La descripción es obligatoria.' })
  @MaxLength(2000, {
    message: 'La descripción no puede superar los 2000 caracteres.',
  })
  descripcion?: string;

  @IsOptional()
  @IsNumber(
    { allowNaN: false, allowInfinity: false },
    { message: 'El precio por día debe ser un número válido.' },
  )
  @Min(0, { message: 'El precio por día no puede ser negativo.' })
  precioPorDia?: number;

  @IsOptional()
  @IsString({ message: 'La categoría debe ser texto.' })
  @IsNotEmpty({ message: 'La categoría es obligatoria.' })
  @MaxLength(100, {
    message: 'La categoría no puede superar los 100 caracteres.',
  })
  categoria?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') return undefined;
    const valores = Array.isArray(value) ? value : [value];
    return valores.map((elemento) => String(elemento));
  })
  @IsArray({ message: 'Las fotografías a conservar deben ser una lista.' })
  @IsString({
    each: true,
    message: 'Cada fotografía a conservar debe ser una ruta válida.',
  })
  fotografiasConservadas?: string[];
}
