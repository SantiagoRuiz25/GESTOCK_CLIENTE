import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NgForm } from '@angular/forms';
import { RegistrarProductosComponent } from './registrar-productos';

describe('RegistrarProductosComponent', () => {
  let component: RegistrarProductosComponent;
  let fixture: ComponentFixture<RegistrarProductosComponent>;
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({imports:[RegistrarProductosComponent],providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])]}).compileComponents();
    fixture=TestBed.createComponent(RegistrarProductosComponent);
    component=fixture.componentInstance;
    http=TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/v1/categorias').flush({Data:[{id_categoria:1,nombre:'Tecnología',activo:true}]});
    http.expectOne('/v1/bodega').flush({Data:[{id_bodega:1,nombre:'Central',codigo:'BOD-001',activo:true}]});
  });
  afterEach(()=>http.verify());
  it('registra sin introducir código', () => {
    expect((fixture.nativeElement.querySelector('#codigo') as HTMLInputElement).readOnly).toBe(true);
    component.producto.set({nombre:'Prueba',categoria:'Tecnología',bodega:1,precio:1000,stock:10});
    component.registrarProducto({invalid:false,resetForm:()=>{}} as unknown as NgForm);
    const req=http.expectOne('/v1/productos');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.codigo).toBeUndefined();
    req.flush({Data:{...req.request.body,id:1,codigo:'PROD-0001',activo:true}});
    expect(component.producto().nombre).toBe('');
  });
});
