import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { UsuariosService } from 'src/usuarios/usuarios.service';
import type { ArticuloRepository } from './repositorios/articulo.repository';
import { AJUSTE_EXISTENCIA_REPOSITORY, ARTICULO_REPOSITORY, PIEZAS_MANTENIMIENTO_REPOSITORY } from './inventario.tokens';
import type { AjusteExistenciaRepository } from './repositorios/ajuste.existencia.repository';
import type { PiezasMantenimientoRepository } from './repositorios/piezas.mantenimiento.repository';
import {
    AjusteExistencia,
    Articulo,
    FiltrosArticulo,
    FiltrosAjusteExistencia,
    FiltrosMantenimiento,
    PiezasMantenimiento,
    ArticuloFueraDeServicio
} from 'src/dominio/entidades';
import { CrearArticuloDto } from './dto/crear.articulo.dto';
import { ActualizarArticuloDto } from './dto/actualizar.articulo.dto';
import { FiltrosArticuloAdminDto } from './dto/filtros.articulo.admin.dto';
import { AjustarExistenciaDto } from './dto/ajustar.existencia.dto';
import { AdminNoEncontradoError, ArticuloNoEncontradoError, DisponibilidadInsuficienteError, EstadoAjusteNoValido, FechasInvalidasError, ReduccionStockInvalidaError } from 'src/dominio/errores';
import { CrearPiezaMantenimientoDto } from './dto/crear.pieza.mantenimiento.dto';
import { DisponibilidadService } from 'src/disponibilidad/disponibilidad.service';
import {
    eliminarFotografiasArticulo,
    guardarFotografiasArticulo,
    MAX_FOTOGRAFIAS_ARTICULO,
    type ArchivoFotografiaArticulo,
} from './almacenamiento-fotografias';

@Injectable()
export class InventarioService {

    constructor(
        @Inject(ARTICULO_REPOSITORY)
        private readonly articuloRepo: ArticuloRepository,
        @Inject(AJUSTE_EXISTENCIA_REPOSITORY)
        private readonly ajusteRepo: AjusteExistenciaRepository,
        @Inject(PIEZAS_MANTENIMIENTO_REPOSITORY)
        private readonly piezasRepo: PiezasMantenimientoRepository,
        // Servicios de soporte
        private readonly usuariosService: UsuariosService,
        private readonly dispoService: DisponibilidadService
    ) { }

    listarArticulos(): Promise<Articulo[]> {
        return this.articuloRepo.listar();
    }

    listarArticulosMantenimiento(): Promise<ArticuloFueraDeServicio[]> {
        return this.piezasRepo.listarArticulosMantenimiento();
    }

    buscarArticuloPorId(idArticulo: number): Promise<Articulo | null> {
        return this.articuloRepo.buscarPorId(idArticulo);
    }

    busquedaArticulosFiltrada(filtros: FiltrosArticulo): Promise<Articulo[]> {
        return this.articuloRepo.busquedaFiltrada(filtros, 'activos');
    }

    busquedaArticulosFiltradaAdmin(filtros: FiltrosArticuloAdminDto): Promise<Articulo[]> {
        return this.articuloRepo.busquedaFiltrada(filtros, filtros.estado ?? 'todos');
    }

    async cambiarEstado(id: number, activo: boolean): Promise<Articulo> {
        const articulo = await this.articuloRepo.buscarPorId(id);
        if (!articulo) throw new ArticuloNoEncontradoError(id);

        const actualizado = await this.articuloRepo.actualizar(id, { activo });
        if (!actualizado) throw new ArticuloNoEncontradoError(id);
        return actualizado;
    }

    listarAjustesExistencia(filtros: FiltrosAjusteExistencia = {}): Promise<AjusteExistencia[]> {
        return this.ajusteRepo.busquedaFiltrada(filtros);
    }

    listarPiezasMantenimiento(filtros: FiltrosMantenimiento = {}): Promise<PiezasMantenimiento[]> {
        return this.piezasRepo.busquedaFiltrada(filtros);
    }

    async crear(
        dto: CrearArticuloDto,
        fotografias: ArchivoFotografiaArticulo[] | undefined,
    ): Promise<Articulo> {
        const fotografiasUrl = await guardarFotografiasArticulo(fotografias);
        try {
            return await this.articuloRepo.crear({
                nombre: dto.nombre,
                descripcion: dto.descripcion,
                precioPorDia: dto.precioPorDia,
                existencias: dto.existencias,
                categoria: dto.categoria,
                fotografiasUrl,
                activo: true
            });
        } catch (error) {
            try {
                await eliminarFotografiasArticulo(fotografiasUrl);
            } catch (errorRollback) {
                throw new AggregateError(
                    [error, errorRollback],
                    'No se pudo crear el artículo ni revertir sus fotografías.',
                );
            }
            throw error;
        }
    }

