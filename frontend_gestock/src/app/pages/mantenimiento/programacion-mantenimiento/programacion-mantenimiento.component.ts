import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Component, OnInit, inject, DestroyRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface Mantenimiento {
  id: number;
  equipo: string;
  tipo: string;
  fecha: string;
  estado: string;
}

@Component({
  selector: 'app-programacion-mantenimiento',
  standalone: true,
  imports: [CommonModule, FormsModule], // Importantes para *ngFor, [ngClass] y [(ngModel)]
  templateUrl: './programacion-mantenimiento.component.html',
  styleUrl: './programacion-mantenimiento.component.css',
})
export class ProgramacionMantenimientoComponent implements OnInit {

  // Modelo del formulario
  nuevoMantenimiento = {
    equipo: '',
    tipo: 'Preventivo',
    fecha: ''
  };

  programaciones: Mantenimiento[]=[];
  private http=inject(HttpClient);
  private destroy=inject(DestroyRef);
  private cd=inject(ChangeDetectorRef);
  guardando=false;
  error='';
  ngOnInit(){this.cargar();}
  cargar(){this.http.get<{Data:Mantenimiento[]}>('/v1/programacion/registros').pipe(takeUntilDestroyed(this.destroy)).subscribe({next:r=>{this.programaciones=r.Data;this.cd.markForCheck();},error:()=>{this.error='No se pudo consultar el cronograma.';this.cd.markForCheck();}});}
  guardarProgramacion():void {
    if(!this.nuevoMantenimiento.equipo.trim()||!this.nuevoMantenimiento.fecha||this.guardando)return;
    this.guardando=true;this.error='';
    this.http.post('/v1/programacion/registros',this.nuevoMantenimiento).pipe(takeUntilDestroyed(this.destroy),finalize(()=>{this.guardando=false;this.cd.markForCheck();})).subscribe({next:()=>{this.nuevoMantenimiento={equipo:'',tipo:'Preventivo',fecha:''};this.cargar();},error:()=>this.error='No se pudo registrar el mantenimiento.'});
  }
}
