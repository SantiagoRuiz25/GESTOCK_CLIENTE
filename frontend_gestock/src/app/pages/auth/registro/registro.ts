import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { RequisitosClaveComponent, ValidacionCorreoComponent } from '../../../core/components/validacion-credenciales.component';
import { validarCorreo, validarClaveNueva } from '../../../core/data/validacion-credenciales';
import { ApiError } from '../../../core/models/api.model';

@Component({
 selector:'app-registro',standalone:true,imports:[CommonModule,ReactiveFormsModule,RouterLink,RequisitosClaveComponent,ValidacionCorreoComponent],
 templateUrl:'./registro.html',styleUrls:['../../dashboard/registrar-empresa/registrar-empresa.css','./registro.css']
})
export class RegistroComponent {
 private fb=inject(FormBuilder).nonNullable;
 private http=inject(HttpClient);
 private router=inject(Router);
 private destroy=inject(DestroyRef);
 readonly cargando=signal(false);
 readonly error=signal('');
 mostrarClave=false;
 readonly form=this.fb.group({
   razon_social:['',[Validators.required,Validators.minLength(3),Validators.maxLength(200)]],
   empresa:['',[Validators.required,Validators.minLength(2),Validators.maxLength(200)]],
   nit:[''],matricula_mercantil:[''],domicilio:['',Validators.required],ciudad:['',Validators.required],
   departamento:['',Validators.required],representante_legal:['',Validators.required],telefono:[''],
   correo_contacto:['',Validators.email],correo_datos:['',Validators.email],sitio_web:['',Validators.pattern(/^https?:\/\/[^\s]+$/)],
   moneda:['COP',Validators.required],formato_fecha:['DD/MM/YYYY',Validators.required],
   nombre:['',[Validators.required,Validators.maxLength(200)]],email:['',[Validators.required,validarCorreo]],
   password:['',[Validators.required,validarClaveNueva]],confirmacion:['',Validators.required],
 });
 registrar(){
   if(this.cargando())return;
   const {nombre,empresa,email,password,confirmacion,...perfil}=this.form.getRawValue();
   if(this.form.invalid||password!==confirmacion){this.form.markAllAsTouched();this.error.set('Completa los campos obligatorios y confirma tu contraseña.');return;}
   // Un solo correo es suficiente si la empresa no tiene direcciones diferenciadas.
   perfil.correo_contacto=perfil.correo_contacto.trim()||email.trim();
   perfil.correo_datos=perfil.correo_datos.trim()||perfil.correo_contacto;
   this.cargando.set(true);this.error.set('');
   this.http.post<{mensaje:string}>('/v1/auth/registro',{nombre,empresa,email,password,perfil}).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.cargando.set(false))).subscribe({
     next:()=>{this.form.patchValue({password:'',confirmacion:''});void this.router.navigate(['/auth/verificar-correo'],{state:{email:email.trim().toLowerCase(),registro:true}});},
     error:e=>this.error.set(e instanceof ApiError?e.mensaje:'No se pudo registrar. Comprueba los datos y la conexión.')
   });
 }
}
