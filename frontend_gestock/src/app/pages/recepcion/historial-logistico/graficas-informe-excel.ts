
export interface SerieGrafica {
  nombre: string; columna: string; valores: number[]; color: string;
}
export interface Grafica {
  titulo: string; tipo: 'columnas' | 'dona' | 'barras';
  categoria: string; filaInicial: number; etiquetas: string[]; series: SerieGrafica[];
  desde: [number,number]; hasta: [number,number];
}

const C='http://schemas.openxmlformats.org/drawingml/2006/chart';
const A='http://schemas.openxmlformats.org/drawingml/2006/main';
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XDR='http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing';
const PKG='http://schemas.openxmlformats.org/package/2006/relationships';
const e=(v:unknown)=>String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const dec='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const relleno=(color:string)=>'<a:solidFill><a:srgbClr val="'+color+'"/></a:solidFill>';
const sp=(color:string)=>'<c:spPr>'+relleno(color)+'<a:ln><a:noFill/></a:ln></c:spPr>';
const titulo=(s:string)=>'<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="1250" b="1">'+relleno('16365D')+'</a:defRPr></a:pPr><a:r><a:rPr lang="es-CO"/><a:t>'+e(s)+'</a:t></a:r></a:p></c:rich></c:tx><c:layout/><c:overlay val="0"/></c:title>';
const cacheString=(v:string[])=>'<c:strCache><c:ptCount val="'+v.length+'"/>'+v.map((x,i)=>'<c:pt idx="'+i+'"><c:v>'+e(x)+'</c:v></c:pt>').join('')+'</c:strCache>';
const cacheNum=(v:number[])=>'<c:numCache><c:formatCode>General</c:formatCode><c:ptCount val="'+v.length+'"/>'+v.map((x,i)=>'<c:pt idx="'+i+'"><c:v>'+x+'</c:v></c:pt>').join('')+'</c:numCache>';
const ref=(col:string,fila:number,n:number)=>"'Datos gráficas'!$"+col+'$'+fila+':$'+col+'$'+(fila+n-1);
const colores=['159A72','E6A23C','547CC5'];
function serie(g:Grafica,s:SerieGrafica,i:number) {
  return '<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx><c:v>'+e(s.nombre)+'</c:v></c:tx>'+sp(s.color)+
    (g.tipo==='dona'?g.etiquetas.map((_,j)=>'<c:dPt><c:idx val="'+j+'"/>'+sp(colores[j%colores.length])+'</c:dPt>').join(''):'')+
    '<c:cat><c:strRef><c:f>'+e(ref(g.categoria,g.filaInicial,g.etiquetas.length))+'</c:f>'+cacheString(g.etiquetas)+'</c:strRef></c:cat>'+
    '<c:val><c:numRef><c:f>'+e(ref(s.columna,g.filaInicial,s.valores.length))+'</c:f>'+cacheNum(s.valores)+'</c:numRef></c:val></c:ser>';
}
function chart(g:Grafica) {
  const horizontal=g.tipo==='barras';
  const cat='100001',val='100002';
  const axes='<c:catAx><c:axId val="'+cat+'"/><c:scaling><c:orientation val="'+(horizontal?'maxMin':'minMax')+'"/></c:scaling><c:delete val="0"/><c:axPos val="'+(horizontal?'l':'b')+'"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="'+val+'"/><c:crosses val="autoZero"/><c:auto val="1"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/></c:catAx>'+
  '<c:valAx><c:axId val="'+val+'"/><c:scaling><c:orientation val="minMax"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="'+(horizontal?'b':'l')+'"/><c:majorGridlines><c:spPr><a:ln w="6350">'+relleno('E1E8F0')+'</a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="#,##0" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:crossAx val="'+cat+'"/><c:crosses val="'+(horizontal?'max':'autoZero')+'"/><c:crossBetween val="between"/></c:valAx>';
  const series=g.series.map((s,i)=>serie(g,s,i)).join('');
  const contenido=g.tipo==='dona'
    ? '<c:doughnutChart><c:varyColors val="1"/>'+series+'<c:dLbls><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="1"/></c:dLbls><c:firstSliceAng val="270"/><c:holeSize val="58"/></c:doughnutChart>'
    : '<c:barChart><c:barDir val="'+(horizontal?'bar':'col')+'"/><c:grouping val="clustered"/><c:varyColors val="0"/>'+series+'<c:gapWidth val="75"/><c:overlap val="0"/><c:axId val="'+cat+'"/><c:axId val="'+val+'"/></c:barChart>'+axes;
  const leyenda=g.tipo==='dona'||g.series.length>1?'<c:legend><c:legendPos val="b"/><c:layout/><c:overlay val="0"/></c:legend>':'';
  return dec+'<c:chartSpace xmlns:c="'+C+'" xmlns:a="'+A+'" xmlns:r="'+R+'"><c:lang val="es-CO"/><c:roundedCorners val="0"/><c:chart>'+titulo(g.titulo)+'<c:autoTitleDeleted val="0"/><c:plotArea><c:layout/>'+contenido+'</c:plotArea>'+leyenda+'<c:plotVisOnly val="1"/><c:dispBlanksAs val="zero"/><c:showDLblsOverMax val="0"/></c:chart><c:spPr>'+relleno('FFFFFF')+'<a:ln w="9525">'+relleno('DAE3EE')+'</a:ln></c:spPr></c:chartSpace>';
}
const marca=(tag:string,p:[number,number])=>'<xdr:'+tag+'><xdr:col>'+p[0]+'</xdr:col><xdr:colOff>40000</xdr:colOff><xdr:row>'+p[1]+'</xdr:row><xdr:rowOff>40000</xdr:rowOff></xdr:'+tag+'>';
const rel=(lista:string)=>dec+'<Relationships xmlns="'+PKG+'">'+lista+'</Relationships>';
const relacion=(id:string,tipo:string,destino:string)=>'<Relationship Id="'+id+'" Type="'+R+'/'+tipo+'" Target="'+destino+'"/>';

