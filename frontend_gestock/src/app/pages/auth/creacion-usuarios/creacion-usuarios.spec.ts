import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { provideRouter } from '@angular/router';
import { CreacionUsuariosComponent } from './creacion-usuarios';
import { AuthService } from '../../../services/auth';
import { UsuarioSesion } from '../../../core/services/session.service';
import { ApiError } from '../../../core/models/api.model';

describe('CreacionUsuarios', () => {
  let fixture: ComponentFixture<CreacionUsuariosComponent>;
  let respuesta: Subject<UsuarioSesion>;

  beforeEach(async () => {
    respuesta = new Subject<UsuarioSesion>();
    await TestBed.configureTestingModule({
      imports: [CreacionUsuariosComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: { registrarUsuario: () => respuesta } }],
    }).compileComponents();
    fixture = TestBed.createComponent(CreacionUsuariosComponent);
    fixture.componentInstance.nuevoUsuario = {
      nombre: 'Usuario de prueba', correo: 'prueba@example.test',
      password: 'ClavePrueba-1', rol: 'Operario',
    };
    await fixture.whenStable();
  });

  it('muestra la confirmación y libera el botón cuando termina la petición', async () => {
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type=submit]');
    boton.click();
    await fixture.whenStable();
    expect(boton.disabled).toBe(true);
    respuesta.next({ id: 2, nombre: 'Usuario de prueba', email: 'prueba@example.test', rol: 'Operario' });
    respuesta.complete();
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain('Cuenta creada');
    expect(fixture.nativeElement.querySelector('#correo').value).toBe('');
  });

  it('muestra el error y libera el botón cuando falla la petición', async () => {
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type=submit]');
    boton.click();
    await fixture.whenStable();
    respuesta.error(new ApiError({ status: 409, mensaje: 'Ya existe una cuenta con ese correo.' }));
    await fixture.whenStable();
    expect(boton.disabled).toBe(false);
    expect(fixture.nativeElement.querySelector('[role=alert]').textContent).toContain('Ya existe una cuenta');
  });
});
