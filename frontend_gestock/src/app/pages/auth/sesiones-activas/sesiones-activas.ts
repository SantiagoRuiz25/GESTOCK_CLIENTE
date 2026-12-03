import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { SesionesActivasService } from '../../../core/services/sesiones-activas.service';

@Component({
  selector: 'app-sesiones-activas',
  standalone: true,
  imports: [CommonModule],
  providers: [SesionesActivasService],
  templateUrl: './sesiones-activas.html',
  styleUrl: './sesiones-activas.css',
})
export class SesionesActivasComponent implements OnInit {
  private readonly servicio = inject(SesionesActivasService);
  readonly sesiones = this.servicio.sesiones;
  readonly cargando = this.servicio.cargando;
  readonly error = this.servicio.error;

  ngOnInit(): void {
    this.cargarSesiones();
  }

  cargarSesiones(): void {
    this.servicio.cargar();
  }

  cerrarSesion(id: number): void {
    this.servicio.cerrar(id);
  }

  cerrarTodasLasDemas(): void {
    this.servicio.cerrarOtras();
  }
}
