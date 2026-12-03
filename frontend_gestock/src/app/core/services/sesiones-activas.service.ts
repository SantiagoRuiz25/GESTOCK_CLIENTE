import { HttpClient } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, switchMap, timeout, TimeoutError } from 'rxjs';

import { environment } from '../../../environments/environment';
import { ApiError } from '../models/api.model';

export interface SesionActiva {
  id: number;
  navegador: string;
  ultima_actividad: string;
  expira_en: string;
  es_actual: boolean;
}

interface RespuestaSesiones {
  Data: SesionActiva[];
}

@Injectable()
export class SesionesActivasService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly url = `${environment.authApiUrl}/usuarios/sesiones`;
  readonly sesiones = signal<SesionActiva[]>([]);
  readonly cargando = signal(false);
  readonly error = signal('');
  readonly consultadas = signal(false);

  cargar(): void {
    if (this.cargando()) return;
    this.actualizar(this.http.get<RespuestaSesiones>(this.url));
  }

  cerrar(id: number): void {
    if (this.cargando()) return;
    this.revocar(`${this.url}/${id}`);
  }

  cerrarOtras(): void {
    if (this.cargando()) return;
    this.revocar(`${this.url}/otras`);
  }

  private revocar(url: string): void {
    this.actualizar(
      this.http.delete(url).pipe(switchMap(() => this.http.get<RespuestaSesiones>(this.url))),
    );
  }

  private actualizar(consulta: Observable<RespuestaSesiones>): void {
    this.cargando.set(true);
    this.error.set('');
    this.consultadas.set(false);
    consulta.pipe(
      timeout(15000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargando.set(false)),
    ).subscribe({
      next: (respuesta) => {
        this.sesiones.set(respuesta.Data);
        this.consultadas.set(true);
      },
      error: (error: unknown) => {
        this.error.set(error instanceof TimeoutError
          ? 'El servidor tardó demasiado. Actualiza para verificar las sesiones.'
          : error instanceof ApiError ? error.mensaje : 'No se pudieron consultar las sesiones.');
      },
    });
  }
}
