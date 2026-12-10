import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Component, OnInit, inject, DestroyRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
  KpiResumen, 
  CategoriaReporte, 
  ProductoMovimiento, 
  MovimientosResumen,
  BodegaReporte 
} from '../../models/reportes';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reportes.html',
  styleUrls: ['./reportes.css']
})
export class ReportesComponent implements OnInit {
  tabActiva: 'inventarios' | 'movimientos' | 'bodega' = 'inventarios';

  // Control de interfaz
  bodegaExpandidaId: number | null = null;
  mostrarModalConfirmacion: boolean = false;

  private http=inject(HttpClient);
  private destroy=inject(DestroyRef);
  private cd=inject(ChangeDetectorRef);
  cargando=true;
  error='';
  kpis:KpiResumen={valorTotal:0,costeTotal:0,margenGanancia:0,porcentajeMargen:0};
  cantidadProductos=0;
  unidades=0;
  categorias:CategoriaReporte[]=[];
  movimientosKpi:MovimientosResumen={totalEntradas:0,totalSalidas:0};
  productosMovimiento:ProductoMovimiento[]=[];
  bodegas:BodegaReporte[]=[];
  ngOnInit(){
    this.http.get<{Data:{productos:any[];bodegas:any[];movimientos:any[]}}>('/v1/reportes/datos').pipe(takeUntilDestroyed(this.destroy),finalize(()=>{this.cargando=false;this.cd.markForCheck();})).subscribe({next:({Data:d})=>{
      const total=d.productos.reduce((a,p)=>a+p.stock*p.precio,0);this.kpis.valorTotal=total;this.cantidadProductos=d.productos.length;this.unidades=d.productos.reduce((a,p)=>a+p.stock,0);
      const grupos=new Map<string,CategoriaReporte>();
      for(const p of d.productos){const g=grupos.get(p.categoria)??{nombre:p.categoria,cantidadProductos:0,totalValor:0,porcentaje:0,colorHex:['#a44528','#4e694c','#92601c','#80664f','#53766a','#a33d35'][grupos.size%6]};g.cantidadProductos++;g.totalValor+=p.stock*p.precio;grupos.set(p.categoria,g);}
      this.categorias=[...grupos.values()].map(g=>({...g,porcentaje:total?100*g.totalValor/total:0}));
      this.bodegas=d.bodegas.map(b=>{const ps=d.productos.filter(p=>p.id_bodega===b.id);const valor=ps.reduce((a,p)=>a+p.stock*p.precio,0);return {id:b.id,nombre:b.nombre,ubicacion:b.ciudad,estado:b.activo?'Activa':'Inactiva',cantidadProductos:ps.length,valorTotal:valor,porcentajeValorTotal:total?100*valor/total:0,responsable:b.responsable,direccion:b.direccion,capacidadOcupada:b.capacidad?100*ps.reduce((a,p)=>a+p.stock,0)/b.capacidad:0,topProductos:ps.map(p=>({nombre:p.nombre,stock:p.stock,valor:p.stock*p.precio})).sort((a,b)=>b.valor-a.valor).slice(0,3)};});
      const mov=new Map<string,ProductoMovimiento>();for(const m of d.movimientos){if(m.estado!=='Validado')continue;const p=mov.get(m.codigo)??{nombre:m.nombre,sku:m.codigo,entradas:0,salidas:0,balance:0};if(m.tipo==='Entrada'){p.entradas+=m.cantidad;this.movimientosKpi.totalEntradas+=m.cantidad;}if(m.tipo==='Salida'){p.salidas+=m.cantidad;this.movimientosKpi.totalSalidas+=m.cantidad;}p.balance=p.entradas-p.salidas;mov.set(m.codigo,p);}
      this.productosMovimiento=[...mov.values()];this.cd.markForCheck();
    },error:()=>this.error='No se pudieron consultar los datos del reporte.'});
  }

  cambiarTab(tab: 'inventarios' | 'movimientos' | 'bodega'): void {
    this.tabActiva = tab;
  }

  toggleDetalleBodega(id: number): void {
    this.bodegaExpandidaId = this.bodegaExpandidaId === id ? null : id;
  }

  // --- LÓGICA DEL MODAL Y EXPORTACIÓN ---
  abrirModalConfirmacion(): void {
    this.mostrarModalConfirmacion = true;
  }

  cerrarModalConfirmacion(): void {
    this.mostrarModalConfirmacion = false;
  }

  confirmarYDescargarPDF(): void {
    this.cerrarModalConfirmacion();
    this.generarPDFReporte();
  }

  private generarPDFReporte(): void {
    const doc = new jsPDF();
    const fecha = new Date().toLocaleDateString('es-ES');

    // Encabezado
    doc.setFillColor(48, 60, 48); // Verde oliva GESTOCK
    doc.rect(0, 0, 210, 30, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('GESTOCK - Reporte de Inventario', 14, 18);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Fecha: ${fecha}`, 160, 18);

    doc.setTextColor(50, 50, 50);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(`Reporte Activo: ${this.tabActiva.toUpperCase()}`, 14, 40);

    // Tabla de Bodegas / Contenido
    if (this.tabActiva === 'bodega') {
      const rows: any[] = [];
      this.bodegas.forEach(b => {
        rows.push([
          b.nombre,
          b.ubicacion,
          b.responsable || 'N/A',
          `${b.cantidadProductos} unds`,
          `$${b.valorTotal.toLocaleString()}`,
          `${b.capacidadOcupada || 0}%`
        ]);
      });

      autoTable(doc, {
        startY: 48,
        head: [['Bodega', 'Ubicación', 'Responsable', 'Productos', 'Valor Total', 'Ocupación']],
        body: rows,
        headStyles: { fillColor: [164, 69, 40] },
        theme: 'grid'
      });
    } else if (this.tabActiva === 'inventarios') {
      const rows = this.categorias.map(c => [
        c.nombre,
        `${c.cantidadProductos} productos`,
        `$${c.totalValor.toLocaleString()}`,
        `${c.porcentaje}%`
      ]);

      autoTable(doc, {
        startY: 48,
        head: [['Categoría', 'Cantidad', 'Valor Total', 'Porcentaje']],
        body: rows,
        headStyles: { fillColor: [164, 69, 40] },
        theme: 'grid'
      });
    } else {
      const rows = this.productosMovimiento.map(p => [
        p.nombre,
        p.sku,
        p.entradas,
        p.salidas,
        p.balance
      ]);

      autoTable(doc, {
        startY: 48,
        head: [['Producto', 'SKU', 'Entradas', 'Salidas', 'Balance']],
        body: rows,
        headStyles: { fillColor: [164, 69, 40] },
        theme: 'grid'
      });
    }

    // Pie de página
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text(`Página ${i} de ${pageCount} - Generado automáticamente por Gestock`, 14, 285);
    }

    doc.save(`Gestock_Reporte_${this.tabActiva}_${Date.now()}.pdf`);
  }
}