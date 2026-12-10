import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import {
  AdministradorConRegistrosError,
  AdminNoEncontradoError,
  ArticuloEnMantenimientoError,
  ArticuloInactivoError,
  ArticuloNoEncontradoError,
  CancelacionReservaInvalidaError,
  CantidadExcesivaError,
  CantidadResultadosInvalidaError,
  ClienteConRegistrosError,
  ClienteNoEncontradoError,
  ClienteYaExisteError,
  DatosInvalidosError,
  DepositoGarantiaRequeridoError,
  DisponibilidadInsuficienteError,
  EmailYaRegistradoError,
  ErrorDeDominio,
  EstadoAjusteNoValido,
  EstadoReservaInvalidoError,
  ExistenciasModificadasConcurrentementeError,
  FechasInvalidasError,
  NoSePuedeEliminarPropiaCuentaError,
  ReduccionStockInvalidaError,
  ReservaNoEncontradaError,
  SolicitudCancelacionExistenteError,
  SolicitudNoEncontradaError,
} from 'src/dominio/errores';
import { Response } from 'express';

@Catch(ErrorDeDominio)
export class DominioExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Dominio');

  private codigoPara(error: ErrorDeDominio): number {
    if (
      error instanceof AdminNoEncontradoError ||
      error instanceof ArticuloNoEncontradoError ||
      error instanceof ClienteNoEncontradoError ||
      error instanceof ReservaNoEncontradaError ||
      error instanceof SolicitudNoEncontradaError
    ) { return HttpStatus.NOT_FOUND; }

    if (
      error instanceof DisponibilidadInsuficienteError ||
      error instanceof FechasInvalidasError ||
      error instanceof DepositoGarantiaRequeridoError ||
      error instanceof ArticuloEnMantenimientoError ||
      error instanceof ArticuloInactivoError ||
      error instanceof ReduccionStockInvalidaError ||
      error instanceof ExistenciasModificadasConcurrentementeError ||
      error instanceof CancelacionReservaInvalidaError ||
      error instanceof EstadoReservaInvalidoError
    ) { return HttpStatus.CONFLICT; }

    if (
      error instanceof EmailYaRegistradoError ||
      error instanceof ClienteYaExisteError ||
      error instanceof DatosInvalidosError ||
      error instanceof CantidadExcesivaError ||
      error instanceof EstadoAjusteNoValido ||
      error instanceof NoSePuedeEliminarPropiaCuentaError ||
      error instanceof ClienteConRegistrosError ||
      error instanceof AdministradorConRegistrosError ||
      error instanceof SolicitudCancelacionExistenteError
    ) { return HttpStatus.CONFLICT; }

    if (error instanceof CantidadResultadosInvalidaError) {
      return HttpStatus.BAD_REQUEST;
    }

    if (
      error instanceof DatosInvalidosError ||
      error instanceof CantidadExcesivaError
    ) { return HttpStatus.BAD_REQUEST; }

    return HttpStatus.INTERNAL_SERVER_ERROR;
  }

  catch(error: ErrorDeDominio, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<{ url: string; method: string }>();
    const estado = this.codigoPara(error);

    this.logger.warn(
      `${req.method} ${req.url} -> ${estado} ${error.constructor.name}`,
    );

    res.status(estado).json({
      statusCode: estado,
      error: error.constructor.name,
      message: error.message,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }
}
