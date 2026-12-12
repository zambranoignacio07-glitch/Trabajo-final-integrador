import { RepositorioTareas } from './persistence/RepositorioTareas';
import { GestorTareas } from './services/GestorTareas';
import { MenuConsola } from './ui/MenuConsola';

/**
 * Inicializa y arranca el sistema completo.
 */
async function main(): Promise<void> {
    const repositorio = new RepositorioTareas('tareas.json');
    const gestor = new GestorTareas(repositorio);
    const menu = new MenuConsola(gestor);

    await menu.iniciar();
}

main();