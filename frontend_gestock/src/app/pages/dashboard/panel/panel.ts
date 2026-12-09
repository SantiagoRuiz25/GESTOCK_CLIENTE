import { CommonModule, isPlatformBrowser } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
  computed,
  inject,
  signal,
} from '@angular/core';
import { Subscription, finalize } from 'rxjs';

interface EmpresaPanel {
  id: number;
  nombre: string;
}

interface BodegaPanel { id_bodega: number; nombre: string; id_empresa: number | null; }

interface AlertaPanel {
  id: number;
  producto: string;
  bodega: string;
  stock: number;
  stock_minimo: number;
}

interface MovimientoPanel {
  id: number;
  producto: string;
  tipo: string;
  cantidad: number;
  fecha: string;
  responsable: string | null;
}

interface ResumenPanel {
  productos_activos: number;
  valor_inventario: number;
  stock_bajo: number;
  agotados: number;
  bodegas_activas: number;
  capacidad_activa: number;
  unidades_ocupadas: number;
  ocupacion_porcentaje: number | null;
  usuarios_activos: number;
  empresas_activas: EmpresaPanel[];
  bodegas_disponibles: BodegaPanel[];
  bodegas_sin_empresa: number;
  alertas_stock: AlertaPanel[];
  ultimos_movimientos: MovimientoPanel[];
}

@Component({
  selector: 'app-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './panel.html',
  styleUrl: './panel.css',
})
export class PanelComponent implements OnInit, OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly navegador = isPlatformBrowser(inject(PLATFORM_ID));
  private peticion?: Subscription;

  readonly resumen = signal<ResumenPanel | null>(null);
  readonly empresaId = signal<number | null>(null);
  readonly bodegaId = signal<number | null>(null);
  readonly bodegaSeleccionada = computed(()=>this.resumen()?.bodegas_disponibles.find(b=>b.id_bodega===this.bodegaId()));
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly empresaSeleccionada = computed(() =>
    this.resumen()?.empresas_activas.find((empresa) => empresa.id === this.empresaId()),
  );

  ngOnInit(): void {
    if (!this.navegador) return;

    const id = Number(localStorage.getItem('empresaIdSeleccionada'));
    if (Number.isInteger(id) && id > 0) {
      this.empresaId.set(id);
    }
    this.cargarResumen();
  }

  ngOnDestroy(): void {
    this.peticion?.unsubscribe();
  }

  cambiarEmpresa(valor: string): void {
    const id = Number(valor);
    const empresas = this.resumen()?.empresas_activas ?? [];
    if (id !== 0 && !empresas.some((empresa) => empresa.id === id)) return;
    if ((id || null) === this.empresaId()) return;
    this.bodegaId.set(null);
    this.guardarSeleccion(id || null);
    this.cargarResumen();
  }

  cambiarBodega(valor:string):void {
    const id=Number(valor);
    if(id!==0 && !this.resumen()?.bodegas_disponibles.some(b=>b.id_bodega===id))return;
    this.bodegaId.set(id||null);
    this.cargarResumen();
  }

  cargarResumen(): void {
    this.peticion?.unsubscribe();
    this.error.set('');
    this.cargando.set(true);

    this.peticion = this.http
      .get<{ Data: ResumenPanel }>('/v1/panel/resumen', {params:{empresa_id:this.empresaId()??0,bodega_id:this.bodegaId()??0}})
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ Data }) => {
          this.resumen.set(Data);

        },
        error: (err: HttpErrorResponse) => {
          if(err.status===404 && (this.empresaId()!==null || this.bodegaId()!==null)){
            this.bodegaId.set(null);this.guardarSeleccion(null);
            // El finalize de la petición anterior debe terminar antes de la nueva.
            queueMicrotask(()=>this.cargarResumen());
            return;
          }
          this.error.set('No se pudo actualizar el resumen del Panel.');
        },
      });
  }

  private guardarSeleccion(id: number | null): void {
    this.empresaId.set(id);
    if (!this.navegador) return;

    if (id === null) {
      localStorage.removeItem('empresaIdSeleccionada');
    } else {
      localStorage.setItem('empresaIdSeleccionada', String(id));
    }
  }
}