// ExcelJS no crea gráficas. Agregamos las partes OOXML nativas (no imágenes),
// vinculadas a celdas reales de la hoja Datos gráficas.
export async function insertarGraficas(bytes: Uint8Array, graficas: Grafica[]) {
  const {unzipSync,zipSync,strToU8,strFromU8}=await import('fflate');
  const zip=unzipSync(bytes);
  const put=(nombre:string,xml:string)=>{zip[nombre]=strToU8(xml)};
  const get=(nombre:string)=>strFromU8(zip[nombre]);
  const sheet='xl/worksheets/sheet1.xml';
  put(sheet,get(sheet).replace('</worksheet>','<drawing xmlns:r="'+R+'" r:id="rId1"/></worksheet>'));
  put('xl/worksheets/_rels/sheet1.xml.rels',rel(relacion('rId1','drawing','../drawings/drawing1.xml')));
  let anchors='',rels='',tipos='';
  graficas.forEach((g,i)=>{
    const id=i+1;
    put('xl/charts/chart'+id+'.xml',chart(g));
    rels+=relacion('rId'+id,'chart','../charts/chart'+id+'.xml');
    tipos+='<Override PartName="/xl/charts/chart'+id+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>';
    anchors+='<xdr:twoCellAnchor editAs="oneCell">'+marca('from',g.desde)+marca('to',g.hasta)+
      '<xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="'+id+'" name="Gráfica '+id+'"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="'+C+'"><c:chart xmlns:c="'+C+'" xmlns:r="'+R+'" r:id="rId'+id+'"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
  });
  put('xl/drawings/drawing1.xml',dec+'<xdr:wsDr xmlns:xdr="'+XDR+'" xmlns:a="'+A+'">'+anchors+'</xdr:wsDr>');
  put('xl/drawings/_rels/drawing1.xml.rels',rel(rels));
  tipos+='<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>';
  put('[Content_Types].xml',get('[Content_Types].xml').replace('</Types>',tipos+'</Types>'));
  return zipSync(zip,{level:6});
}
