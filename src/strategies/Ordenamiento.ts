import { Tarea } from '../models/Tarea';
import { DificultadTarea } from '../utils/validadores';

/**
 * Contrato común para cualquier algoritmo de ordenamiento de tareas.
 * Permite reemplazar condicionales extensos mediante polimorfismo.
 */
export interface IEstrategiaOrdenamiento {
    readonly nombre: string;
    ordenar(tareas: ReadonlyArray<Tarea>): Tarea[];
}

/**
 * Ordena las tareas alfabéticamente por su título (A - Z).
 */
export class OrdenPorTitulo implements IEstrategiaOrdenamiento {
    public readonly nombre = 'Título (A - Z)';

    /**
     * @param {ReadonlyArray<Tarea>} tareas - Lista original sin mutar.
     * @returns {Tarea[]} Nueva lista ordenada por título.
     */
    public ordenar(tareas: ReadonlyArray<Tarea>): Tarea[] {
        return [...tareas].sort((a, b) =>
            a.obtenerTitulo().localeCompare(b.obtenerTitulo(), 'es', { sensitivity: 'base' })
        );
    }
}

/**
 * Ordena las tareas por fecha de vencimiento (las más próximas primero).
 * Las tareas sin fecha de vencimiento se ubican al final.
 */
export class OrdenPorVencimiento implements IEstrategiaOrdenamiento {
    public readonly nombre = 'Fecha de Vencimiento (Más próximas primero)';

    /**
     * @param {ReadonlyArray<Tarea>} tareas - Lista original sin mutar.
     * @returns {Tarea[]} Nueva lista ordenada por vencimiento.
     */
    public ordenar(tareas: ReadonlyArray<Tarea>): Tarea[] {
        return [...tareas].sort((a, b) => {
            const fechaA = a.obtenerFechaVencimiento();
            const fechaB = b.obtenerFechaVencimiento();

            if (!fechaA && !fechaB) return 0;
            if (!fechaA) return 1;
            if (!fechaB) return -1;

            return fechaA.getTime() - fechaB.getTime();
        });
    }
}

/**
 * Ordena las tareas por fecha de creación (las más recientes primero).
 */
export class OrdenPorCreacion implements IEstrategiaOrdenamiento {
    public readonly nombre = 'Fecha de Creación (Más recientes primero)';

    /**
     * @param {ReadonlyArray<Tarea>} tareas - Lista original sin mutar.
     * @returns {Tarea[]} Nueva lista ordenada por creación.
     */
    public ordenar(tareas: ReadonlyArray<Tarea>): Tarea[] {
        return [...tareas].sort(
            (a, b) => b.obtenerFechaCreacion().getTime() - a.obtenerFechaCreacion().getTime()
        );
    }
}

/**
 * Ordena las tareas según su nivel de dificultad (de Difícil a Fácil).
 */
export class OrdenPorDificultad implements IEstrategiaOrdenamiento {
    public readonly nombre = 'Dificultad (Mayor a menor)';

    private readonly pesos: Record<DificultadTarea, number> = {
        'Difícil': 3,
        'Medio': 2,
        'Fácil': 1
    };

    /**
     * @param {ReadonlyArray<Tarea>} tareas - Lista original sin mutar.
     * @returns {Tarea[]} Nueva lista ordenada por dificultad.
     */
    public ordenar(tareas: ReadonlyArray<Tarea>): Tarea[] {
        return [...tareas].sort(
            (a, b) => this.pesos[b.obtenerDificultad()] - this.pesos[a.obtenerDificultad()]
        );
    }
}