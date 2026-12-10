import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RolesUsuariosComponent } from './roles-yusuarios';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../../services/auth';

describe('RolesUsuariosComponent', () => {
  let component: RolesUsuariosComponent;
  let fixture: ComponentFixture<RolesUsuariosComponent>;
  let http: HttpTestingController;
  const usuario = {id: 7, nombre: 'Prueba', email:'prueba@example.test', rol:'Operario', rol_id:3,
    activo:false, verificacion_pendiente:true, correo_verificado_en:null, sesiones_activas:0};
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RolesUsuariosComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    fixture = TestBed.createComponent(RolesUsuariosComponent);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    vi.spyOn(TestBed.inject(AuthService), 'obtenerUsuarioActual').mockReturnValue({id:1,nombre:'Admin',email:'admin@example.test',rol:'Administrador'});
    fixture.detectChanges();
    http.expectOne('/v1/usuarios').flush({Data:[usuario]});
  });
  afterEach(() => http.verify());
  it('consulta usuarios reales y muestra el estado pendiente', () => {
    expect(component.listaUsuarios()).toEqual([usuario]);
    expect(component.pendientes()).toBe(1);
    expect(component.activos()).toBe(0);
    component.busqueda.set('no-existe');
    expect(component.visibles()).toEqual([]);
  });
  it('registra con contraseña y rol y vuelve a consultar el listado', () => {
    component.abrirModalCrear();
    component.nuevoUsuarioForm.setValue({nombre:'Nuevo',email:'nuevo@example.test',password:'Clave-123',rol:'Auditor',empresa_id:0});
    component.guardarNuevoUsuario();
    const r = http.expectOne('/v1/usuarios');
    expect(r.request.method).toBe('POST');
    expect(r.request.body.rol).toBe('Auditor');
    expect(r.request.body.password).toBe('Clave-123');
    r.flush({id:8,email:'nuevo@example.test',activo:false});
    http.expectOne('/v1/usuarios').flush({Data:[usuario]});
    expect(component.mensaje()).toContain('verificar');
    expect(component.modoCrear()).toBe(false);
  });
  it('guarda rol por API', () => {
    component.seleccionarUsuario(usuario);
    component.editarForm.controls.rol.setValue('Supervisor');
    component.guardarRol();
    const r = http.expectOne('/v1/usuarios/7');
    expect(r.request.method).toBe('PUT');
    expect(r.request.body.rol).toBe('Supervisor');
    r.flush({Success:true});
    http.expectOne('/v1/usuarios').flush({Data:[{...usuario,rol:'Supervisor'}]});
    expect(component.listaUsuarios()[0].rol).toBe('Supervisor');
  });
  it('no permite editar la propia cuenta', () => {
    component.seleccionarUsuario({...usuario,id:1});
    expect(component.seleccionado()).toBeNull();
  });
  it('no declara éxito si el MID registra la cuenta habilitada', () => {
    component.abrirModalCrear();
    component.nuevoUsuarioForm.setValue({nombre:'Nuevo',email:'nuevo@example.test',password:'Clave-123',rol:'Auditor',empresa_id:0});
    component.guardarNuevoUsuario();
    http.expectOne('/v1/usuarios').flush({id:8,email:'nuevo@example.test',activo:true});
    expect(component.mensaje()).toBe('');
    expect(component.error()).toContain('Actualiza el MID');
    expect(component.guardando()).toBe(false);
  });
  it('reactiva una cuenta desactivada mediante verificación', () => {
    component.seleccionarUsuario({...usuario, verificacion_pendiente:false});
    component.reactivar();
    const r = http.expectOne('/v1/usuarios/7/reactivar');
    expect(r.request.method).toBe('POST');
    r.flush({mensaje:'Cuenta pendiente de verificación'});
    http.expectOne('/v1/usuarios').flush({Data:[usuario]});
    expect(component.pendientes()).toBe(1);
  });
  it('desactiva solo tras confirmar', () => {
    component.seleccionarUsuario(usuario);
    component.desactivar();
    http.expectNone('/v1/usuarios/7');
    component.confirmarDesactivar.set(true);
    component.desactivar();
    const r = http.expectOne('/v1/usuarios/7');
    expect(r.request.method).toBe('DELETE');
    r.flush({Success:true});
    http.expectOne('/v1/usuarios').flush({Data:[{...usuario,verificacion_pendiente:false}]});
    expect(component.pendientes()).toBe(0);
  });

  it('guarda accesos personalizados y no permite entregar gestión de usuarios', () => {
    component.seleccionarUsuario(usuario);
    component.cambiarPermiso('inventario', false);
    component.cambiarPermiso('empresas', true);
    component.cambiarPermiso('usuarios', true);
    expect(component.permisosSeleccionados()).not.toContain('usuarios');
    component.guardarRol();
    const r = http.expectOne('/v1/usuarios/7');
    expect(r.request.body.personalizar_permisos).toBe(true);
    expect(r.request.body.permisos).toContain('empresas');
    expect(r.request.body.permisos).not.toContain('inventario');
    r.flush({Success:true});
    http.expectOne('/v1/usuarios').flush({Data:[usuario]});
  });
  it('restablece permisos del rol', () => {
    component.seleccionarUsuario({...usuario, permisos:['empresas'], permisos_personalizados:true});
    component.restaurarPermisos();
    expect(component.personalizar()).toBe(false);
    expect(component.permisosSeleccionados()).toContain('inventario');
    component.guardarRol();
    const r = http.expectOne('/v1/usuarios/7');
    expect(r.request.body.personalizar_permisos).toBe(false);
    r.flush({Success:true});
    http.expectOne('/v1/usuarios').flush({Data:[usuario]});
  });
});
