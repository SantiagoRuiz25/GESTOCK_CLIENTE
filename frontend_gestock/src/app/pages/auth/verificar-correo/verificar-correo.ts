import { correoValido } from '../../../core/data/validacion-credenciales';
import { ValidacionCorreoComponent } from '../../../core/components/validacion-credenciales.component';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiError } from '../../../core/models/api.model';

@Component({
  selector: 'app-verificar-correo',
  imports: [CommonModule, FormsModule, RouterLink, ValidacionCorreoComponent],
  templateUrl: './verificar-correo.html',
  styleUrl: '../recuperacion-contrasena/recuperacion-contrasena.css',
})
export class VerificarCorreoComponent {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly url = `${environment.authApiUrl}/auth/verificacion`;
  readonly correoValido = correoValido;
  email = String(inject(Router).currentNavigation()?.extras.state?.['email'] ?? '');
  codigo = '';
  readonly cargando = signal(false);
  readonly mensaje = signal('');
  readonly error = signal('');
  readonly activada = signal(false);

  confirmar(): void {
    if (!correoValido(this.email)) { this.error.set('Ingresa un correo electrónico válido.'); return; }
    if (!/^\d{6}$/.test(this.codigo.trim())) {
      this.error.set('Ingresa el código de seis dígitos.');
      return;
    }
    this.enviar('confirmar', { email: this.email.trim(), codigo: this.codigo.trim() });
  }

  reenviar(): void {
    if (!correoValido(this.email)) {
      this.error.set('Ingresa un correo electrónico válido.');
      return;
    }
    this.enviar('reenviar', { email: this.email.trim() });
  }

  private enviar(accion: 'confirmar' | 'reenviar', datos: object): void {
    if (this.cargando() || this.activada()) return;
    this.cargando.set(true);
    this.mensaje.set('');
    this.error.set('');
    this.http.post<{ mensaje: string }>(`${this.url}/${accion}`, datos).pipe(
      timeout(15000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.cargando.set(false)),
    ).subscribe({
      next: (respuesta) => {
        this.mensaje.set(respuesta.mensaje);
        this.codigo = '';
        if (accion === 'confirmar') this.activada.set(true);
      },
      error: (error: unknown) => {
        this.error.set(error instanceof ApiError ? error.mensaje : 'No se pudo completar la solicitud.');
      },
    });
  }
}
