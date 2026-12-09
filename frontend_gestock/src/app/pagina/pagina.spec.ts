import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth';
import { PaginaComponent } from './pagina';

describe('PaginaComponent', () => {
  let fixture: ComponentFixture<PaginaComponent>;
  let component: PaginaComponent;
  let router: { navigate: ReturnType<typeof vi.fn> };
  let auth: {
    estaAutenticado: ReturnType<typeof vi.fn>;
    obtenerRutaInicialPorRol: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    router = { navigate: vi.fn().mockResolvedValue(true) };
    auth = {
      estaAutenticado: vi.fn().mockReturnValue(false),
      obtenerRutaInicialPorRol: vi.fn().mockReturnValue('/app/panel'),
    };
    await TestBed.configureTestingModule({
      imports: [PaginaComponent],
      providers: [
        { provide: Router, useValue: router },
        { provide: AuthService, useValue: auth },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PaginaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('navega el carrusel circular de funcionalidades sin cambiar de ruta', () => {
    expect(component.carruselVisible[0].titulo).toBe('Empresas');
    fixture.nativeElement.querySelector('[aria-label="Siguiente"]').click();
    fixture.detectChanges();
    expect(component.carruselVisible[0].titulo).toBe('Bodegas');
    component.moverCarrusel(-1);
    component.moverCarrusel(-1);
    expect(component.carruselVisible[0].titulo).toBe('Usuarios');
    expect(fixture.nativeElement.textContent).not.toMatch(/MQTT|IoT|ESP32|RFID|sensores/i);
  });

  it('avanza automáticamente, respeta pausa y libera el temporizador', () => {
    fixture.destroy();
    vi.useFakeTimers();
    try {
      fixture = TestBed.createComponent(PaginaComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      expect(component.indiceCarrusel).toBe(0);
      vi.advanceTimersByTime(4000);
      expect(component.indiceCarrusel).toBe(1);
      component.carruselHover = true;
      vi.advanceTimersByTime(4000);
      expect(component.indiceCarrusel).toBe(1);
      component.carruselHover = false;
      component.alternarCarrusel();
      vi.advanceTimersByTime(4000);
      expect(component.indiceCarrusel).toBe(1);
      component.alternarCarrusel();
      vi.advanceTimersByTime(4000);
      expect(component.indiceCarrusel).toBe(2);
      fixture.destroy();
      vi.advanceTimersByTime(8000);
      expect(component.indiceCarrusel).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('presenta los seis módulos, preguntas y datos de ejemplo identificados', () => {
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.module-card').length).toBe(6);
    expect(el.querySelectorAll('details').length).toBe(7);
    expect(el.textContent).toContain('Datos de ejemplo');
  });

  it('lleva al login al usuario sin sesión desde el botón principal', () => {
    fixture.nativeElement.querySelector('.hero-actions button').click();
    expect(router.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('redirige al módulo permitido para un usuario autenticado', () => {
    auth.estaAutenticado.mockReturnValue(true);
    auth.obtenerRutaInicialPorRol.mockReturnValue('/app/recepcion/recepcion-mercancias');
    component.irAlSistema();
    expect(router.navigate).toHaveBeenCalledWith(['/app/recepcion/recepcion-mercancias']);
  });

  it('navega entre secciones sin modificar el hash de la URL', () => {
    const seccion = fixture.nativeElement.querySelector('#soluciones') as HTMLElement;
    const scroll = vi.fn();
    Object.defineProperty(seccion, 'scrollIntoView', { value: scroll });
    component.menuAbierto = true;
    component.irASeccion('soluciones');
    expect(scroll).toHaveBeenCalled();
    expect(component.menuAbierto).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('abre y cierra el menú móvil', () => {
    const boton = fixture.nativeElement.querySelector('.mobile-toggle') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.nativeElement.querySelector('.nav').classList.contains('open')).toBe(true);
    boton.click();
    fixture.detectChanges();
    expect(boton.getAttribute('aria-expanded')).toBe('false');
  });

  it('requiere las tres respuestas y prepara un borrador de WhatsApp sin enviar datos', async () => {
    expect(fixture.nativeElement.querySelector('.proposal-form button').disabled).toBe(true);
    component.prioridad = 'Alertas de stock automáticas';
    component.frecuencia = 'Productos agotados';
    component.equipo = 'Varias bodegas';
    component.propuesta = 'Exportación & alertas';
    fixture.detectChanges();
    await fixture.whenStable();
    const link = fixture.nativeElement.querySelector('.proposal-form a') as HTMLAnchorElement;
    expect(link).toBeTruthy();
    const url = new URL(link.href);
    expect(url.hostname).toBe('wa.me');
    expect(url.pathname).toBe('/573106863660');
    expect(url.searchParams.get('text')).toContain('Exportación & alertas');
    expect(url.searchParams.get('text')).toContain('Varias bodegas');
    expect(link.target).toBe('_blank');
  });
});
