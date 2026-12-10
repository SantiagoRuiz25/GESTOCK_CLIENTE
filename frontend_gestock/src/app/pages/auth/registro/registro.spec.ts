import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistroComponent } from './registro';
describe('Registro completo',()=>{
 it('crea datos de empresa y cuenta juntos y abre la verificación',()=>{
  TestBed.configureTestingModule({imports:[RegistroComponent],providers:[provideRouter([]),provideHttpClient(),provideHttpClientTesting()]});
  const navegar=vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
  const fixture=TestBed.createComponent(RegistroComponent);const c=fixture.componentInstance;
  c.form.patchValue({razon_social:'Mi negocio SAS',empresa:'Negocio',domicilio:'Calle 1',ciudad:'Yopal',departamento:'Casanare',representante_legal:'Persona',nombre:'Persona',email:'persona@example.test',password:'Prueba-123',confirmacion:'incorrecta'});
  c.registrar();const http=TestBed.inject(HttpTestingController);http.expectNone('/v1/auth/registro');
  c.form.controls.confirmacion.setValue('Prueba-123');c.registrar();
  const r=http.expectOne('/v1/auth/registro');
  expect(r.request.body.perfil.razon_social).toBe('Mi negocio SAS');
  expect(r.request.body.perfil.correo_contacto).toBe('persona@example.test');
  expect(r.request.body.confirmacion).toBeUndefined();
  expect(navegar).not.toHaveBeenCalled();
  r.flush({mensaje:'Revisa tu correo'},{status:202,statusText:'Accepted'});
  expect(c.form.controls.password.value).toBe('');
  expect(navegar).toHaveBeenCalledWith(['/auth/verificar-correo'],{state:{email:'persona@example.test',registro:true}});
  http.verify();
 });
});
