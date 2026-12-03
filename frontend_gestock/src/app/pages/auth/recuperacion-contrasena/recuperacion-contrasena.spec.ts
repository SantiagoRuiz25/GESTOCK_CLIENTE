import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { RecuperacionContrasenaComponent } from './recuperacion-contrasena';

describe('RecuperacionContrasenaComponent', () => {
  let fixture: ComponentFixture<RecuperacionContrasenaComponent>;
  let http: HttpTestingController;
  const url = '/v1/auth/recuperacion';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecuperacionContrasenaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(RecuperacionContrasenaComponent);
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('avanza de paso con la respuesta y usa el token recibido para cambiar la contraseña', async () => {
    const component = fixture.componentInstance;
    component.datosRecuperacion.correo = 'prueba@example.test';
    component.solicitarRecuperacion();
    expect(component.isLoading()).toBe(true);
    const solicitar = http.expectOne(url + '/solicitar');
    expect(solicitar.request.body.email).toBe('prueba@example.test');
    solicitar.flush({ mensaje: 'Si el correo está registrado, recibirás un código.' });
    await fixture.whenStable();
    expect(component.pasoActual()).toBe(2);

    component.datosRecuperacion.codigo = '123456';
    component.validarCodigo();
    const verificar = http.expectOne(url + '/verificar');
    expect(verificar.request.body.codigo).toBe('123456');
    verificar.flush({ resetToken: 'token-prueba' });
    await fixture.whenStable();
    expect(component.pasoActual()).toBe(3);

    component.datosRecuperacion.nuevaPassword = 'NuevaClave-1';
    component.datosRecuperacion.confirmarPassword = 'NuevaClave-1';
    component.guardarNuevaPassword();
    const restablecer = http.expectOne(url + '/restablecer');
    expect(restablecer.request.body).toEqual({ resetToken: 'token-prueba', password: 'NuevaClave-1' });
    restablecer.flush({ mensaje: 'Contraseña actualizada.' });
    await fixture.whenStable();
    expect(component.pasoActual()).toBe(4);
    expect(fixture.nativeElement.textContent).toContain('Contraseña actualizada');
    expect(component.isLoading()).toBe(false);
  });
});
