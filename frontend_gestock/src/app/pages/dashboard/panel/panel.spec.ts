import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PanelComponent } from './panel';

describe('Panel por empresa y bodega', () => {
  let component: PanelComponent;
  let fixture: ComponentFixture<PanelComponent>;
  let http: HttpTestingController;
  const empresas=[{id:1,nombre:'Empresa A'},{id:2,nombre:'Empresa B'}];
  const bodegas=[{id_bodega:10,nombre:'Norte',id_empresa:1},{id_bodega:11,nombre:'Sur',id_empresa:1},{id_bodega:20,nombre:'Central',id_empresa:2}];
  const respuesta=(lista:typeof bodegas,productos:number)=>({Data:{empresas_activas:empresas,bodegas_disponibles:lista,bodegas_sin_empresa:0,productos_activos:productos,valor_inventario:0,stock_bajo:0,agotados:0,bodegas_activas:lista.length,capacidad_activa:100,unidades_ocupadas:10,ocupacion_porcentaje:10,usuarios_activos:1,alertas_stock:[],ultimos_movimientos:[]}});
  const peticion=(e:number,b:number)=>http.expectOne(r=>r.url==='/v1/panel/resumen'&&r.params.get('empresa_id')===String(e)&&r.params.get('bodega_id')===String(b));
  beforeEach(async ()=>{
    localStorage.removeItem('empresaIdSeleccionada');
    await TestBed.configureTestingModule({imports:[PanelComponent],providers:[provideHttpClient(),provideHttpClientTesting()]}).compileComponents();
    fixture=TestBed.createComponent(PanelComponent);component=fixture.componentInstance;
    http=TestBed.inject(HttpTestingController);fixture.detectChanges();
    peticion(0,0).flush(respuesta(bodegas,8));fixture.detectChanges();
  });
  afterEach(()=>{http.verify();localStorage.removeItem('empresaIdSeleccionada');});
  it('consulta la empresa y solamente muestra sus bodegas',()=>{
    component.cambiarEmpresa('1');
    peticion(1,0).flush(respuesta(bodegas.slice(0,2),5));fixture.detectChanges();
    const opciones=[...fixture.nativeElement.querySelectorAll('#bodega-panel option')].map((o:any)=>o.textContent.trim());
    expect(opciones).toEqual(['Todas las bodegas','Norte','Sur']);
    expect(component.resumen()?.productos_activos).toBe(5);
    expect(fixture.nativeElement.querySelector('#empresa-panel').value).toBe('1');
    component.cambiarBodega('10');
    peticion(1,10).flush(respuesta(bodegas.slice(0,2),2));fixture.detectChanges();
    expect(component.resumen()?.productos_activos).toBe(2);
    expect(fixture.nativeElement.querySelector('#bodega-panel').value).toBe('10');
    component.cambiarEmpresa('2');
    expect(component.bodegaId()).toBeNull();
    peticion(2,0).flush(respuesta(bodegas.slice(2),3));fixture.detectChanges();
    expect(component.resumen()?.productos_activos).toBe(3);
    expect(fixture.nativeElement.querySelector('#bodega-panel').value).toBe('0');
  });
});
