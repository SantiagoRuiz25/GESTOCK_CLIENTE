import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { routes } from '../../../app.routes';
import { AuthService, Usuario } from '../../../services/auth';
import { SessionService } from '../../../core/services/session.service';
import { EmpresasService } from '../../../services/empresas.service';
import { RegistrarEmpresaComponent } from './registrar-empresa';

describe('Configuración empresarial fuera del layout', () => {
  const cuenta: Usuario = {id:2, nombre:'Admin', email:'admin@example.test', rol:'Administrador', empresa_id:10, superadmin:false, empresa_configurada:false, permisos:['empresas','panel','inventario']};
  const usuario = signal<Usuario|null>(cuenta);
  const empresa = {id:10, nombre:'Negocio', correo:cuenta.email, moneda:'COP', formato_fecha:'DD/MM/YYYY', activo:true, configurada:false};
  beforeEach(() => {
    usuario.set(cuenta);
    TestBed.configureTestingModule({
      providers:[provideRouter(routes),provideHttpClient(),provideHttpClientTesting(),
        {provide:SessionService,useValue:{usuario,autenticado:()=>!!usuario(),marcarEmpresaConfigurada:()=>usuario.update(u=>u?{...u,empresa_configurada:true}:null)}},
        {provide:EmpresasService,useValue:{listar:()=>of([empresa])}}]
    });
  });
  it('dirige el primer acceso al formulario de autenticación, no al layout', async () => {
    expect(TestBed.inject(AuthService).obtenerRutaInicialPorRol()).toBe('/auth/registrar-empresa');
    const h=await RouterTestingHarness.create();
    const c=await h.navigateByUrl('/app/panel', RegistrarEmpresaComponent);
    expect(TestBed.inject(Router).url).toBe('/auth/registrar-empresa');
    expect(c.nuevaEmpresaForm.value.nombre).toBe('Negocio');
    expect(h.fixture.nativeElement.querySelector('.sofia-layout')).toBeNull();
    expect(h.fixture.nativeElement.querySelector('.onboard')).not.toBeNull();
  });
  it('redirige el enlace anterior sin activar el layout', async () => {
    const h=await RouterTestingHarness.create();
    await h.navigateByUrl('/app/registrar-empresa', RegistrarEmpresaComponent);
    expect(TestBed.inject(Router).url).toBe('/auth/registrar-empresa');
    expect(h.fixture.nativeElement.querySelector('app-layout')).toBeNull();
  });
  it('mantiene el acceso al formulario para admins existentes y lo niega a empleados', () => {
    const auth=TestBed.inject(AuthService);
    usuario.set({...cuenta,empresa_configurada:true});
    expect(auth.puedeAccederRuta('/auth/registrar-empresa')).toBe(true);
    expect(auth.obtenerRutaInicialPorRol()).toBe('/app/panel');
    usuario.set({...cuenta,empresa_configurada:true,rol:'Operario'});
    expect(auth.puedeAccederRuta('/auth/registrar-empresa')).toBe(false);
    usuario.set(null);
    expect(auth.puedeAccederRuta('/auth/registrar-empresa')).toBe(false);
  });
});
