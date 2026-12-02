import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout, TimeoutError, Observable, map } from 'rxjs';
import { AuthService } from '../../../services/auth';
import { ApiError } from '../../../core/models/api.model';
import { environment } from '../../../../environments/environment';

interface UsuarioGestion {
  id: number; nombre: string; email: string; rol: string; rol_id: number;
  activo: boolean; verificacion_pendiente: boolean; correo_verificado_en: string | null;
  sesiones_activas: number;
}

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink],
  templateUrl: './roles-yusuarios.html',
  styleUrls: ['./roles-yusuarios.css']
})
export class RolesUsuariosComponent implements OnInit {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly url = environment.authApiUrl + '/usuarios';
  readonly roles = ['Administrador', 'Supervisor', 'Operario', 'Auditor', 'Técnico de Mantenimiento'];
  readonly permisos = [
    {nombre:'Acceso al Panel', roles:['Administrador','Supervisor','Auditor']},
    {nombre:'Gestión de Empresas', roles:['Administrador']},
    {nombre:'Control de Inventario', roles:this.roles},
    {nombre:'Gestión de Recepción', roles:['Administrador','Supervisor','Operario']},
    {nombre:'Ver Historial Logístico', roles:['Administrador','Supervisor','Auditor','Técnico de Mantenimiento']},
    {nombre:'Gestión de Auditorías', roles:['Administrador','Auditor']},
    {nombre:'Administración de Roles y Usuarios', roles:['Administrador']},
    {nombre:'Módulo de Programación', roles:['Administrador','Supervisor','Técnico de Mantenimiento']},
    {nombre:'Gestión de Incidencias', roles:['Administrador','Supervisor','Operario','Técnico de Mantenimiento']},
    {nombre:'Generación de Reportes', roles:['Administrador','Supervisor','Auditor']},
    {nombre:'Configuración del Sistema', roles:this.roles}
  ];
  readonly listaUsuarios = signal<UsuarioGestion[]>([]);
  readonly cargando = signal(false);
  readonly guardando = signal(false);
  readonly error = signal('');
  readonly mensaje = signal('');
  readonly consultados = signal(false);
  readonly modoCrear = signal(false);
  readonly seleccionado = signal<UsuarioGestion | null>(null);
  readonly busqueda = signal('');
  readonly filtroRol = signal('');
  readonly filtroEstado = signal('');
  readonly activos = computed(() => this.listaUsuarios().filter(u => u.activo).length);
  readonly pendientes = computed(() => this.listaUsuarios().filter(u => u.verificacion_pendiente).length);
  readonly visibles = computed(() => this.listaUsuarios().filter(u => {
    const q = this.busqueda().trim().toLowerCase();
    return (!q || (u.nombre + ' ' + u.email).toLowerCase().includes(q))
      && (!this.filtroRol() || u.rol === this.filtroRol())
      && (!this.filtroEstado() || this.estado(u) === this.filtroEstado());
  }));
  readonly nuevoUsuarioForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    rol: ['Operario', Validators.required]
  });
  readonly editarForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, Validators.email]],
    rol: ['', Validators.required]
  });
  readonly confirmarDesactivar = signal(false);
  ngOnInit(): void { this.cargar(); }
  estado(u: UsuarioGestion): string {
    return u.verificacion_pendiente ? 'Pendiente' : u.activo ? 'Habilitado' : 'Desactivado';
  }
  esPropia(u: UsuarioGestion): boolean { return this.auth.obtenerUsuarioActual()?.id === u.id; }
  cargar(): void {
    if (this.cargando()) return;
    this.cargando.set(true); this.error.set(''); this.consultados.set(false);
    this.http.get<{Data: UsuarioGestion[]}>(this.url).pipe(timeout(15000),
      takeUntilDestroyed(this.destroyRef), finalize(() => this.cargando.set(false))).subscribe({
      next: r => {
        if (!Array.isArray(r.Data)) { this.error.set('Respuesta de usuarios inválida.'); return; }
        this.listaUsuarios.set(r.Data); this.consultados.set(true);
      },
      error: e => this.error.set(this.errorTexto(e))
    });
  }
  abrirModalCrear(): void {
    this.error.set(''); this.mensaje.set(''); this.seleccionado.set(null);
    this.nuevoUsuarioForm.reset({nombre:'', email:'', password:'', rol:'Operario'});
    this.modoCrear.set(true);
  }
  volverALista(): void {
    if (this.guardando()) return;
    this.nuevoUsuarioForm.reset();
    this.modoCrear.set(false); this.seleccionado.set(null); this.confirmarDesactivar.set(false);
    this.error.set('');
  }
  seleccionarUsuario(u: UsuarioGestion): void {
    if (this.esPropia(u)) return;
    this.mensaje.set(''); this.error.set(''); this.confirmarDesactivar.set(false);
    this.seleccionado.set(u); this.modoCrear.set(false);
    this.editarForm.reset({nombre:u.nombre, email:u.email, rol:u.rol});
  }
  guardarNuevoUsuario(): void {
    if (this.nuevoUsuarioForm.invalid || this.guardando()) return;
    const datos = this.nuevoUsuarioForm.getRawValue();
    const n = new TextEncoder().encode(datos.password).length;
    if (n < 8 || n > 72 || !datos.nombre.trim()) {
      this.error.set('Escribe un nombre y una contraseña de 8 a 72 bytes.'); return;
    }
    this.ejecutar(this.auth.registrarUsuario(datos).pipe(map(cuenta => {
      if (cuenta.activo !== false) throw new ApiError({status: 500, mensaje: 'La cuenta fue registrada sin confirmar el estado pendiente. Actualiza el MID y revisa la lista antes de reintentar.'});
      return cuenta;
    })),
      'Usuario registrado. Debe verificar su correo antes de iniciar sesión.');
  }
  guardarRol(): void {
    const u = this.seleccionado();
    if (!u || this.esPropia(u) || this.editarForm.invalid || this.guardando()) return;
    const datos = this.editarForm.getRawValue();
    this.ejecutar(this.http.put(this.url + '/' + u.id, datos),
      'Datos y rol actualizados. Las sesiones anteriores se cerraron.');
  }
  desactivar(): void {
    const u = this.seleccionado();
    if (!u || this.esPropia(u) || !this.confirmarDesactivar() || this.guardando()) return;
    this.ejecutar(this.http.delete(this.url + '/' + u.id), 'Cuenta desactivada y sesiones revocadas.');
  }
  reactivar(): void {
    const u = this.seleccionado();
    if (!u || this.esPropia(u) || u.activo || u.verificacion_pendiente || this.guardando()) return;
    this.ejecutar(this.http.post(this.url + '/' + u.id + '/reactivar', {}),
      'Reactivación solicitada. La cuenta permanecerá pendiente hasta verificar el correo.');
  }
  private ejecutar(peticion: Observable<unknown>, mensaje: string): void {
    this.guardando.set(true); this.error.set(''); this.mensaje.set('');
    peticion.pipe(timeout(15000), takeUntilDestroyed(this.destroyRef),
      finalize(() => this.guardando.set(false))).subscribe({
      next: () => {
        this.nuevoUsuarioForm.reset();
        this.modoCrear.set(false); this.seleccionado.set(null); this.confirmarDesactivar.set(false);
        this.mensaje.set(mensaje); this.cargar();
      },
      error: e => this.error.set(this.errorTexto(e))
    });
  }
  private errorTexto(e: unknown): string {
    return e instanceof TimeoutError ? 'El servidor tardó demasiado. Actualiza la lista antes de repetir la operación.'
      : e instanceof ApiError ? e.mensaje : 'No se pudo completar la operación. Comprueba la conexión con el MID.';
  }
}
