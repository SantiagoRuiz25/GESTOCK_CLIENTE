import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { AuthService } from '../../../services/auth';
import { Component, OnInit, inject, DestroyRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface IncidenciaItem {
  id: string;
  titulo: string;
  prioridad: 'Baja' | 'Media' | 'Alta' | 'Crítica';
  descripcion: string;
  reportadoPor: string;
  estado: 'En Revisión' | 'Pendiente' | 'Resuelto';
  fecha: string;
}

@Component({
  selector: 'app-incidencias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './registro-incidencias.component.html',
  styleUrls: ['./registro-incidencias.component.css']
})
export class IncidenciasComponent implements OnInit {

  private http=inject(HttpClient);
  private destroy=inject(DestroyRef);
  private cd=inject(ChangeDetectorRef);
  readonly auth=inject(AuthService);
  listaIncidencias: IncidenciaItem[]=[];
  nuevaIncidencia:IncidenciaItem=this.vacia();
  guardando=false;
  error='';
  private vacia():IncidenciaItem{return {id:'',titulo:'',prioridad:'Media',descripcion:'',reportadoPor:this.auth.obtenerUsuarioActual()?.nombre??'',estado:'En Revisión',fecha:''};}
  ngOnInit(){this.cargar();}
  cargar(){this.http.get<{Data:IncidenciaItem[]}>('/v1/incidencias/registros').pipe(takeUntilDestroyed(this.destroy)).subscribe({next:r=>{this.listaIncidencias=r.Data;this.cd.markForCheck();},error:()=>{this.error='No se pudieron consultar las incidencias.';this.cd.markForCheck();}});}
  guardarIncidencia(){if(!this.nuevaIncidencia.titulo.trim()||!this.nuevaIncidencia.descripcion.trim()||this.guardando)return;this.guardando=true;this.error='';
  this.http.post('/v1/incidencias/registros',this.nuevaIncidencia).pipe(takeUntilDestroyed(this.destroy),finalize(()=>{this.guardando=false;this.cd.markForCheck();})).subscribe({next:()=>{this.nuevaIncidencia=this.vacia();this.cargar();},error:()=>this.error='No se pudo registrar la incidencia.'});}
}
