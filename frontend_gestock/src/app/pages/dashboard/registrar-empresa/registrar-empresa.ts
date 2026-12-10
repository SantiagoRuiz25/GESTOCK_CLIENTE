import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EmpresasService, etiquetaMoneda } from '../../../services/empresas.service';
import { AuthService } from '../../../services/auth';
import { SessionService } from '../../../core/services/session.service';
import { finalize } from 'rxjs';

@Component({selector:'app-registrar-empresa',standalone:true,imports:[CommonModule,ReactiveFormsModule],templateUrl:'./registrar-empresa.html',styleUrls:['./registrar-empresa.css']})
export class RegistrarEmpresaComponent implements OnInit {
 private fb=inject(FormBuilder).nonNullable;
 private api=inject(EmpresasService);
 private router=inject(Router);
 private auth=inject(AuthService);
 private session=inject(SessionService);
 readonly usuario=this.auth.obtenerUsuarioActual();
 readonly esPropietario=!!this.usuario?.superadmin;
 readonly isLoading=signal(false);
 readonly errorMessage=signal('');
 readonly listo=signal(false);
 readonly nuevaEmpresaForm=this.fb.group({
 nombre:['',[Validators.required,Validators.minLength(2),Validators.maxLength(200)]],
 email:['',[Validators.required,Validators.email]],
 moneda:['COP - Peso Colombiano',Validators.required],
 formatoFecha:['DD/MM/YYYY',Validators.required],
 razon_social:['',[Validators.required,Validators.minLength(3)]],nit:[''],matricula_mercantil:[''],
 domicilio:['',Validators.required],ciudad:['',Validators.required],departamento:['',Validators.required],
 representante_legal:['',Validators.required],telefono:[''],correo_datos:['',[Validators.required,Validators.email]],sitio_web:['',Validators.pattern(/^https?:\/\/[^\s]+$/)]
 });
 ngOnInit(){
 if(this.esPropietario){this.listo.set(true);return}
 this.isLoading.set(true);
 this.api.listar().pipe(finalize(()=>this.isLoading.set(false))).subscribe({next:lista=>{
 const e=lista.find(x=>x.id===this.usuario?.empresa_id);
 if(!e){this.errorMessage.set('No encontramos tu empresa. Contacta con soporte.');return}
 if(e.configurada && this.auth.requiereEmpresa()){this.session.marcarEmpresaConfigurada();void this.router.navigate(['/app/panel']);return}
 this.nuevaEmpresaForm.patchValue({nombre:e.nombre,email:e.correo,moneda:etiquetaMoneda[e.moneda],formatoFecha:e.formato_fecha,
 razon_social:e.razon_social||'',nit:e.nit||'',matricula_mercantil:e.matricula_mercantil||'',domicilio:e.domicilio||'',ciudad:e.ciudad||'',departamento:e.departamento||'',representante_legal:e.representante_legal||this.usuario?.nombre||'',telefono:e.telefono||'',correo_datos:e.correo_datos||e.correo,sitio_web:e.sitio_web||''});this.listo.set(true);
 },error:()=>this.errorMessage.set('No se pudo cargar tu empresa.')});
 }
 cerrarModalCrear(){if(!this.auth.requiereEmpresa())void this.router.navigate(['/app/panel']);}
 salir(){this.auth.logout();}
 crearNuevaEmpresa(){
 if(this.isLoading()||!this.listo())return;
 if(this.nuevaEmpresaForm.invalid){this.nuevaEmpresaForm.markAllAsTouched();return;}
 const {nombre,email,moneda,formatoFecha,...perfil}=this.nuevaEmpresaForm.getRawValue();
 this.isLoading.set(true);this.errorMessage.set('');
 const dto={nombre,email,moneda,formatoFecha,perfil};
 const req=this.esPropietario?this.api.crear(dto):this.api.actualizar(String(this.usuario?.empresa_id),dto);
 req.pipe(finalize(()=>this.isLoading.set(false))).subscribe({next:e=>{
 if(!this.esPropietario && !e.configurada){this.errorMessage.set('No se ha completado la configuración.');return;}
 this.session.marcarEmpresaConfigurada(); localStorage.setItem('empresaIdSeleccionada',String(e.id));
 void this.router.navigate(['/app/panel']);
 },error:e=>this.errorMessage.set(e?.error?.Message||e?.mensaje||'No se pudo guardar la empresa.')});
 }
}
