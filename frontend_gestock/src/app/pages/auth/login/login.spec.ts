import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Component } from '@angular/core';
import { RouterTestingHarness } from '@angular/router/testing';

import { LoginComponent } from './login';

@Component({ template: 'Inicio de GESTOCK' })
class InicioPruebaComponent {}

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;

  beforeEach(async () => {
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

  it('solo solicita Google cuando se elige el acceso administrador', () => {
    fixture.detectChanges();
    const http = TestBed.inject(HttpTestingController);
    http.expectNone('/v1/auth/google/desafio');
    const tabs = fixture.nativeElement.querySelectorAll('.access-tabs button');
    tabs[1].click();
    const req = http.expectOne('/v1/auth/google/desafio');
    expect(req.request.method).toBe('POST');
    req.flush({ mensaje: 'No configurado' }, { status: 503, statusText: 'Unavailable' });
    fixture.detectChanges();
    expect(component.modoGoogle).toBe(true);
    expect(fixture.nativeElement.querySelector('.google-section').hidden).toBe(false);
    tabs[0].click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.google-section').hidden).toBe(true);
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
