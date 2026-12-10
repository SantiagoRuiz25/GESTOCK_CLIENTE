import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { RouterTestingHarness } from '@angular/router/testing';

import { SessionService } from '../../../core/services/session.service';
import { LoginComponent } from './login';

@Component({ template: 'Inicio de GESTOCK' })
class InicioPruebaComponent {}

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      // El componente usa `RouterModule` en su plantilla y `Router` por
      // inyección. Sin el provider, falla con NG0201.
      providers: [
        provideRouter([
          { path: '', component: InicioPruebaComponent },
          { path: 'auth/login', component: LoginComponent },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('vuelve a la página pública al hacer clic en Volver al inicio', async () => {
    const harness = await RouterTestingHarness.create('/auth/login');
    const boton = harness.routeNativeElement!.querySelector<HTMLButtonElement>('.btn-back')!;
    expect(boton.type).toBe('button');
    boton.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/');
    expect(harness.routeNativeElement?.textContent).toContain('Inicio de GESTOCK');
  });

  it('muestra solo acceso por correo y contraseña, sin Google ni activar cuenta', () => {
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    expect(fixture.nativeElement.querySelector('.access-tabs')).toBeNull();
    expect(fixture.nativeElement.querySelector('.google-section')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Activar mi cuenta');
    http.expectNone('/v1/auth/google/desafio');
    http.verify();
  });

  it('inicia sesión directamente con correo y contraseña', () => {
    fixture.detectChanges();
    const http=TestBed.inject(HttpTestingController);
    const sesion=TestBed.inject(SessionService);
    const navegacion=vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    component.loginForm.patchValue({email:'admin@example.test',password:'Prueba-123'});
    component.procesarLogin();
    http.expectOne('/v1/auth/login').flush({accessToken:'b'.repeat(64),refreshToken:'c'.repeat(64),usuario:{id:2,nombre:'Admin',email:'admin@example.test',rol:'Administrador',empresa_id:10,empresa_configurada:true,permisos:['panel','empresas']}});
    expect(sesion.autenticado()).toBe(true);
    expect(component.loginForm.controls.password.value).toBe('');
    expect(navegacion).toHaveBeenCalledWith(['/app/panel']);
    http.expectNone('/v1/auth/login/confirmar');
    http.verify();
    sessionStorage.clear();
  });

  it('la cuenta pendiente no recibe sesión y se dirige a verificar correo', () => {
    const http = TestBed.inject(HttpTestingController);
    const sesion = TestBed.inject(SessionService);
    const navegacion = vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    component.loginForm.patchValue({email:'admin@example.test',password:'Prueba-123'});
    component.procesarLogin();
    http.expectOne('/v1/auth/login').flush({mensaje:'Completa la verificación de tu correo.',erroresCampos:{verificacion:'pendiente'}},{status:403,statusText:'Forbidden'});
    expect(sesion.autenticado()).toBe(false);
    expect(sesion.getAccessToken()).toBeNull();
    expect(navegacion).toHaveBeenCalledWith(['/auth/verificar-correo'],{state:{email:'admin@example.test'}});
    http.verify();
  });

  it('no guarda tokens de una respuesta desactualizada de desafío', () => {
    const http = TestBed.inject(HttpTestingController);
    const sesion = TestBed.inject(SessionService);
    const navegacion=vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    component.loginForm.patchValue({email:'admin@example.test',password:'Prueba-123'});
    component.procesarLogin();
    http.expectOne('/v1/auth/login').flush({requiere_codigo:true,desafio:'a'.repeat(64)},{status:202,statusText:'Accepted'});
    expect(sesion.autenticado()).toBe(false);
    expect(navegacion).not.toHaveBeenCalled();
    expect(component.errorMessage).toContain('Actualiza GESTOCK_MID');
    http.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('debe rechazar un correo inválido sin llamar a la API', () => {
    component.credentials = { email: 'no-es-un-correo', password: '123', rememberMe: false };
    component.onLogin();

    expect(component.errorMessage).toContain('correo electrónico válido');
    expect(component.isLoading).toBe(false);
  });

  it('valida el formulario reactivo en tiempo real sin imponer complejidad al login', () => {
    fixture.detectChanges();
    component.loginForm.setValue({ email: 'usuario@dominio', password: '123', recordar: false });
    expect(component.loginForm.invalid).toBe(true);
    component.loginForm.setValue({
      email: 'usuario@dominio.com',
      password: '12345678',
      recordar: false,
    });
    expect(component.loginForm.valid).toBe(true);
  });

  it('debe exigir correo y contraseña', () => {
    component.credentials = { email: '', password: '', rememberMe: false };
    component.onLogin();

    expect(component.errorMessage).toContain('obligatorios');
  });
});
