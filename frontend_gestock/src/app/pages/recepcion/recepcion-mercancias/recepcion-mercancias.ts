import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Movimiento, NuevoMovimiento, ProductoMovimiento, MovimientosService } from '../../../core/services/movimientos.service';

@Component({
  selector:'app-recepcion-mercancias', standalone:true,
  imports:[CommonModule, FormsModule],
  templateUrl:'./recepcion-mercancias.html', styleUrls:['./recepcion-mercancias.css']
})
export class RecepcionMercanciasComponent implements OnInit {
  private api=inject(MovimientosService);
  private cd=inject(ChangeDetectorRef);
  filtroTipo='TODOS'; filtroEstado='TODOS';
  listaRecepciones:Movimiento[]=[];
  productos:ProductoMovimiento[]=[];
  menuAccionesAbierto=false; modalActivo=false; modalTitulo='';
  cargando=false; guardando=false; cargandoProductos=false; error=''; errorFormulario='';
  aviso='';
  nuevoItem:NuevoMovimiento=this.formulario('Entrada');
  private formulario(tipo:'Entrada'|'Salida'):NuevoMovimiento {
    return {codigo:'',tipo,cantidad:1,motivo:tipo==='Entrada'?'Compra':'Venta',observaciones:'',
      estado:'Validado',origen_destino:'',solicitud_id:''};
  }
  ngOnInit(){this.cargar();}
  cargar(){
    this.cargando=true;this.error='';
    this.api.listar().subscribe({
      next: lista=>{this.listaRecepciones=lista;this.cargando=false;this.cd.markForCheck();},
      error: e=>{this.error=e.message || 'No se pudieron consultar los movimientos';this.cargando=false;this.cd.markForCheck();}
    });
  }
  get recepcionesFiltradas(){
    return this.listaRecepciones.filter(item=>(this.filtroTipo==='TODOS'||item.tipo.toUpperCase()===this.filtroTipo)
      && (this.filtroEstado==='TODOS'||item.estado===this.filtroEstado));
  }
  get productoSeleccionado(){
    return this.productos.find(p=>p.codigo===this.nuevoItem.codigo.trim());
  }
  filtrarPorTipo(tipo:string){this.filtroTipo=tipo;}
  toggleMenuAcciones(){this.menuAccionesAbierto=!this.menuAccionesAbierto;}
  abrirFormulario(tipo:'ENTRADA'|'SALIDA'){
    this.menuAccionesAbierto=false;this.errorFormulario='';this.aviso='';
    this.nuevoItem=this.formulario(tipo==='ENTRADA'?'Entrada':'Salida');
    this.modalTitulo='Registrar movimiento de mercancía';
    this.modalActivo=true;this.productos=[];this.cargandoProductos=true;
    this.api.productos().subscribe({
      next:p=>{this.productos=p;this.cargandoProductos=false;this.cd.markForCheck();},
      error:e=>{this.errorFormulario=e.message||'No se pudieron consultar los productos';this.cargandoProductos=false;this.cd.markForCheck();}
    });
  }
  cerrarModal(){if(!this.guardando)this.modalActivo=false;}
  guardarMovimiento(){
    if(this.guardando)return;
    const p=this.productoSeleccionado;
    if(!p||!Number.isInteger(this.nuevoItem.cantidad)||this.nuevoItem.cantidad<1){
      this.errorFormulario='Selecciona un producto existente e indica una cantidad entera positiva.';return;
    }
    if(this.nuevoItem.estado==='Validado'&&this.nuevoItem.tipo==='Salida'&&this.nuevoItem.cantidad>p.stock){
      this.errorFormulario='Stock insuficiente.';return;
    }
    this.guardando=true;this.errorFormulario='';
    if(!this.nuevoItem.solicitud_id)this.nuevoItem.solicitud_id=crypto.randomUUID();
    this.api.crear({...this.nuevoItem,codigo:p.codigo}).subscribe({
      next: m=>{
        this.guardando=false;this.modalActivo=false;
        this.aviso=m.estado==='Validado'?'Movimiento guardado y stock actualizado.':'Discrepancia registrada sin modificar el stock.';
        this.cargar();this.cd.markForCheck();
      },
      error:e=>{
        this.guardando=false;this.errorFormulario=e.message||'No se pudo guardar el movimiento';
        // Mantener el identificador al reintentar una petición de resultado incierto.
        if(e.status>=400&&e.status<500&&e.status!==408)this.nuevoItem.solicitud_id='';
        this.cd.markForCheck();
      }
    });
  }
  generarInforme(item:Movimiento){
    alert('Movimiento '+item.id+'\n'+item.sku+' · '+item.producto+'\n'+item.tipo+' · '+item.cantidad+' unidades\nBodega: '+item.bodega+'\nResponsable: '+item.responsable+'\nEstado: '+item.estado+'\n'+item.observaciones);
  }
}
