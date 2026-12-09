import {
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  inject,
  ChangeDetectorRef,
  NgZone,
} from '@angular/core';
import { DOCUMENT, CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  correoValido,
  validarCorreo,
  validarClaveLogin,
  longitudClave,
  limiteClave,
} from '../../../core/data/validacion-credenciales';
import {
  RequisitosClaveComponent,
  ValidacionCorreoComponent,
} from '../../../core/components/validacion-credenciales.component';
import { AuthService } from '../../../services/auth';
import { SessionService } from '../../../core/services/session.service';
import { ApiError } from '../../../core/models/api.model';
import { environment } from '../../../../environments/environment';

interface GoogleIdentity {
  initialize(config: {
    client_id: string;
    nonce: string;
    callback: (r: { credential: string }) => void;
    auto_select: boolean;
    ux_mode: 'popup';
  }): void;
  renderButton(el: HTMLElement, config: object): void;
}
type GoogleWindow = Window & { google?: { accounts: { id: GoogleIdentity } } };
let cargaGoogle: Promise<GoogleIdentity> | undefined;
function cargarGoogle(doc: Document): Promise<GoogleIdentity> {
  const win = doc.defaultView as GoogleWindow | null;
  if (!win) return Promise.reject(new Error('Google requiere un navegador'));
  if (win.google?.accounts.id) return Promise.resolve(win.google.accounts.id);
  return (cargaGoogle ??= new Promise<GoogleIdentity>((resolve, reject) => {
    const script = doc.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    const fallo = () => {
      clearTimeout(timer);
      script.remove();
      cargaGoogle = undefined;
      reject(new Error('No se pudo cargar Google'));
    };
    const timer = setTimeout(fallo, 15000);
    script.onload = () => {
      clearTimeout(timer);
      const api = win.google?.accounts.id;
      if (api) resolve(api);
      else fallo();
    };
    script.onerror = fallo;
    doc.head.appendChild(script);
  }));
}
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    RequisitosClaveComponent,
    ValidacionCorreoComponent,
  ],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionService);
  private readonly http = inject(HttpClient);
  private readonly doc = inject(DOCUMENT);
  private readonly zone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  @ViewChild('googleButton', { static: true }) googleButton!: ElementRef<HTMLElement>;
  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, validarCorreo]],
    password: ['', [Validators.required, validarClaveLogin]],
    recordar: [false],
  });
  credentials = { email: '', password: '', rememberMe: false };
  isLoading = false;
  errorMessage = '';
  modoGoogle = false;
  googleCargando = false;
  googleListo = false;
  googlePassword = '';
  mostrarPassword = false;
  private generacion = 0;
  constructor() {
    this.destroy.onDestroy(() => {
      this.generacion++;
    });
  }
  onLogin() {
    const { email, password } = this.credentials;
    if (!email || !password) {
      this.errorMessage = 'Todos los campos son obligatorios.';
      return;
    }
    if (!correoValido(email)) {
      this.errorMessage = 'Ingresa un correo electrónico válido.';
      return;
    }
    if (longitudClave(password) < 8 || !limiteClave(password)) {
      this.errorMessage = 'La contraseña debe tener mínimo 8 caracteres y máximo 72 bytes.';
      return;
    }
    this.loginForm.patchValue({ email, password });
    this.procesarLogin();
  }
  procesarLogin() {
    if (this.loginForm.invalid || this.isLoading) return;
    const { email, password } = this.loginForm.getRawValue();
    this.isLoading = true;
    this.errorMessage = '';
    this.auth
      .iniciarSesion(email.trim().toLowerCase(), password)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.isLoading = false;
          void this.router.navigate([this.auth.obtenerRutaInicialPorRol()]);
        },
        error: (e) => this.fallo(e, 'No se pudo iniciar sesión. Verifica tus credenciales.'),
      });
  }
  elegirModo(google: boolean) {
    if (this.isLoading) return;
    this.generacion++;
    this.modoGoogle = google;
    this.googleListo = false;
    this.googleCargando = false;
    this.errorMessage = '';
    this.googlePassword = '';
    this.googleButton?.nativeElement.replaceChildren();
    if (google) this.prepararGoogle();
  }
  prepararGoogle() {
    if (!this.modoGoogle || this.googleCargando || this.isLoading) return;
    const intento = ++this.generacion;
    this.googleCargando = true;
    this.googleListo = false;
    this.errorMessage = '';
    this.googleButton.nativeElement.replaceChildren();
    this.http
      .post<{ clientId: string; nonce: string }>(
        `${environment.authApiUrl}/auth/google/desafio`,
        {},
      )
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: async (config) => {
          try {
            const api = await cargarGoogle(this.doc);
            if (intento !== this.generacion) return;
            api.initialize({
              client_id: config.clientId,
              nonce: config.nonce,
              auto_select: false,
              ux_mode: 'popup',
              callback: (r) =>
                this.zone.run(() => {
                  if (intento === this.generacion && this.modoGoogle && !this.isLoading)
                    this.autenticarGoogle(r.credential);
                }),
            });
            api.renderButton(this.googleButton.nativeElement, {
              theme: 'outline',
              size: 'large',
              text: 'signin_with',
              shape: 'rectangular',
              locale: 'es',
              width: Math.min(330, Math.max(200, this.googleButton.nativeElement.clientWidth)),
            });
            this.googleListo = true;
            this.googleCargando = false;
            this.cdr.markForCheck();
          } catch {
            if (intento === this.generacion) {
              this.googleCargando = false;
              this.errorMessage =
                'No se pudo cargar Google. Puedes ingresar con correo y contraseña.';
              this.cdr.markForCheck();
            }
          }
        },
        error: (e) => {
          if (intento === this.generacion) {
            this.googleCargando = false;
            this.fallo(e, 'Google no está disponible. Usa correo y contraseña.');
          }
        },
      });
  }
  private autenticarGoogle(credential: string) {
    this.googleListo = false;
    this.isLoading = true;
    this.errorMessage = '';
    this.googleButton.nativeElement.replaceChildren();
    this.session
      .loginGoogle(credential, this.googlePassword)
      .pipe(takeUntilDestroyed(this.destroy))
      .subscribe({
        next: () => {
          this.googlePassword = '';
          this.isLoading = false;
          void this.router.navigate([this.auth.obtenerRutaInicialPorRol()]);
        },
        error: (e) => {
          this.googlePassword = '';
          this.fallo(e, 'No se pudo acceder con Google.');
        },
      });
  }
  private fallo(e: unknown, alternativo: string) {
    this.isLoading = false;
    this.errorMessage = e instanceof ApiError ? e.mensaje : alternativo;
    this.cdr.markForCheck();
  }
}
