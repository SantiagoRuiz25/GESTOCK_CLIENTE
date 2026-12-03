import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfiguracionComponent } from './configuracion';
import { SessionService } from '../../core/services/session.service';

describe('ConfiguracionComponent', () => {
  let component: ConfiguracionComponent;
  let fixture: ComponentFixture<ConfiguracionComponent>;
  let http: HttpTestingController;
  const url = '/v1/usuarios/sesiones';
  const logout = vi.fn();
  const actual = {
    id: 15, navegador: 'Chrome de prueba', ultima_actividad: '2026-12-02T18:00:00Z',
    expira_en: '2026-12-03T02:00:00Z', es_actual: true,
  };
  const remota = { ...actual, id: 16, navegador: 'Firefox de prueba', es_actual: false };

  beforeEach(async () => {
    logout.mockClear();
    await TestBed.configureTestingModule({
      imports: [ConfiguracionComponent],
      providers: [
        provideHttpClient(), provideHttpClientTesting(), provideRouter([]),
        { provide: SessionService, useValue: { logout } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfiguracionComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    http.expectOne(url).flush({ Data: [actual, remota] });
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('debe crearse el componente de configuración', () => {
    expect(component).toBeTruthy();
  });

  it('debe alternar el estado de las notificaciones', () => {
    const estadoInicial = component.config.notificacionesEmail;
    component.config.notificacionesEmail = !estadoInicial;
    expect(component.config.notificacionesEmail).toBe(!estadoInicial);
  });

  it('muestra solo las sesiones del servidor y permite revocar una remota', async () => {
    const host: HTMLElement = fixture.nativeElement;
    const tab = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.trim().endsWith('Sesiones'))!;
    tab.click();
    http.expectOne(url).flush({ Data: [actual, remota] });
    await fixture.whenStable();
    expect(host.textContent).toContain('Chrome de prueba');
    expect(host.textContent).toContain('Firefox de prueba');
    expect(host.textContent).not.toContain('MacBook Pro');

    const revocar = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Revocar')!;
    revocar.click();
    const borrar = http.expectOne(url + '/16');
    expect(borrar.request.method).toBe('DELETE');
    borrar.flush({ Success: true });
    http.expectOne(url).flush({ Data: [actual] });
    await fixture.whenStable();
    expect(host.textContent).not.toContain('Firefox de prueba');
    expect(host.textContent).toContain('1 Activas');
  });

  it('cierra la sesión actual por medio de SessionService', () => {
    component.revocarSesion(actual.id, true);
    expect(logout).toHaveBeenCalledOnce();
  });
});
