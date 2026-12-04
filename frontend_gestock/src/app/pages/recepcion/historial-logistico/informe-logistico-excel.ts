import type { Worksheet, Row } from 'exceljs';
import { crearCuadroMando, crearDatosGraficas } from './cuadro-mando-excel';
import { insertarGraficas } from './graficas-informe-excel';

export interface MovimientoInforme {
  id: string;
  fecha: string;
  fechaHora: string;
  tipoMovimiento: 'Entrada' | 'Salida' | 'Transferencia';
  producto: string;
  cantidad: number;
  responsable: string;
  destinoOrigen: string;
  estado: string;
  sku: string;
  bodega: string;
  motivo: string;
  observaciones: string;
}

export interface FiltrosInforme {
  fechaDesde: string; fechaHasta: string; tipo: string; producto: string; responsable: string;
}

export function fechaColombia(fecha: Date) {
  const partes = new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  }).formatToParts(fecha);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) => partes.find(p => p.type === tipo)?.value ?? '';
  return {
    fecha: valor('year') + '-' + valor('month') + '-' + valor('day'),
    hora: valor('hour') + ':' + valor('minute') + ':' + valor('second')
  };
}

const azul = 'FF16365D';
const turquesa = 'FF007F86';
function banda(hoja: Worksheet, fila: number, texto: string, columnas: number, color = azul) {
  hoja.mergeCells(fila, 1, fila, columnas);
  const c = hoja.getCell(fila, 1);
  c.value = texto;
  c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: color}};
  c.font = {name: 'Calibri', bold: true, size: fila === 1 ? 20 : 12, color: {argb: 'FFFFFFFF'}};
  c.alignment = {vertical: 'middle', indent: 1};
  hoja.getRow(fila).height = fila === 1 ? 34 : 25;
}
function encabezado(fila: Row) {
  fila.height = 30;
  fila.eachCell(c => {
    c.fill = {type: 'pattern', pattern: 'solid', fgColor: {argb: azul}};
    c.font = {bold: true, color: {argb: 'FFFFFFFF'}};
    c.alignment = {vertical:'middle', wrapText:true};
  });
}

