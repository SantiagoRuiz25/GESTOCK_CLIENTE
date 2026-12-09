import type { Workbook, Worksheet } from 'exceljs';
import type { MovimientoInforme, FiltrosInforme } from './informe-logistico-excel';
import type { Grafica } from './graficas-informe-excel';

const tipos=['Entrada','Salida','Transferencia'] as const;
const colores=['159A72','E6A23C','547CC5'];
const navy='FF16365D', teal='FF007F86', fondo='FFEEF3F9';
const unidades=(lista:readonly MovimientoInforme[])=>lista.reduce((s,m)=>s+(m.estado==='Validado'?m.cantidad:0),0);
function caja(hoja:Worksheet,r1:number,c1:number,r2:number,c2:number,valor:string|number,bg:string,fg:string,tam:number,bold=true,centrado=false) {
  hoja.mergeCells(r1,c1,r2,c2);
  const c=hoja.getCell(r1,c1);
  c.value=valor;
  c.fill={type:'pattern',pattern:'solid',fgColor:{argb:bg}};
  c.font={name:'Calibri',bold,size:tam,color:{argb:fg}};
  c.alignment={horizontal:centrado?'center':'left',vertical:'middle',indent:centrado?0:1,wrapText:true};
  if(typeof valor==='number')c.numFmt='#,##0';
}

// La primera hoja es el tablero visual. Las otras hojas quedan disponibles para
// auditoría y las gráficas apuntan a celdas de agregación en el mismo archivo.
export function crearCuadroMando(libro:Workbook, datos:readonly MovimientoInforme[], filtros:FiltrosInforme, fecha:string, hora:string) {
  const hoja=libro.addWorksheet('Cuadro de mando',{views:[{showGridLines:false,zoomScale:80}]});
  hoja.columns=Array.from({length:20},()=>({width:9}));
  for(let r=1;r<=44;r++){
    hoja.getRow(r).height=20;
    for(let col=1;col<=20;col++)hoja.getCell(r,col).fill={type:'pattern',pattern:'solid',fgColor:{argb:fondo}};
  }
  caja(hoja,1,1,2,20,'GESTOCK  |  CUADRO DE MANDO LOGÍSTICO',navy,'FFFFFFFF',22);
  caja(hoja,3,1,3,20,'INFORME DE MOVIMIENTOS   •   '+fecha+' '+hora+' (Colombia)   •   PostgreSQL / Ges_crud',teal,'FFFFFFFF',11);
  const indicadores=[
    {label:'MOVIMIENTOS',valor:datos.length,color:navy},
    {label:'ENTRADAS VALIDADAS (un.)',valor:unidades(datos.filter(m=>m.tipoMovimiento==='Entrada')),color:'FF137A55'},
    {label:'SALIDAS VALIDADAS (un.)',valor:unidades(datos.filter(m=>m.tipoMovimiento==='Salida')),color:'FFB45309'},
    {label:'TRANSFERENCIAS (un.)',valor:unidades(datos.filter(m=>m.tipoMovimiento==='Transferencia')),color:'FF365C9B'},
    {label:'DISCREPANCIAS (reg.)',valor:datos.filter(m=>m.estado==='Discrepancia').length,color:'FF9C4466'}
  ];
  indicadores.forEach((k,i)=>{
    const c=1+i*4;
    caja(hoja,5,c,5,c+3,k.label,k.color,'FFFFFFFF',10,true,true);
    caja(hoja,6,c,8,c+3,k.valor,'FFFFFFFF',k.color,27,true,true);
  });
  caja(hoja,9,1,9,20,'Unidades validadas = volumen de movimientos; no representan saldo de inventario. Las discrepancias no se suman a las unidades.',fondo,'FF475569',10,false);
  caja(hoja,28,14,28,20,'FILTROS DEL INFORME',navy,'FFFFFFFF',12);
  const campos=[
    ['Desde',filtros.fechaDesde||'Sin límite'],['Hasta',filtros.fechaHasta||'Sin límite'],
    ['Tipo',filtros.tipo||'Todos'],['Producto',filtros.producto||'Todos'],
    ['Responsable',filtros.responsable||'Todos los usuarios']
  ];
  campos.forEach(([nombre,valor],i)=>{
    const row=29+i*2;
    caja(hoja,row,14,row,20,nombre,'FFE1E9F4',navy,10);
    caja(hoja,row+1,14,row+1,20,valor,'FFFFFFFF','FF334155',11,false);
  });
  caja(hoja,40,14,42,20,'Consulta Resumen para los totales y Movimientos para el detalle de cada registro. Datos gráficas contiene las series del tablero.',fondo,'FF475569',10,false);
  caja(hoja,44,1,44,20,'GESTOCK   •   Reporte de datos filtrados al momento de la descarga',navy,'FFFFFFFF',10);
  hoja.pageSetup={orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:1,paperSize:9,printArea:'A1:T44',horizontalCentered:true};
  return hoja;
}

