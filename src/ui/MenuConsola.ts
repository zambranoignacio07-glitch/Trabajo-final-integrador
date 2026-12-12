import * as readline from 'readline/promises';
import { GestorTareas, ActualizacionTareaDTO } from '../services/GestorTareas';
import { Tarea } from '../models/Tarea';
import {
    IEstrategiaOrdenamiento,
    OrdenPorTitulo,
    OrdenPorVencimiento,
    OrdenPorCreacion,
    OrdenPorDificultad
} from '../strategies/Ordenamiento';
import {
    normalizarEstado,
    normalizarDificultad,
    parsearFechaVencimiento
} from '../utils/validadores';

/**
 * Gestiona la interacción por consola con el usuario.
 */
export class MenuConsola {
    private readonly rl: readline.Interface;
    private readonly gestor: GestorTareas;
    private readonly accionesMenu: Record<string, () => Promise<void>>;
    private readonly estrategiasOrden: Record<string, IEstrategiaOrdenamiento>;
    private ejecutando: boolean = true;

    /**
     * Inicializa la interfaz de consola vinculada al gestor de tareas.
     * @param {GestorTareas} gestor - Servicio principal de lógica de negocio.
     */
    constructor(gestor: GestorTareas) {
        this.gestor = gestor;
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });

        this.estrategiasOrden = {
            '1': new OrdenPorTitulo(),
            '2': new OrdenPorVencimiento(),
            '3': new OrdenPorCreacion(),
            '4': new OrdenPorDificultad()
        };

        this.accionesMenu = {
            '1': () => this.flujoCrearTarea(),
            '2': () => this.flujoListarTareas(),
            '3': () => this.flujoListarOrdenadas(),
            '4': () => this.flujoBuscarPorTexto(),
            '5': () => this.flujoEditarTarea(),
            '6': () => this.flujoEliminarTarea(),
            '7': () => this.flujoMostrarEstadisticas(),
            '8': () => this.flujoConsultasEInferencias(),
            '0': async () => { this.ejecutando = false; }
        };
    }

    /**
     * Inicia el ciclo principal de interacción hasta que el usuario decida salir.
     * @returns {Promise<void>}
     */
    public async iniciar(): Promise<void> {
        console.log('\n==============================================');
        console.log('   GESTOR DE TAREAS - INTEGRADOR FINAL');
        console.log('==============================================');

        while (this.ejecutando) {
            this.mostrarOpcionesPrincipales();
            const opcion = (await this.rl.question('\nSelecciona una opción: ')).trim();
            await this.ejecutarOpcion(opcion);
        }

        console.log('\nCambios guardados en tareas.json. ¡Hasta luego!');
        this.rl.close();
    }

    /**
     * Imprime las opciones disponibles del menú principal.
     */
    private mostrarOpcionesPrincipales(): void {
        console.log('\n--- MENÚ PRINCIPAL ---');
        console.log('1. Agregar nueva tarea');
        console.log('2. Ver todas las tareas');
        console.log('3. Ver tareas ordenadas (Título, Vencimiento, Creación, Dificultad)');
        console.log('4. Buscar tareas por texto');
        console.log('5. Ver detalle / Editar una tarea');
        console.log('6. Eliminar una tarea (Soft Delete)');
        console.log('7. Ver estadísticas del proyecto');
        console.log('8. Consultas e inferencias (Prioridad Alta, Vencidas, Relacionadas)');
        console.log('0. Salir');
    }

    /**
     * Despacha la acción correspondiente capturando errores de validación sin detener el programa.
     * @param {string} opcion - Clave ingresada por el usuario.
     */
    private async ejecutarOpcion(opcion: string): Promise<void> {
        const accion = this.accionesMenu[opcion];
        if (!accion) {
            console.log('\n[Aviso]: Opción no válida. Elige un número del 0 al 8.');
            return;
        }

        try {
            await accion();
        } catch (error) {
            const mensaje = error instanceof Error ? error.message : String(error);
            console.log(`\n[Error]: ${mensaje}`);
        }
    }

    // --- Flujos de Interacción ---

    /**
     * Solicita datos al usuario y crea una nueva tarea validada.
     */
    private async flujoCrearTarea(): Promise<void> {
        console.log('\n--- NUEVA TAREA ---');
        const titulo = await this.rl.question('Título (obligatorio, máx. 100 car.): ');
        const descripcion = await this.rl.question('Descripción (opcional, Enter para omitir): ');
        const difInput = await this.rl.question('Dificultad [1: Fácil, 2: Medio, 3: Difícil] (Enter = Fácil): ');
        const fechaInput = await this.rl.question('Fecha de vencimiento AAAA-MM-DD (Enter para omitir): ');

        const dificultad = difInput.trim() === '' ? 'Fácil' : normalizarDificultad(difInput);
        const vencimiento = parsearFechaVencimiento(fechaInput);

        const creada = this.gestor.crearTarea(titulo, descripcion, dificultad, vencimiento);
        console.log(`\n[OK]: Tarea "${creada.obtenerTitulo()}" creada y guardada.`);
    }

    /**
     * Lista todas las tareas activas en orden de registro.
     */
    private async flujoListarTareas(): Promise<void> {
        const tareas = this.gestor.listarActivas();
        this.renderizarListaTareas('LISTADO DE TAREAS ACTIVAS', tareas);
    }

    /**
     * Solicita un criterio de ordenamiento y aplica la estrategia polimórfica elegida.
     */
    private async flujoListarOrdenadas(): Promise<void> {
        console.log('\n--- CRITERIO DE ORDENAMIENTO ---');
        console.log('1. Título (A - Z)');
        console.log('2. Fecha de Vencimiento (Más próximas primero)');
        console.log('3. Fecha de Creación (Más recientes primero)');
        console.log('4. Dificultad (Mayor a menor)');

        const opcion = (await this.rl.question('Elige un criterio (1-4): ')).trim();
        const estrategia = this.estrategiasOrden[opcion];

        if (!estrategia) {
            throw new Error('Criterio de ordenamiento no válido.');
        }

        const ordenadas = this.gestor.listarActivas(estrategia);
        this.renderizarListaTareas(`TAREAS ORDENADAS POR: ${estrategia.nombre.toUpperCase()}`, ordenadas);
    }

    /**
     * Busca tareas activas por coincidencia de texto en título o descripción.
     */
    private async flujoBuscarPorTexto(): Promise<void> {
        const texto = await this.rl.question('\nIngresa palabra o frase a buscar: ');
        const resultados = this.gestor.buscarPorTexto(texto);
        this.renderizarListaTareas(`RESULTADOS PARA "${texto.trim()}"`, resultados);
    }

    /**
     * Permite inspeccionar el detalle completo de una tarea y editar cualquiera de sus atributos.
     */
    private async flujoEditarTarea(): Promise<void> {
        const tarea = await this.seleccionarTareaActiva('editar o ver detalle');
        if (!tarea) return;

        this.renderizarDetalleTarea(tarea);

        const confirmar = (await this.rl.question('\n¿Deseas modificar esta tarea? (s/n): ')).trim().toLowerCase();
        if (confirmar !== 's' && confirmar !== 'si' && confirmar !== 'sí') {
            return;
        }

        console.log('(Presiona Enter en cualquier campo para conservar su valor actual)');
        const nuevoTitulo = await this.rl.question(`Nuevo título [${tarea.obtenerTitulo()}]: `);
        const nuevaDesc = await this.rl.question(`Nueva descripción [${tarea.obtenerDescripcion() || 'vacía'}]: `);
        const nuevoEstado = await this.rl.question(`Nuevo estado [1:Pendiente, 2:En Curso, 3:Terminada, 4:Cancelada]: `);
        const nuevaDif = await this.rl.question(`Nueva dificultad [1:Fácil, 2:Medio, 3:Difícil]: `);
        const nuevaFecha = await this.rl.question(`Nuevo vencimiento AAAA-MM-DD (o "-" para quitar): `);

        const cambios: ActualizacionTareaDTO = {};
        if (nuevoTitulo.trim() !== '') cambios.titulo = nuevoTitulo;
        if (nuevaDesc.trim() !== '') cambios.descripcion = nuevaDesc;
        if (nuevoEstado.trim() !== '') cambios.estado = normalizarEstado(nuevoEstado);
        if (nuevaDif.trim() !== '') cambios.dificultad = normalizarDificultad(nuevaDif);
        if (nuevaFecha.trim() === '-') {
            cambios.fechaVencimiento = null;
        } else if (nuevaFecha.trim() !== '') {
            cambios.fechaVencimiento = parsearFechaVencimiento(nuevaFecha);
        }

        this.gestor.actualizarTarea(tarea.obtenerId(), cambios);
        console.log('\n[OK]: Tarea actualizada correctamente.');
    }

    /**
     * Ejecuta una eliminación lógica (soft delete) previa confirmación del usuario.
     */
    private async flujoEliminarTarea(): Promise<void> {
        const tarea = await this.seleccionarTareaActiva('eliminar');
        if (!tarea) return;

        const confirmar = (await this.rl.question(`¿Confirmas eliminar "${tarea.obtenerTitulo()}"? (s/n): `))
            .trim()
            .toLowerCase();

        if (confirmar === 's' || confirmar === 'si' || confirmar === 'sí') {
            this.gestor.eliminarTarea(tarea.obtenerId());
            console.log('\n[OK]: Tarea marcada como eliminada.');
        } else {
            console.log('\nOperación cancelada.');
        }
    }

    /**
     * Muestra en pantalla las estadísticas calculadas de forma funcional.
     */
    private async flujoMostrarEstadisticas(): Promise<void> {
        const stats = this.gestor.obtenerEstadisticas();
        console.log('\n--- ESTADÍSTICAS DE TAREAS ---');
        console.log(`Total de tareas activas:    ${stats.totalActivas}`);
        console.log(`Tareas eliminadas (lógico): ${stats.totalEliminadas}`);

        console.log('\nDesglose por Estado:');
        stats.porEstado.forEach((item) => {
            console.log(`  - ${item.categoria.padEnd(10)}: ${item.cantidad} (${item.porcentaje}%)`);
        });

        console.log('\nDesglose por Dificultad:');
        stats.porDificultad.forEach((item) => {
            console.log(`  - ${item.categoria.padEnd(10)}: ${item.cantidad} (${item.porcentaje}%)`);
        });
    }

    /**
     * Submenú para ejecutar las consultas e inferencias funcionales.
     */
    private async flujoConsultasEInferencias(): Promise<void> {
        console.log('\n--- CONSULTAS E INFERENCIAS ---');
        console.log('1. Listado de tareas de Prioridad Alta (Difíciles no finalizadas)');
        console.log('2. Listado de tareas Vencidas');
        console.log('3. Listado de tareas Relacionadas a una tarea');

        const opcion = (await this.rl.question('Elige una consulta (1-3): ')).trim();

        if (opcion === '1') {
            const altas = this.gestor.inferirPrioridadAlta();
            this.renderizarListaTareas('INFERENCIA: TAREAS DE PRIORIDAD ALTA', altas);
            return;
        }

        if (opcion === '2') {
            const vencidas = this.gestor.inferirVencidas();
            this.renderizarListaTareas('INFERENCIA: TAREAS VENCIDAS', vencidas);
            return;
        }

        if (opcion === '3') {
            const base = await this.seleccionarTareaActiva('buscar relacionadas');
            if (!base) return;
            const relacionadas = this.gestor.inferirRelacionadas(base.obtenerId());
            this.renderizarListaTareas(`RELACIONADAS A "${base.obtenerTitulo()}"`, relacionadas);
            return;
        }

        throw new Error('Opción de consulta no válida.');
    }

    // --- Métodos Auxiliares de Presentación ---

    /**
     * Muestra la lista numerada de tareas activas y devuelve la elegida por índice.
     * @param {string} accionTexto - Descripción de la acción para el mensaje.
     * @returns {Promise<Tarea | null>} Tarea seleccionada o null si no hay tareas.
     */
    private async seleccionarTareaActiva(accionTexto: string): Promise<Tarea | null> {
        const tareas = this.gestor.listarActivas();
        if (tareas.length === 0) {
            console.log('\nNo hay tareas activas disponibles.');
            return null;
        }

        this.renderizarListaTareas('SELECCIONA UNA TAREA', tareas);
        const entrada = await this.rl.question(`Ingresa el número de tarea para ${accionTexto}: `);
        const indice = Number(entrada.trim()) - 1;

        if (!Number.isInteger(indice) || indice < 0 || indice >= tareas.length) {
            throw new Error('El número de tarea ingresado no es válido.');
        }

        return tareas[indice];
    }

    /**
     * Imprime en consola una colección de tareas de forma uniforme.
     * @param {string} encabezado - Título de la sección.
     * @param {ReadonlyArray<Tarea>} tareas - Lista de tareas a mostrar.
     */
    private renderizarListaTareas(encabezado: string, tareas: ReadonlyArray<Tarea>): void {
        console.log(`\n--- ${encabezado} (${tareas.length}) ---`);
        if (tareas.length === 0) {
            console.log('No se encontraron tareas para mostrar.');
            return;
        }

        tareas.forEach((tarea, idx) => {
            const vencimiento = tarea.obtenerFechaVencimiento();
            const textoVenc = vencimiento ? vencimiento.toISOString().split('T')[0] : 'Sin vencimiento';
            console.log(
                `${idx + 1}. [${tarea.obtenerEstado()}] ${tarea.obtenerTitulo()} | ` +
                `${tarea.obtenerDificultadVisual()} | Vence: ${textoVenc}`
            );
        });
    }

    /**
     * Muestra todos los atributos detallados de una tarea individual.
     * @param {Tarea} tarea - Tarea a inspeccionar.
     */
    private renderizarDetalleTarea(tarea: Tarea): void {
        const venc = tarea.obtenerFechaVencimiento();
        console.log('\n--- DETALLE DE TAREA ---');
        console.log(`ID:              ${tarea.obtenerId()}`);
        console.log(`Título:          ${tarea.obtenerTitulo()}`);
        console.log(`Descripción:     ${tarea.obtenerDescripcion() || '(Sin descripción)'}`);
        console.log(`Estado:          ${tarea.obtenerEstado()}`);
        console.log(`Dificultad:      ${tarea.obtenerDificultadVisual()}`);
        console.log(`Creación:        ${tarea.obtenerFechaCreacion().toLocaleString('es-AR')}`);
        console.log(`Última edición:  ${tarea.obtenerFechaUltimaEdicion().toLocaleString('es-AR')}`);
        console.log(`Vencimiento:     ${venc ? venc.toISOString().split('T')[0] : 'No establecido'}`);
    }
}