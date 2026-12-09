import { describe, it, expect } from 'vitest';
import { crearInformeExcel, fechaColombia, MovimientoInforme } from './informe-logistico-excel';

describe('Informe logístico de Excel', ()=>{
  it('crea un XLSX con tablero y detalle, con resumen, filtros, datos, estilos y fecha local',async()=>{
    const base:MovimientoInforme={
      id:'1', fecha:'2026-12-04', fechaHora:'2026-12-05T02:49:32Z',
      tipoMovimiento:'Entrada',producto:'Caja de cartón',cantidad:30,responsable:'Admin',
      destinoOrigen:'Yopal',estado:'Validado',sku:'PROD-1246',bodega:'Bodega Central',
      motivo:'Compra',observaciones:'=1+1'
    };
    const datos=[base,{...base,id:'2',tipoMovimiento:'Salida' as const,cantidad:5},
      {...base,id:'3',estado:'Discrepancia',cantidad:100}];
    const fecha=new Date('2026-12-05T02:49:32Z');
    expect(fechaColombia(fecha)).toEqual({fecha:'2026-12-04',hora:'21:49:32'});
    const bytes=await crearInformeExcel(datos,{fechaDesde:'2026-12-04',fechaHasta:'',tipo:'Todos',producto:'PROD-1246',responsable:'Admin'},fecha);
    expect(Array.from(bytes.slice(0,4))).toEqual([80,75,3,4]);
    const modulo=await import('exceljs');
    const ExcelJS=modulo.default ?? modulo;
    const libro=new ExcelJS.Workbook();
    await libro.xlsx.load(bytes.buffer as ArrayBuffer);
    expect(libro.worksheets.map(s=>s.name)).toEqual(['Cuadro de mando','Resumen','Movimientos','Datos gráficas']);
    const {unzipSync,strFromU8}=await import('fflate');
    const zip=unzipSync(bytes);
    expect(strFromU8(zip['xl/drawings/drawing1.xml'])).toContain('rId3');
    expect(strFromU8(zip['xl/charts/chart1.xml'])).toContain('Evolución por día');
    expect(strFromU8(zip['xl/charts/chart2.xml'])).toContain('doughnutChart');
    expect(strFromU8(zip['xl/charts/chart3.xml'])).toContain('Actividad por bodega');
    expect(libro.getWorksheet('Cuadro de mando')!.getCell('E6').value).toBe(30);
    const resumen=libro.getWorksheet('Resumen')!;
    expect(resumen.getCell('B9').value).toBe(3);
    expect(resumen.getCell('C9').value).toBe(35);
    expect(resumen.getCell('D9').value).toBe(1);
    expect(resumen.getCell('B16').value).toBe('PROD-1246');
    const detalle=libro.getWorksheet('Movimientos')!;
    expect(detalle.getCell('E5').value).toBe('PROD-1246');
    expect(detalle.getCell('G5').value).toBe(30);
    expect(detalle.getCell('M5').value).toBe('=1+1');
    expect(detalle.getCell('M5').formula).toBeUndefined();
    expect((detalle.getCell('B5').value as Date).toISOString()).toBe('2026-12-04T00:00:00.000Z');
    expect(detalle.autoFilter).toBeTruthy();
    expect(detalle.views[0].state).toBe('frozen');
  });
});
