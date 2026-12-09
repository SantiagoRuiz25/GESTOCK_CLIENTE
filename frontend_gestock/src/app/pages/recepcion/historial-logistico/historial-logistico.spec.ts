import { vi } from 'vitest';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HistorialLogisticoComponent as HistorialLogistico } from './historial-logistico';

describe('HistorialLogistico', () => {
  let component: HistorialLogistico;
  let fixture: ComponentFixture<HistorialLogistico>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HistorialLogistico],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(HistorialLogistico);
    component = fixture.componentInstance;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/v1/historial/movimientos').flush({Data: []});
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('descarga un Excel con los registros que corresponden al filtro', async () => {
    component.cargar();
    const base={id:'1',fecha:'2026-12-04T21:49:32Z',tipo:'Entrada',cantidad:10,
      responsable:'Admin',sku:'PROD-1246',producto:'Caja',bodega:'Central',motivo:'Compra',
      estado:'Validado',observaciones:'Prueba',origen_destino:'Yopal'};
    TestBed.inject(HttpTestingController).expectOne('/v1/historial/movimientos')
      .flush({Data:[base,{...base,id:'2',tipo:'Salida'}]});
    component.filtroTipo='Entrada';
    let archivo: Blob | undefined;
    const crear=vi.fn((blob:Blob)=>{archivo=blob;return 'blob:informe-prueba';});
    const revocar=vi.fn();
    const originalCrear=Object.getOwnPropertyDescriptor(URL,'createObjectURL');
    const originalRevocar=Object.getOwnPropertyDescriptor(URL,'revokeObjectURL');
    Object.defineProperty(URL,'createObjectURL',{configurable:true,value:crear});
    Object.defineProperty(URL,'revokeObjectURL',{configurable:true,value:revocar});
    const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(this: HTMLAnchorElement){
      expect(this.download).toMatch(/^GESTOCK_Historial_Logistico_.*\.xlsx$/);
    });
    try {
      await component.exportarReporte();
      expect(component.errorExportacion).toBe('');
      expect(component.avisoExportacion).toContain('1 movimiento(s)');
      expect(crear).toHaveBeenCalledOnce();
      expect(click).toHaveBeenCalledOnce();
      expect(archivo?.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      // Deja que el componente revoque el enlace antes de restaurar las API.
      await new Promise(r=>setTimeout(r,1050));
      expect(revocar).toHaveBeenCalledOnce();
    } finally {
      click.mockRestore();
      if(originalCrear) Object.defineProperty(URL,'createObjectURL',originalCrear);
      else Reflect.deleteProperty(URL,'createObjectURL');
      if(originalRevocar) Object.defineProperty(URL,'revokeObjectURL',originalRevocar);
      else Reflect.deleteProperty(URL,'revokeObjectURL');
    }
  });
});
