import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize, timeout, TimeoutError } from 'rxjs';

import { AuthService } from '../../../services/auth';
import { ApiError } from '../../../core/models/api.model';

@Component({
  selector: 'app-creacion-usuarios',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './creacion-usuarios.html',
  styleUrl: './creacion-usuarios.css',
})
export class CreacionUsuariosComponent {
  private readonly authService = inject(AuthService);

  readonly roles = ['Operario', 'Supervisor', 'Auditor', 'Técnico de Mantenimiento', 'Administrador'];
  nuevoUsuario = { nombre: '', correo: '', password: '', rol: this.roles[0] };
  readonly guardando = signal(false);
  readonly mensaje = signal('');
  readonly errorMessage = signal('');

  solicitarRegistro(): void {
    if (this.guardando()) return;

    this.mensaje.set('');
    this.errorMessage.set('');
    const { nombre, correo, password, rol } = this.nuevoUsuario;
    const bytes = new TextEncoder().encode(password).length;

    if (!nombre.trim() || !correo.trim() || bytes < 8 || bytes > 72) {
      this.errorMessage.set('Ingresa un nombre, un correo y una contraseña de 8 a 72 bytes.');
      return;
    }

    this.guardando.set(true);
    this.authService.registrarUsuario({ nombre, email: correo, password, rol }).pipe(
      timeout(15000),
      finalize(() => this.guardando.set(false)),
    ).subscribe({
      next: (usuario) => {
        this.mensaje.set(usuario.activo === false
          ? `Cuenta creada para ${usuario.email}. Pendiente de verificar el correo para iniciar sesión.`
          : `Cuenta creada para ${usuario.email}.`);
        this.nuevoUsuario = { nombre: '', correo: '', password: '', rol: this.roles[0] };
      },
      error: (error: unknown) => {
        if (error instanceof TimeoutError) {
          this.errorMessage.set('El servidor tardó demasiado. Verifica si la cuenta se creó antes de volver a intentarlo.');
          return;
        }
        this.errorMessage.set(error instanceof ApiError ? error.mensaje : 'No se pudo crear la cuenta.');
      },
    });
  }
}
