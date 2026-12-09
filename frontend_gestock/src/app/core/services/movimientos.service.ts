import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs';

export interface Movimiento {
  id: string; fecha: string; sku: string; producto: string;
  tipo: 'Entrada' | 'Salida' | 'Transferencia'; cantidad: number;
  motivo: string; responsable: string; observaciones: string;
  estado: 'Validado' | 'Discrepancia'; bodega: string; origen_destino: string;
}
export interface ProductoMovimiento {
  id: number; codigo: string; nombre: string; stock: number; bodega: string;
}
export interface NuevoMovimiento {
  codigo: string; tipo: 'Entrada' | 'Salida'; cantidad: number;
  motivo: string; observaciones: string; estado: 'Validado' | 'Discrepancia';
  origen_destino: string; solicitud_id: string;
}
interface Respuesta<T> { Data: T; }

@Injectable({providedIn:'root'})
export class MovimientosService {
  private http = inject(HttpClient);
  listar(historial = false) {
    return this.http.get<Respuesta<Movimiento[]>>(historial ? '/v1/historial/movimientos' : '/v1/recepcion/movimientos')
      .pipe(map(r => r.Data));
  }
  productos() {
    return this.http.get<Respuesta<ProductoMovimiento[]>>('/v1/recepcion/productos').pipe(map(r => r.Data));
  }
  crear(datos: NuevoMovimiento) {
    return this.http.post<Respuesta<Movimiento>>('/v1/recepcion/movimientos', datos).pipe(map(r => r.Data));
  }
}