// Los datos vienen de PostgreSQL a través del MID. No se usan datos simulados.
export async function crearInformeExcel(datos: readonly MovimientoInforme[], filtros: FiltrosInforme, generado: Date) {
  // Carga únicamente al exportar para no aumentar el bundle inicial.
  const modulo = await import('exceljs');
  const ExcelJS = modulo.default ?? modulo;
  const libro = new ExcelJS.Workbook();
  libro.creator = 'GESTOCK';
  libro.created = generado;
  libro.title = 'Informe de historial logístico';

  const local = fechaColombia(generado);
  crearCuadroMando(libro, datos, filtros, local.fecha, local.hora);
  const resumen = libro.addWorksheet('Resumen', {views:[{showGridLines:false}]});
  resumen.columns = [{width: 35},{width: 48},{width: 22},{width: 20}];
  banda(resumen, 1, 'GESTOCK | INFORME LOGÍSTICO', 4);
  resumen.mergeCells('A2:D2');
  resumen.getCell('A2').value = 'Generado: ' + local.fecha + ' ' + local.hora + ' (Colombia / UTC-5)';
  resumen.getRow(2).height = 24;
  banda(resumen, 4, 'RESUMEN DE MOVIMIENTOS FILTRADOS', 4, turquesa);
  resumen.getRow(5).values = ['Tipo', 'Registros', 'Unidades validadas', 'Discrepancias'];
  encabezado(resumen.getRow(5));
  const tipos = ['Entrada', 'Salida', 'Transferencia'] as const;
  const totalValidado = (lista: readonly MovimientoInforme[]) => lista.filter(m => m.estado === 'Validado').reduce((s,m) => s+m.cantidad,0);
  const discrepancias = (lista: readonly MovimientoInforme[]) => lista.filter(m => m.estado === 'Discrepancia').length;
  tipos.forEach((tipo,i) => {
    const lista = datos.filter(m => m.tipoMovimiento === tipo);
    resumen.getRow(6+i).values = [tipo, lista.length, totalValidado(lista), discrepancias(lista)];
  });
  resumen.getRow(9).values = ['TOTAL', datos.length, totalValidado(datos), discrepancias(datos)];
  encabezado(resumen.getRow(9));
  for (let fila=6; fila<=9; fila++) for(let col=2;col<=4;col++) resumen.getCell(fila,col).numFmt='#,##0';
  resumen.mergeCells('A10:D10');
  resumen.getCell('A10').value = 'Unidades validadas: volumen de movimientos, no saldo de inventario.';
  resumen.getCell('A10').alignment = {wrapText:true};
  resumen.getRow(10).height = 27;
  banda(resumen, 12, 'FILTROS APLICADOS EN LA PANTALLA', 4, turquesa);
  const listaFiltros = [
    ['Fecha desde',filtros.fechaDesde || 'Sin límite inicial'], ['Fecha hasta',filtros.fechaHasta || 'Sin límite final'],
    ['Tipo de movimiento',filtros.tipo || 'Todos'], ['Producto / código',filtros.producto || 'Todos'],
    ['Responsable',filtros.responsable || 'Todos los usuarios']
  ];
  listaFiltros.forEach(([nombre,valor],i) => {
    const fila=13+i;
    resumen.getCell(fila,1).value=nombre;
    resumen.getCell(fila,1).font={bold:true,color:{argb:azul}};
    resumen.mergeCells(fila,2,fila,4);
    resumen.getCell(fila,2).value=valor;
    resumen.getCell(fila,2).alignment={wrapText:true,vertical:'middle'};
    resumen.getRow(fila).height=24;
  });
  resumen.mergeCells('A19:D19');
  resumen.getCell('A19').value='Fuente: PostgreSQL / Ges_crud · Detalle completo en la hoja Movimientos.';
  resumen.getCell('A19').font={italic:true,color:{argb:'FF556579'}};

  const hoja = libro.addWorksheet('Movimientos',{views:[{state:'frozen',ySplit:4,showGridLines:false}]});
  const titulos=['ID movimiento','Fecha','Hora (Colombia)','Tipo','Código / SKU','Producto','Cantidad (un.)','Bodega','Responsable','Origen / destino','Motivo','Estado','Observaciones'];
  const anchos=[18,14,17,18,20,38,17,26,26,30,23,20,45];
  hoja.columns=anchos.map(width=>({width}));
  banda(hoja,1,'GESTOCK | DETALLE DE MOVIMIENTOS',titulos.length);
  hoja.mergeCells(2,1,2,titulos.length);
  hoja.getCell('A2').value=datos.length+' registros · '+local.fecha+' '+local.hora+' · Fuente: Ges_crud';
  hoja.getRow(2).height=24;
  hoja.getRow(4).values=titulos;
  encabezado(hoja.getRow(4));
  datos.forEach((m,i)=>{
    const f=fechaColombia(new Date(m.fechaHora));
    // La fecha es un valor real de Excel en hora local (sin desfase de zona horaria).
    const [y,mes,d]=f.fecha.split('-').map(Number);
    const [hor,min,seg]=f.hora.split(':').map(Number);
    const fila=hoja.getRow(5+i);
    fila.values=[m.id,new Date(Date.UTC(y,mes-1,d)),(hor*3600+min*60+seg)/86400,m.tipoMovimiento,m.sku,m.producto,m.cantidad,m.bodega,m.responsable,m.destinoOrigen,m.motivo,m.estado,m.observaciones];
    fila.height=34;
    fila.eachCell({includeEmpty:true},c=>{
      c.alignment={vertical:'middle',wrapText:true};
      c.fill={type:'pattern',pattern:'solid',fgColor:{argb:i%2===0?'FFF1F5F9':'FFFFFFFF'}};
      c.font={color:{argb:'FF24364B'},name:'Calibri',size:11};
      c.border={bottom:{style:'hair',color:{argb:'FFD9E2ED'}}};
    });
    fila.getCell(2).numFmt='dd/mm/yyyy';
    fila.getCell(3).numFmt='hh:mm:ss';
    fila.getCell(7).numFmt='#,##0';
    const tipoColor=m.tipoMovimiento==='Entrada'?'FF137A55':m.tipoMovimiento==='Salida'?'FFB45309':'FF2563EB';
    fila.getCell(4).font={bold:true,color:{argb:tipoColor}};
    fila.getCell(12).font={bold:true,color:{argb:m.estado==='Validado'?'FF137A55':'FFB45309'}};
  });
  hoja.autoFilter={from:{row:4,column:1},to:{row:Math.max(4,4+datos.length),column:titulos.length}};
  hoja.pageSetup={orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,paperSize:9,printTitlesRow:'1:4'};
  resumen.pageSetup={orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:1,paperSize:9};
  const graficas=crearDatosGraficas(libro, datos);
  const buffer=await libro.xlsx.writeBuffer();
  return insertarGraficas(new Uint8Array(buffer),graficas);
}

export function descargarInformeExcel(bytes: Uint8Array, nombre: string) {
  // Copia a ArrayBuffer explícito para compatibilidad de Blob en TypeScript.
  const contenido = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(contenido).set(bytes);
  const url=URL.createObjectURL(new Blob([contenido], {
    type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  }));
  const enlace=document.createElement('a');
  enlace.href=url; enlace.download=nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
