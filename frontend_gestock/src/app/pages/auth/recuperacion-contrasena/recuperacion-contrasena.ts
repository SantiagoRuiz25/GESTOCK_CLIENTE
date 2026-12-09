import { correoValido, claveNuevaValida } from '../../../core/data/validacion-credenciales';
import { RequisitosClaveComponent, ValidacionCorreoComponent } from '../../../core/components/validacion-credenciales.component';
import { Component, ElementRef, ViewChild, HostListener, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize, timeout, TimeoutError } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiError } from '../../../core/models/api.model';

@Component({
  selector: 'app-recuperacion-contrasena',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RequisitosClaveComponent, ValidacionCorreoComponent],
  templateUrl: './recuperacion-contrasena.html',
  styleUrl: './recuperacion-contrasena.css'
})
export class RecuperacionContrasenaComponent {
  @ViewChild('cardRef') cardRef!: ElementRef<HTMLDivElement>;

  // Control de Flujo: 1 = Solicitar Correo (HU005), 2 = Validar Código (HU006), 3 = Crear Nueva Contraseña (HU007)
  readonly pasoActual = signal(1);
  readonly isLoading = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly url = `${environment.authApiUrl}/auth/recuperacion`;
  private token = '';
  activeField: string | null = null;

  readonly correoValido = correoValido;
  readonly claveNuevaValida = claveNuevaValida;
  datosRecuperacion = {
    correo: '',
    codigo: '',
    nuevaPassword: '',
    confirmarPassword: ''
  };

  // Efecto Tilt 3D e iluminación dinámica
  @HostListener('mousemove', ['$event'])
  onMouseMove(event: MouseEvent): void {
    if (!this.cardRef) return;
    const card = this.cardRef.nativeElement;
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;

    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
    card.style.setProperty('--rotate-x', `${rotateX}deg`);
    card.style.setProperty('--rotate-y', `${rotateY}deg`);
  }

  @HostListener('mouseleave')
  onMouseLeave(): void {
    if (!this.cardRef) return;
    const card = this.cardRef.nativeElement;
    card.style.setProperty('--rotate-x', `0deg`);
    card.style.setProperty('--rotate-y', `0deg`);
  }

  setFocus(field: string): void {
    this.activeField = field;
  }

  clearFocus(): void {
    this.activeField = null;
  }

  solicitarRecuperacion(): void {
    const email = this.datosRecuperacion.correo.trim();
    if (!correoValido(email)) {
      this.error.set('Ingresa un correo electrónico válido.');
      return;
    }
    this.enviar(this.http.post<{ mensaje: string }>(`${this.url}/solicitar`, { email }), (r) => {
      this.mensaje.set(r.mensaje);
      this.pasoActual.set(2);
    });
  }

  validarCodigo(): void {
    const codigo = this.datosRecuperacion.codigo.trim();
    if (!/^\d{6}$/.test(codigo)) {
      this.error.set('Ingresa un código de 6 dígitos.');
      return;
    }
    this.enviar(this.http.post<{ resetToken: string }>(`${this.url}/verificar`, {
      email: this.datosRecuperacion.correo, codigo,
    }), (r) => {
      this.token = r.resetToken;
      this.datosRecuperacion.codigo = '';
      this.pasoActual.set(3);
    });
  }

  guardarNuevaPassword(): void {
    const { nuevaPassword, confirmarPassword } = this.datosRecuperacion;
    if (!claveNuevaValida(nuevaPassword) || nuevaPassword !== confirmarPassword) {
      this.error.set('Cumple los requisitos de la contraseña y verifica que ambas coincidan.');
      return;
    }
    this.enviar(this.http.post<{ mensaje: string }>(`${this.url}/restablecer`, {
      resetToken: this.token, password: nuevaPassword,
    }), (r) => {
      this.token = '';
      this.datosRecuperacion = { correo: '', codigo: '', nuevaPassword: '', confirmarPassword: '' };
      this.pasoActual.set(4);
      this.mensaje.set(r.mensaje);
    });
  }

  reiniciar(): void {
    this.token = '';
    this.datosRecuperacion.codigo = '';
    this.datosRecuperacion.nuevaPassword = '';
    this.datosRecuperacion.confirmarPassword = '';
    this.error.set('');
    this.mensaje.set('');
    this.pasoActual.set(1);
  }

  private enviar<T>(peticion: Observable<T>, completar: (respuesta: T) => void): void {
    if (this.isLoading()) return;
    this.isLoading.set(true);
    this.error.set('');
    this.mensaje.set('');
    peticion.pipe(
      timeout(15000),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false)),
    ).subscribe({
      next: completar,
      error: (error: unknown) => {
        this.error.set(error instanceof ApiError ? error.mensaje :
          error instanceof TimeoutError ? 'El servidor tardó demasiado. Inténtalo nuevamente.' :
          'No se pudo completar la solicitud.');
      },
    });
  }
}
