import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  NgZone,
  OnInit,
  PLATFORM_ID,
  inject,
} from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';

@Component({
  selector: 'app-pagina',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './pagina.html',
  styleUrls: ['./pagina-panel.css', './pagina.css'],
})
export class PaginaComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private readonly document = inject(DOCUMENT);

  // Conserva el destino de WhatsApp que ya utilizaba la página.
  private readonly whatsapp = '573106863660';
  menuAbierto = false;
  prioridad = '';
  frecuencia = '';
  equipo = '';
  propuesta = '';

  private readonly zona = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  private readonly plataforma = inject(PLATFORM_ID);
  private temporizadorCarrusel?: ReturnType<typeof setInterval>;
  carruselPausado = false;
  carruselHover = false;
  carruselFoco = false;
  indiceCarrusel = 0;

  ngOnInit(): void {
    if (!isPlatformBrowser(this.plataforma)) return;
    this.carruselPausado =
      this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.reiniciarTemporizador();
    this.destroy.onDestroy(() => clearInterval(this.temporizadorCarrusel));
  }

  private reiniciarTemporizador(): void {
    if (!isPlatformBrowser(this.plataforma)) return;
    clearInterval(this.temporizadorCarrusel);
    this.zona.runOutsideAngular(() => {
      this.temporizadorCarrusel = setInterval(() => {
        if (this.carruselPausado || this.carruselHover || this.carruselFoco || this.document.hidden)
          return;
        this.indiceCarrusel = (this.indiceCarrusel + 1) % this.carrusel.length;
        this.cdr.markForCheck();
      }, 4000);
    });
  }

  alternarCarrusel(): void {
    this.carruselPausado = !this.carruselPausado;
    this.reiniciarTemporizador();
  }

  seleccionarCarrusel(indice: number): void {
    this.indiceCarrusel = indice;
    this.reiniciarTemporizador();
  }
  readonly carrusel = [
    { numero: '01', titulo: 'Empresas', texto: 'Organiza tus operaciones' },
    { numero: '02', titulo: 'Bodegas', texto: 'Consulta la capacidad' },
    { numero: '03', titulo: 'Productos', texto: 'Gestiona existencias' },
    { numero: '04', titulo: 'Movimientos', texto: 'Registra entradas y salidas' },
    { numero: '05', titulo: 'Informes', texto: 'Exporta el historial' },
    { numero: '06', titulo: 'Usuarios', texto: 'Controla permisos' },
  ];
  get carruselVisible() {
    return Array.from(
      { length: 3 },
      (_, i) => this.carrusel[(this.indiceCarrusel + i) % this.carrusel.length],
    );
  }
  moverCarrusel(direccion: number) {
    this.seleccionarCarrusel(
      (this.indiceCarrusel + direccion + this.carrusel.length) % this.carrusel.length,
    );
  }

  readonly modulos = [
    {
      numero: '01',
      icono: 'M3 3h18v18H3z M3 10h18 M10 10v11',
      titulo: 'Panel de control',
      texto:
        'Consulta existencias, valor del inventario, alertas y ocupación. Cambia entre empresas, bodegas o la vista general.',
      etiqueta: 'Visibilidad',
    },
    {
      numero: '02',
      icono: 'M3 7l9-4 9 4v14H3z M9 21v-8h6v8 M3 7h18',
      titulo: 'Empresas y bodegas',
      texto:
        'Organiza tus centros de almacenamiento, vincúlalos con su empresa y gestiona su capacidad y estado operativo.',
      etiqueta: 'Organización',
    },
    {
      numero: '03',
      icono: 'M3 7l9-4 9 4-9 4z M3 7v10l9 4 9-4V7 M12 11v10',
      titulo: 'Inventario de productos',
      texto:
        'Registra y actualiza productos, consulta categorías, controla cantidades y asigna códigos consecutivos automáticamente.',
      etiqueta: 'Control',
    },
    {
      numero: '04',
      icono: 'M3 7h17 M16 3l4 4-4 4 M21 17H4 M8 13l-4 4 4 4',
      titulo: 'Recepción y despachos',
      texto:
        'Registra entradas y salidas, valida movimientos y consulta el impacto sobre las existencias de cada producto.',
      etiqueta: 'Operación',
    },
    {
      numero: '05',
      icono: 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h6',
      titulo: 'Historial e informes',
      texto:
        'Filtra el historial logístico por fecha, producto y responsable. Descarga un informe Excel con el detalle de los movimientos.',
      etiqueta: 'Trazabilidad',
    },
    {
      numero: '06',
      icono: 'M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z M8 12l3 3 5-6',
      titulo: 'Roles y usuarios',
      texto:
        'Administra usuarios, sus permisos de acceso y la recuperación de credenciales. Cada rol trabaja en los módulos autorizados.',
      etiqueta: 'Acceso',
    },
  ];

  readonly pasos = [
    {
      titulo: 'Configura tu operación',
      texto: 'Registra empresas, crea bodegas y define su capacidad.',
    },
    {
      titulo: 'Organiza tus productos',
      texto: 'Asigna categorías, bodegas, precios y cantidades iniciales.',
    },
    {
      titulo: 'Registra cada movimiento',
      texto: 'Controla la mercancía que entra y sale del inventario.',
    },
    {
      titulo: 'Consulta y decide',
      texto: 'Revisa alertas, compara bodegas y exporta el historial.',
    },
  ];

  readonly preguntas = [
    {
      pregunta: '¿Qué es GESTOCK y para quién está diseñado?',
      respuesta:
        'Es una plataforma web de gestión de inventarios y operaciones de bodega. Está pensada para empresas con una o varias bodegas, equipos logísticos y responsables que necesitan consultar sus existencias de forma organizada.',
    },
    {
      pregunta: '¿Puedo gestionar varias empresas y bodegas?',
      respuesta:
        'Sí. El panel permite seleccionar una empresa, consultar todas sus bodegas activas o elegir una bodega específica. La asignación de bodegas a empresas se realiza desde el inventario.',
    },
    {
      pregunta: '¿Cómo se controlan las entradas y salidas?',
      respuesta:
        'Los movimientos validados actualizan el stock del producto y dejan un registro en el historial. Las discrepancias pueden registrarse sin aplicar un cambio de existencias.',
    },
    {
      pregunta: '¿Puedo descargar informes?',
      respuesta:
        'El historial logístico permite filtrar movimientos y exportar los resultados a Excel, con información organizada para revisiones y análisis.',
    },
    {
      pregunta: '¿Todos los usuarios tienen los mismos permisos?',
      respuesta:
        'No. La plataforma contempla roles como administrador, supervisor, operario, auditor y técnico de mantenimiento. Los permisos dependen de la configuración del usuario.',
    },
    {
      pregunta: '¿Cómo se identifican los productos?',
      respuesta:
        'GESTOCK genera códigos consecutivos para productos y bodegas, facilitando su identificación y búsqueda en el inventario.',
    },
    {
      pregunta: '¿Cómo puedo solicitar acceso o una demostración?',
      respuesta:
        'Usa la sección de contacto para consultar al equipo. Si ya tienes una cuenta, entra mediante Iniciar sesión. Las personas pueden crear su propia empresa desde el registro.',
    },
  ];

  irAlSistema(): void {
    const ruta = this.authService.estaAutenticado()
      ? this.authService.obtenerRutaInicialPorRol()
      : '/auth/login';
    void this.router.navigate([ruta]);
  }

  irARegistro(): void {void this.router.navigate(['/auth/registro']);}

  irALogin(): void {
    void this.router.navigate(['/auth/login']);
  }

  irASeccion(id: string): void {
    this.menuAbierto = false;
    const seccion = this.document.getElementById(id);
    if (!seccion) return;
    // No cambia el hash de Angular (la URL usa /#/).
    seccion.scrollIntoView?.({ block: 'start' });
    seccion.focus({ preventScroll: true });
  }

  private enlaceWhatsApp(mensaje: string): string {
    return `https://wa.me/${this.whatsapp}?text=${encodeURIComponent(mensaje)}`;
  }

  get enlaceDemo(): string {
    return this.enlaceWhatsApp(
      'Hola, equipo GESTOCK. Me gustaría conocer la plataforma y solicitar una demostración.',
    );
  }

  get enlacePropuesta(): string {
    return this.enlaceWhatsApp(
      [
        'Hola, equipo GESTOCK. Quiero compartir una propuesta para la plataforma:',
        `Función prioritaria: ${this.prioridad || 'Sin especificar'}`,
        `Principal dificultad: ${this.frecuencia || 'Sin especificar'}`,
        `Tipo de operación: ${this.equipo || 'Sin especificar'}`,
        `Sugerencia: ${this.propuesta.trim() || 'Sin comentario adicional'}`,
      ].join('\n'),
    );
  }
}
