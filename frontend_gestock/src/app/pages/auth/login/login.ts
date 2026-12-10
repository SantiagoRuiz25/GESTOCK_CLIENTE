import { Component, DestroyRef, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { correoValido, validarCorreo, validarClaveLogin, longitudClave, limiteClave } from '../../../core/data/validacion-credenciales';
import { RequisitosClaveComponent, ValidacionCorreoComponent } from '../../../core/components/validacion-credenciales.component';
import { AuthService } from '../../../services/auth';
import { ApiError } from '../../../core/models/api.model';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, RequisitosClaveComponent, ValidacionCorreoComponent],
  templateUrl: './login.html',
  styleUrls: ['./login.css'],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroy = inject(DestroyRef);
  private readonly ruta = inject(ActivatedRoute);
  readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, validarCorreo]],
    password: ['', [Validators.required, validarClaveLogin]],
    recordar: [false],
  });
  credentials = {email:'', password:'', rememberMe:false};
  isLoading = false;
  errorMessage = '';
  mostrarPassword = false;

  constructor() {
    if (this.ruta.snapshot.queryParamMap.get('registro') === '1' ||
        this.ruta.snapshot.queryParamMap.get('registroGoogle') === '1') {
      void this.router.navigate(['/auth/registro'], {replaceUrl:true});
    }
  }

  onLogin() {
    const {email,password} = this.credentials;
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
    this.loginForm.patchValue({email,password});
    this.procesarLogin();
  }

  procesarLogin() {
    if (this.loginForm.invalid || this.isLoading) return;
    const {email,password} = this.loginForm.getRawValue();
    const correo = email.trim().toLowerCase();
    this.isLoading = true;
    this.errorMessage = '';
    this.auth.iniciarSesion(correo,password).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: () => {
        this.isLoading = false;
        this.loginForm.controls.password.reset();
        this.credentials.password = '';
        void this.router.navigate([this.auth.obtenerRutaInicialPorRol()]);
      },
      error: (e: unknown) => {
        this.isLoading = false;
        const pendiente = e instanceof ApiError
          ? e.status === 403 && e.erroresCampos['verificacion'] === 'pendiente'
          : e instanceof HttpErrorResponse && e.status === 403 && e.error?.erroresCampos?.verificacion === 'pendiente';
        if (pendiente) {
          this.loginForm.controls.password.reset();
          this.credentials.password = '';
          void this.router.navigate(['/auth/verificar-correo'], {state:{email:correo}});
        } else {
          this.errorMessage = e instanceof ApiError ? e.mensaje : 'No se pudo iniciar sesión. Verifica tus credenciales.';
        }
        this.cdr.markForCheck();
      }
    });
  }
}
