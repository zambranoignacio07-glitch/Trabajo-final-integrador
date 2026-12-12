import { Tarea } from '../models/Tarea';
import { RepositorioTareas } from '../persistence/RepositorioTareas';
import { IEstrategiaOrdenamiento } from '../strategies/Ordenamiento';
import { EstadoTarea, DificultadTarea } from '../utils/validadores';
import {
    esTareaActiva,
    calcularEstadisticas,
    obtenerTareasPrioridadAlta,
    obtenerTareasVencidas,
    obtenerTareasRelacionadas,
    ReporteEstadisticas
} from './AnalizadorTareas';

/**
 * Estructura de campos opcionales para actualizar una tarea existente.
 */
export interface ActualizacionTareaDTO {
    titulo?: string;
    descripcion?: string;
    estado?: EstadoTarea;
    dificultad?: DificultadTarea;
    fechaVencimiento?: Date | null;
}

/**
 * Administra el ciclo de vida de las tareas y sincroniza cada cambio con la persistencia.
 */
export class GestorTareas {
    private tareas: Tarea[];
    private readonly repositorio: RepositorioTareas;

    /**
     * Inicializa el gestor cargando las tareas previamente guardadas en disco.
     * @param {RepositorioTareas} repositorio - Instancia encargada de la persistencia JSON.
     */
    constructor(repositorio: RepositorioTareas) {
        this.repositorio = repositorio;
        this.tareas = this.repositorio.cargar();
    }

    /**
     * Crea una nueva tarea, la incorpora a la colección y guarda en disco.
     * @param {string} titulo - Título de la tarea.
     * @param {string} [descripcion=''] - Descripción detallada.
     * @param {DificultadTarea} [dificultad='Fácil'] - Dificultad asignada.
     * @param {Date | null} [fechaVencimiento=null] - Fecha límite opcional.
     * @returns {Tarea} La tarea recién creada.
     */
    public crearTarea(
        titulo: string,
        descripcion: string = '',
        dificultad: DificultadTarea = 'Fácil',
        fechaVencimiento: Date | null = null
    ): Tarea {
        const nuevaTarea = new Tarea(titulo, descripcion, dificultad, fechaVencimiento);
        this.tareas = [...this.tareas, nuevaTarea];
        this.repositorio.guardar(this.tareas);
        return nuevaTarea;
    }

    /**
     * Obtiene todas las tareas activas (no eliminadas), aplicando opcionalmente una estrategia de orden.
     * @param {IEstrategiaOrdenamiento} [estrategia] - Estrategia polimórfica de ordenamiento.
     * @returns {Tarea[]} Lista de tareas activas.
     */
    public listarActivas(estrategia?: IEstrategiaOrdenamiento): Tarea[] {
        const activas = this.tareas.filter(esTareaActiva);
        return estrategia ? estrategia.ordenar(activas) : activas;
    }

    /**
     * Busca una tarea activa por su identificador único.
     * @param {string} id - ID de la tarea.
     * @returns {Tarea} Tarea encontrada.
     * @throws {Error} Si no existe una tarea activa con ese ID.
     */
    public buscarActivaPorId(id: string): Tarea {
        const encontrada = this.tareas.find(
            (tarea) => esTareaActiva(tarea) && tarea.obtenerId() === id
        );
        if (!encontrada) {
            throw new Error('No se encontró ninguna tarea activa con el identificador indicado.');
        }
        return encontrada;
    }

    /**
     * Filtra tareas activas cuyo título o descripción contengan el texto buscado.
     * @param {string} consulta - Texto a buscar.
     * @returns {Tarea[]} Tareas coincidentes.
     */
    public buscarPorTexto(consulta: string): Tarea[] {
        const termino = consulta.trim().toLowerCase();
        if (termino.length === 0) return [];

        return this.tareas.filter(
            (tarea) =>
                esTareaActiva(tarea) &&
                (tarea.obtenerTitulo().toLowerCase().includes(termino) ||
                    tarea.obtenerDescripcion().toLowerCase().includes(termino))
        );
    }

    /**
     * Modifica los atributos indicados de una tarea activa y persiste los cambios.
     * @param {string} id - Identificador de la tarea a editar.
     * @param {ActualizacionTareaDTO} cambios - Campos a actualizar.
     * @returns {Tarea} Tarea actualizada.
     */
    public actualizarTarea(id: string, cambios: ActualizacionTareaDTO): Tarea {
        const tarea = this.buscarActivaPorId(id);

        if (cambios.titulo !== undefined) tarea.cambiarTitulo(cambios.titulo);
        if (cambios.descripcion !== undefined) tarea.cambiarDescripcion(cambios.descripcion);
        if (cambios.estado !== undefined) tarea.cambiarEstado(cambios.estado);
        if (cambios.dificultad !== undefined) tarea.cambiarDificultad(cambios.dificultad);
        if (cambios.fechaVencimiento !== undefined) {
            tarea.cambiarFechaVencimiento(cambios.fechaVencimiento);
        }

        this.repositorio.guardar(this.tareas);
        return tarea;
    }

    /**
     * Realiza una eliminación lógica (soft delete) sobre una tarea activa y persiste el cambio.
     * @param {string} id - Identificador de la tarea a eliminar.
     */
    public eliminarTarea(id: string): void {
        const tarea = this.buscarActivaPorId(id);
        tarea.marcarComoEliminada();
        this.repositorio.guardar(this.tareas);
    }

    // --- Delegación a Funciones Puras de Estadística e Inferencia ---

    /**
     * Devuelve las estadísticas generales, por estado y por dificultad.
     * @returns {ReporteEstadisticas} Reporte estadístico.
     */
    public obtenerEstadisticas(): ReporteEstadisticas {
        return calcularEstadisticas(this.tareas);
    }

    /**
     * Obtiene el listado inferido de tareas de prioridad alta.
     * @returns {Tarea[]} Tareas de prioridad alta.
     */
    public inferirPrioridadAlta(): Tarea[] {
        return obtenerTareasPrioridadAlta(this.tareas);
    }

    /**
     * Obtiene el listado inferido de tareas vencidas al día de hoy.
     * @returns {Tarea[]} Tareas vencidas.
     */
    public inferirVencidas(): Tarea[] {
        return obtenerTareasVencidas(this.tareas);
    }

    /**
     * Obtiene el listado inferido de tareas relacionadas a la tarea indicada.
     * @param {string} idTarea - ID de la tarea de referencia.
     * @returns {Tarea[]} Tareas relacionadas.
     */
    public inferirRelacionadas(idTarea: string): Tarea[] {
        const tareaBase = this.buscarActivaPorId(idTarea);
        return obtenerTareasRelacionadas(this.tareas, tareaBase);
    }
}