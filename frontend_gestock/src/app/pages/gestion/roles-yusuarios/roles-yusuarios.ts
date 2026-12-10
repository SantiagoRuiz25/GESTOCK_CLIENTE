import { validarCorreo, validarClaveNueva, claveNuevaValida } from '../../../core/data/validacion-credenciales';
import { RequisitosClaveComponent, ValidacionCorreoComponent } from '../../../core/components/validacion-credenciales.component';
import { Component, DestroyRef, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, timeout, TimeoutError, Observable, map } from 'rxjs';
import { AuthService } from '../../../services/auth';
import { ApiError } from '../../../core/models/api.model';
import { MODULOS, permisosDelRol } from '../../../core/data/permisos-modulos';
import { environment } from '../../../../environments/environment';

interface UsuarioGestion {
  id: number; nombre: string; email: string; rol: string; rol_id: number;
  superadmin?:boolean; empresa_id?:number;
  activo: boolean; verificacion_pendiente: boolean; correo_verificado_en: string | null;
  sesiones_activas: number; permisos?: string[]; permisos_personalizados?: boolean;
}

@Component({
  selector: 'app-roles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, RequisitosClaveComponent, ValidacionCorreoComponent],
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
  get esSuperadmin(){return this.auth.obtenerUsuarioActual()?.superadmin===true;}
  get rolesAsignables(){return this.esSuperadmin?this.roles:this.roles.filter(r=>r!=='Administrador');}
  readonly empresas=signal<{id:number;nombre:string;activo:boolean}[]>([]);
  cargarEmpresas(){if(this.esSuperadmin)this.http.get<{Data:{id:number;nombre:string;activo:boolean}[]}>('/v1/empresas').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({next:r=>this.empresas.set(r.Data.filter(e=>e.activo)),error:()=>this.error.set('No se pudieron consultar las empresas.')});}

  readonly permisos=MODULOS;
  readonly permisosSeleccionados = signal<string[]>([]);
  readonly personalizar = signal(false);
  cambiarRol(): void {
    this.personalizar.set(false);
    this.permisosSeleccionados.set(permisosDelRol(this.editarForm.controls.rol.value));
  }
  cambiarPermiso(id:string,checked:boolean): void {
    if (id==='usuarios' || this.editarForm.controls.rol.value==='Administrador') return;
    this.personalizar.set(true);
    this.permisosSeleccionados.update(lista=>checked ? [...new Set([...lista,id])] : lista.filter(p=>p!==id));
  }
  restaurarPermisos(): void { this.cambiarRol(); }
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
    email: ['', [Validators.required, validarCorreo]],
    password: ['', [Validators.required, validarClaveNueva]],
    rol: ['Operario', Validators.required], empresa_id: [0]
  });
  readonly editarForm = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(200)]],
    email: ['', [Validators.required, validarCorreo]],
    rol: ['', Validators.required], empresa_id: [0]
  });
  readonly confirmarDesactivar = signal(false);
  ngOnInit(): void { this.cargar(); this.cargarEmpresas(); }
  estado(u: UsuarioGestion): string {
    return u.verificacion_pendiente ? 'Pendiente' : u.activo ? 'Habilitado' : 'Desactivado';
  }
  esPropia(u: UsuarioGestion): boolean { return this.auth.obtenerUsuarioActual()?.id === u.id || !!u.superadmin || (!this.esSuperadmin && u.rol==='Administrador'); }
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
    this.nuevoUsuarioForm.reset({nombre:'', email:'', password:'', rol:'Operario',empresa_id:0});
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
    this.editarForm.reset({nombre:u.nombre, email:u.email, rol:u.rol,empresa_id:u.empresa_id??0});
    this.personalizar.set(!!u.permisos_personalizados);
    this.permisosSeleccionados.set(u.permisos ?? permisosDelRol(u.rol));
  }
  guardarNuevoUsuario(): void {
    if (this.nuevoUsuarioForm.invalid || this.guardando()) return;
    const datos = this.nuevoUsuarioForm.getRawValue();
    if(this.esSuperadmin&&!datos.empresa_id){this.error.set("Selecciona una empresa.");return;}
    if (!claveNuevaValida(datos.password) || !datos.nombre.trim()) {
      this.error.set('Escribe un nombre y cumple los requisitos de contraseña.'); return;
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
    this.ejecutar(this.http.put(this.url + '/' + u.id, {...datos, personalizar_permisos: this.personalizar() && datos.rol!=='Administrador', permisos: this.permisosSeleccionados().filter(p=>p!=='usuarios')}),
      'Datos, rol y permisos actualizados. Las sesiones anteriores se cerraron.');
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
