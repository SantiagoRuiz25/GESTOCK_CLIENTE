import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MovimientosService } from '../../../core/services/movimientos.service';
import { crearInformeExcel, descargarInformeExcel, fechaColombia, MovimientoInforme } from './informe-logistico-excel';

@Component({
  selector: 'app-historial-logistico',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './historial-logistico.html',
  styleUrls: ['./historial-logistico.css']
})
export class HistorialLogisticoComponent implements OnInit {

  // Filtros (HU042)
  filtroFechaDesde: string = '';
  filtroFechaHasta: string = '';
  filtroTipo: string = 'Todos';
  filtroProducto: string = '';
  filtroResponsable: string = 'Todos los usuarios';

  // Lista maestra de movimientos (HU041)
  historialMovimientos: MovimientoInforme[] = [];

  private api=inject(MovimientosService);
  private cd=inject(ChangeDetectorRef);
  cargando=false;
  error='';
  exportando=false;
  errorExportacion='';
  avisoExportacion='';
  get responsables(){return [...new Set(this.historialMovimientos.map(m=>m.responsable))].sort();}
  ngOnInit(){this.cargar();}
  cargar(){
    this.cargando=true;this.error='';
    this.api.listar(true).subscribe({
      next:lista=>{
        this.historialMovimientos=lista.map(m=>({
          id:m.id, fecha:fechaColombia(new Date(m.fecha)).fecha,
          fechaHora:m.fecha, motivo:m.motivo, observaciones:m.observaciones,
          tipoMovimiento:m.tipo,producto:m.producto,cantidad:m.cantidad,responsable:m.responsable,
          destinoOrigen:m.origen_destino,estado:m.estado,sku:m.sku,bodega:m.bodega
        }));
        this.cargando=false;this.cd.markForCheck();
      },
      error:e=>{this.error=e.message||'No se pudo consultar el historial';this.cargando=false;this.cd.markForCheck();}
    });
  }

  // Propiedad computada para filtrar por rango de fechas, tipo, producto y responsable (HU042)
  get movimientosFiltrados(): MovimientoInforme[] {
    return this.historialMovimientos.filter(item => {
      // Filtro por rango de fechas (Desde - Hasta)
      let coincideFecha = true;
      if (this.filtroFechaDesde && this.filtroFechaHasta) {
        coincideFecha = item.fecha >= this.filtroFechaDesde && item.fecha <= this.filtroFechaHasta;
      } else if (this.filtroFechaDesde) {
        coincideFecha = item.fecha >= this.filtroFechaDesde;
      } else if (this.filtroFechaHasta) {
        coincideFecha = item.fecha <= this.filtroFechaHasta;
      }

      // Filtro por tipo de movimiento
      const coincideTipo = this.filtroTipo && this.filtroTipo !== 'Todos' 
        ? item.tipoMovimiento === this.filtroTipo 
        : true;

      // Filtro por producto
      const coincideProducto = this.filtroProducto 
        ? (item.producto+' '+item.sku).toLowerCase().includes(this.filtroProducto.toLowerCase()) 
        : true;

      // Filtro por responsable
      const coincideResponsable = this.filtroResponsable && this.filtroResponsable !== 'Todos los usuarios' 
        ? item.responsable === this.filtroResponsable 
        : true;

      return coincideFecha && coincideTipo && coincideProducto && coincideResponsable;
    });
  }

  async exportarReporte(): Promise<void> {
    if (this.exportando || this.cargando || this.error || !this.movimientosFiltrados.length) return;
    this.exportando = true;
    this.errorExportacion = '';
    this.avisoExportacion = '';
    const datos = this.movimientosFiltrados.map(m => ({...m}));
    const filtros = {
      fechaDesde: this.filtroFechaDesde, fechaHasta: this.filtroFechaHasta,
      tipo: this.filtroTipo, producto: this.filtroProducto, responsable: this.filtroResponsable
    };
    const generado = new Date();
    try {
      const bytes = await crearInformeExcel(datos, filtros, generado);
      descargarInformeExcel(bytes, 'GESTOCK_Historial_Logistico_' + fechaColombia(generado).fecha + '.xlsx');
      this.avisoExportacion = 'Informe Excel generado con ' + datos.length + ' movimiento(s).';
    } catch {
      this.errorExportacion = 'No se pudo generar el informe Excel. Intenta nuevamente.';
    } finally {
      this.exportando = false;
      this.cd.markForCheck();
    }
  }

  limpiarFiltros(): void {
    this.filtroFechaDesde = '';
    this.filtroFechaHasta = '';
    this.filtroTipo = 'Todos';
    this.filtroProducto = '';
    this.filtroResponsable = 'Todos los usuarios';
  }
}