    async actualizar(
        id: number,
        dto: ActualizarArticuloDto,
        fotografias: ArchivoFotografiaArticulo[] | undefined,
    ): Promise<Articulo> {
        const articulo = await this.articuloRepo.buscarPorId(id);
        if (!articulo) throw new ArticuloNoEncontradoError(id);

        const campos: Partial<Articulo> = {
            ...(dto.nombre !== undefined ? { nombre: dto.nombre } : {}),
            ...(dto.descripcion !== undefined ? { descripcion: dto.descripcion } : {}),
            ...(dto.precioPorDia !== undefined ? { precioPorDia: dto.precioPorDia } : {}),
            ...(dto.categoria !== undefined ? { categoria: dto.categoria } : {}),
        };

        const nuevasFotografias = fotografias ?? [];
        const manejaFotografias =
            dto.fotografiasConservadas !== undefined || nuevasFotografias.length > 0;

        if (!manejaFotografias) {
            const actualizado = await this.articuloRepo.actualizar(id, campos);
            if (!actualizado) throw new ArticuloNoEncontradoError(id);
            return actualizado;
        }

        const conservadas = dto.fotografiasConservadas ?? [];
        const ajenas = conservadas.filter(
            (url) => !articulo.fotografiasUrl.includes(url),
        );
        if (ajenas.length) {
            throw new BadRequestException(
                'Una de las fotografías a conservar no pertenece al artículo.',
            );
        }

        const totalFotografias = conservadas.length + nuevasFotografias.length;
        if (totalFotografias === 0) {
            throw new BadRequestException(
                'El artículo debe tener al menos una fotografía.',
            );
        }
        if (totalFotografias > MAX_FOTOGRAFIAS_ARTICULO) {
            throw new BadRequestException(
                `No puedes tener más de ${MAX_FOTOGRAFIAS_ARTICULO} fotografías.`,
            );
        }

        let guardadas: string[] = [];
        if (nuevasFotografias.length) {
            guardadas = await guardarFotografiasArticulo(nuevasFotografias);
        }

        try {
            const actualizado = await this.articuloRepo.actualizar(id, {
                ...campos,
                fotografiasUrl: [...conservadas, ...guardadas],
            });
            if (!actualizado) throw new ArticuloNoEncontradoError(id);

            const removidas = articulo.fotografiasUrl.filter(
                (url) => !conservadas.includes(url),
            );
            if (removidas.length) {
                try {
                    await eliminarFotografiasArticulo(removidas);
                } catch {
                    // La limpieza de archivos es best-effort: la actualización ya quedó guardada.
                }
            }

            return actualizado;
        } catch (error) {
            if (guardadas.length) {
                try {
                    await eliminarFotografiasArticulo(guardadas);
                } catch {
                    // Best-effort: no enmascarar el error original.
                }
            }
            throw error;
        }
    }

    async ajustarExistencia(dto: AjustarExistenciaDto, adminId: number): Promise<AjusteExistencia> {
        // Verifica la existencia del artículo
        const articulo = await this.articuloRepo.buscarPorId(dto.articuloId);
        if (!articulo) throw new ArticuloNoEncontradoError(dto.articuloId);

        // Verifica la existencia del administrador
        const admin = await this.usuariosService.buscarAdminPorId(adminId);
        if (!admin) throw new AdminNoEncontradoError(adminId);

        // Nuevas existencias del artículo
        let existencias = articulo.existencias;

        // REGLA DE NEGOCIO 05 - PROHIBICION DE DECREMENTO DE EXISTENCIAS
        if (!dto.esIncremento) {

            const piezasApartadas = await this.dispoService.obtenerPiezasApartadas(dto.articuloId);
            const piezasDisponibles = articulo.existencias - piezasApartadas;
            if (piezasDisponibles - dto.cantidad < 0) throw new ReduccionStockInvalidaError();

            // No pueden restarse existencias adquiridas
            if (dto.motivo === 'adquisicion') throw new EstadoAjusteNoValido(dto.esIncremento);

            // Se resta la cantidad a las existencias
            existencias -= dto.cantidad;
        } else {
            // No pueden adquirirse artículos dañados o perdidos
            if (dto.motivo !== 'adquisicion') throw new EstadoAjusteNoValido(dto.esIncremento);

            // Se suma la cantidad a las existencias
            existencias += dto.cantidad;
        }

        return this.ajusteRepo.crearConActualizacionExistencias(
            { ...dto, adminId },
            articulo.existencias,
            existencias
        );
    }

    async registrarPiezasMantenimiento(dto: CrearPiezaMantenimientoDto, adminId: number): Promise<PiezasMantenimiento> {
        // Verifica la existencia del artículo
        const articulo = await this.articuloRepo.buscarPorId(dto.articuloId);
        if (!articulo) throw new ArticuloNoEncontradoError(dto.articuloId);

        // Verifica la existencia del administrador
        const admin = await this.usuariosService.buscarAdminPorId(adminId);
        if (!admin) throw new AdminNoEncontradoError(adminId);

        // Verifica la validez de las fechas
        if (dto.fechaInicio < new Date() || dto.fechaTermino < new Date() || dto.fechaTermino <= dto.fechaInicio) {
            throw new FechasInvalidasError();
        };

        // Verifica que se pueda apartar el artículo en el período (similar a la regla de negocio 01)
        const piezasApartadasPeriodo = await this.dispoService.obtenerPiezasApartadasPeriodo(articulo.id, dto.fechaInicio, dto.fechaTermino) + dto.cantidad;
        if (piezasApartadasPeriodo > articulo.existencias) throw new DisponibilidadInsuficienteError(articulo.nombre);

        return this.piezasRepo.crear({...dto, adminId});
    }
}
