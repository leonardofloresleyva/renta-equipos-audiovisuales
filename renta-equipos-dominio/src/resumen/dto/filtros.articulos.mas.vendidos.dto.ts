import { IsDate, IsNumber, Max, Min } from "class-validator";

export class FiltrosArticulosMasVendidosDto {
    @IsNumber(
        { allowNaN: false, allowInfinity: false, maxDecimalPlaces: 0 },
        { message: 'La cantidad debe ser un número entero.' },
    )
    @Min(1, { message: 'La cantidad debe ser al menos 1.' })
    @Max(100, { message: 'La cantidad no puede ser mayor a 100.' })
    cantidad: number;

    @IsDate({message: "Fecha de inicio inválida."})
    fechaInicio: Date;

    @IsDate({message: "Fecha de fin inválida."})
    fechaFin: Date;
}