export function crearDatosGraficas(libro:Workbook, datos:readonly MovimientoInforme[]):Grafica[] {
  const base=libro.addWorksheet('Datos gráficas',{views:[{showGridLines:false}]});
  base.columns=[{width:19},{width:18},{width:18},{width:18},{width:4},{width:20},{width:18},{width:4},{width:36},{width:24}];
  base.getRow(1).values=['Periodo','Entrada (un.)','Salida (un.)','Transferencia (un.)','','Tipo','Registros','','Bodega','Unidades validadas'];
  base.getRow(1).eachCell(c=>{c.font={bold:true,color:{argb:'FFFFFFFF'}};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:navy}};c.alignment={wrapText:true};});
  base.getRow(1).height=30;
  const fechas=[...new Set(datos.map(m=>m.fecha))].sort();
  const meses=[...new Set(fechas.map(f=>f.slice(0,7)))];
  const amplitud=fechas.length>0?(Date.parse(fechas[fechas.length-1])-Date.parse(fechas[0]))/86400000:0;
  const periodo=meses.length>24?'año':amplitud>31?'mes':'día';
  const clave=(f:string)=>periodo==='año'?f.slice(0,4):periodo==='mes'?f.slice(0,7):f;
  const grupos=new Map<string,number[]>();
  for(const m of datos) {
    const k=clave(m.fecha), v=grupos.get(k)??[0,0,0];
    const i=tipos.indexOf(m.tipoMovimiento);
    if(i>=0&&m.estado==='Validado')v[i]+=m.cantidad;
    grupos.set(k,v);
  }
  const periodos=[...grupos.keys()].sort();
  if(!periodos.length){periodos.push('Sin movimientos');grupos.set(periodos[0],[0,0,0]);}
  const etiquetas=periodos.map(f=>periodo==='día'&&/^\d{4}-\d{2}-\d{2}$/.test(f)?f.slice(8,10)+'/'+f.slice(5,7)+'/'+f.slice(0,4):f);
  const valores=tipos.map((_,i)=>periodos.map(k=>grupos.get(k)![i]));
  periodos.forEach((_,i)=>{base.getCell(i+2,1).value=etiquetas[i]; valores.forEach((v,j)=>{base.getCell(i+2,j+2).value=v[i];});});
  const conteos=tipos.map(t=>datos.filter(m=>m.tipoMovimiento===t).length);
  tipos.forEach((t,i)=>{base.getCell(i+2,6).value=t;base.getCell(i+2,7).value=conteos[i];});
  const porBodega=new Map<string,number>();
  for(const m of datos) {
    const k=m.bodega||'Sin bodega';
    porBodega.set(k,(porBodega.get(k)??0)+(m.estado==='Validado'?m.cantidad:0));
  }
  const orden=[...porBodega.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const bodegas=orden.slice(0,8);
  if(orden.length>8)bodegas.push(['Otras bodegas ('+(orden.length-8)+')',orden.slice(8).reduce((s,b)=>s+b[1],0)]);
  if(!bodegas.length)bodegas.push(['Sin movimientos',0]);
  bodegas.forEach(([b,v],i)=>{base.getCell(i+2,9).value=b;base.getCell(i+2,10).value=v;});
  return [
    {titulo:'Evolución por '+periodo+' · unidades validadas',tipo:'columnas',categoria:'A',filaInicial:2,etiquetas,
      series:tipos.map((nombre,i)=>({nombre,columna:['B','C','D'][i],valores:valores[i],color:colores[i]})),desde:[0,10],hasta:[12,26]},
    {titulo:'Distribución por tipo · registros',tipo:'dona',categoria:'F',filaInicial:2,etiquetas:[...tipos],
      series:[{nombre:'Registros',columna:'G',valores:conteos,color:colores[0]}],desde:[12,10],hasta:[20,26]},
    {titulo:'Actividad por bodega · unidades validadas',tipo:'barras',categoria:'I',filaInicial:2,etiquetas:bodegas.map(b=>b[0]),
      series:[{nombre:'Unidades',columna:'J',valores:bodegas.map(b=>b[1]),color:'007F86'}],desde:[0,27],hasta:[13,43]}
  ];
}
