import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { VerificarCorreoComponent } from './verificar-correo';

describe('VerificarCorreoComponent', () => {
  let fixture: ComponentFixture<VerificarCorreoComponent>;
  let http: HttpTestingController;
  const url = '/v1/auth/verificacion';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VerificarCorreoComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(VerificarCorreoComponent);
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('solo confirma la activación después de recibir respuesta del MID', async () => {
    const componente = fixture.componentInstance;
    componente.email = 'prueba@example.test';
    componente.codigo = '123456';
    componente.confirmar();
    const solicitud = http.expectOne(url + '/confirmar');
    expect(solicitud.request.body).toEqual({ email: 'prueba@example.test', codigo: '123456' });
    expect(componente.activada()).toBe(false);
    solicitud.flush({ mensaje: 'Cuenta activa.' });
    await fixture.whenStable();
    expect(componente.activada()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Cuenta activada');
  });

  it('envía una petición de reenvío sin cambiar la activación', async () => {
    const componente = fixture.componentInstance;
    componente.email = 'prueba@example.test';
    componente.reenviar();
    http.expectOne(url + '/reenviar').flush({ mensaje: 'Si la cuenta está pendiente, recibirás un código.' });
    await fixture.whenStable();
    expect(componente.activada()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('recibirás un código');
  });
});
