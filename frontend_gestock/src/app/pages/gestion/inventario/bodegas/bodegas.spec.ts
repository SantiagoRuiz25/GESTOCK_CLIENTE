import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { NgForm } from '@angular/forms';
import { BodegasComponent } from './bodegas';

describe('BodegasComponent', () => {
  let component: BodegasComponent;
  let fixture: ComponentFixture<BodegasComponent>;
  let http: HttpTestingController;
  beforeEach(async () => {
    await TestBed.configureTestingModule({imports:[BodegasComponent],providers:[provideHttpClient(),provideHttpClientTesting()]}).compileComponents();
    fixture=TestBed.createComponent(BodegasComponent);
    component=fixture.componentInstance;
    http=TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/v1/bodega/empresas').flush({Data:[{id:1,nombre:'Empresa A',activo:true}]});
    http.expectOne('/v1/bodega').flush({Data:[]});
  });
  afterEach(()=>http.verify());
  it('registra sin código y muestra el asignado por el servidor', () => {
    component.abrirFormulario();
    component.nuevaBodega={nombre:'Bodega',codigo:'',direccion:'D',ciudad:'C',telefono:'0000000000',responsable:'R',capacidad:100,id_empresa:1};
    component.crearBodega({invalid:false} as NgForm);
    const req=http.expectOne('/v1/bodega');
    expect(req.request.method).toBe('POST');
    expect(req.request.body.codigo).toBeUndefined();
    expect(req.request.body.id_empresa).toBe(1);
    req.flush({Data:{...req.request.body,id_bodega:1,codigo:'BOD-001',activo:true}});
    expect(component.bodegas()[0].codigo).toBe('BOD-001');
  });
});
