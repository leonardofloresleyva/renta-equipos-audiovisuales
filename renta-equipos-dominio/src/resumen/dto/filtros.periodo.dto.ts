import { IsDate } from "class-validator";

export class FiltrosPeriodoDto {
    @IsDate({message: "Fecha de inicio inválida."})
    fechaInicio: Date;

    @IsDate({message: "Fecha de fin inválida."})
    fechaFin: Date;
}