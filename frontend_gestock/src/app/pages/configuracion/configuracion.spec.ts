import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ConfiguracionComponent } from './configuracion';
import { SessionService } from '../../core/services/session.service';
describe('ConfiguracionComponent',()=>{
 let component:ConfiguracionComponent;let fixture:ComponentFixture<ConfiguracionComponent>;let http:HttpTestingController;
 const logout=vi.fn();const url='/v1/usuarios/sesiones';
 const actual={id:15,navegador:'Chrome de prueba',ultima_actividad:'2026-12-02T18:00:00Z',expira_en:'2026-12-03T02:00:00Z',es_actual:true};const remota={...actual,id:16,navegador:'Firefox de prueba',es_actual:false};
 beforeEach(async()=>{logout.mockClear();await TestBed.configureTestingModule({imports:[ConfiguracionComponent],providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([]),{provide:SessionService,useValue:{logout,usuario:()=>({rol:'Administrador',superadmin:false})}}]}).compileComponents();fixture=TestBed.createComponent(ConfiguracionComponent);component=fixture.componentInstance;http=TestBed.inject(HttpTestingController);http.expectOne(url).flush({Data:[actual,remota]});fixture.detectChanges();});
 afterEach(()=>http.verify());
 it('muestra sesiones reales y revoca una sesión remota',()=>{expect(fixture.nativeElement.textContent).toContain('Firefox de prueba');component.revocarSesion(16,false);http.expectOne(url+'/16').flush({Success:true});http.expectOne(url).flush({Data:[actual]});fixture.detectChanges();expect(fixture.nativeElement.textContent).not.toContain('Firefox de prueba');});
 it('cierra la sesión actual',()=>{component.revocarSesion(15,true);expect(logout).toHaveBeenCalledOnce();});
});
