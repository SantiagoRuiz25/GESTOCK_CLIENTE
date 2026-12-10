import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter,Router } from '@angular/router';
import { RegistrarEmpresaComponent } from './registrar-empresa';
import { AuthService } from '../../../services/auth';
import { SessionService } from '../../../core/services/session.service';
describe('Perfil empresarial',()=>{
 let fixture:ComponentFixture<RegistrarEmpresaComponent>;let http:HttpTestingController;
 const marcado=vi.fn();const usuario={id:2,nombre:'Persona',email:'admin@example.test',rol:'Administrador',empresa_id:10,superadmin:false,empresa_configurada:false};
 beforeEach(async()=>{marcado.mockClear();await TestBed.configureTestingModule({imports:[RegistrarEmpresaComponent],providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:AuthService,useValue:{obtenerUsuarioActual:()=>usuario,requiereEmpresa:()=>true,logout:vi.fn()}},{provide:SessionService,useValue:{marcarEmpresaConfigurada:marcado}}]}).compileComponents();vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);fixture=TestBed.createComponent(RegistrarEmpresaComponent);http=TestBed.inject(HttpTestingController);fixture.detectChanges();});
 afterEach(()=>http.verify());
 it('completa la empresa existente, no crea otra',()=>{
 const e={id:10,nombre:'Negocio',correo:usuario.email,moneda:'COP',formato_fecha:'DD/MM/YYYY',activo:true,configurada:false};
 http.expectOne('/v1/empresas').flush({Data:[e]});const c=fixture.componentInstance;
 c.nuevaEmpresaForm.patchValue({razon_social:'Negocio SAS',domicilio:'Calle 1',ciudad:'Yopal',departamento:'Casanare'});
 c.crearNuevaEmpresa();const r=http.expectOne('/v1/empresas/10');expect(r.request.method).toBe('PUT');expect(r.request.body.perfil.razon_social).toBe('Negocio SAS');r.flush({Data:{...e,configurada:true}});expect(marcado).toHaveBeenCalledOnce();});
});
