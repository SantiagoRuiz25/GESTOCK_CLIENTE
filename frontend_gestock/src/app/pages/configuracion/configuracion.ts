import { describirDispositivo } from '../../core/data/dispositivo-sesion';
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SesionesActivasService } from '../../core/services/sesiones-activas.service';
import { SessionService } from '../../core/services/session.service';
@Component({selector:'app-configuracion',standalone:true,imports:[CommonModule,RouterLink],providers:[SesionesActivasService],templateUrl:'./configuracion.html',styleUrl:'./configuracion.css'})
export class ConfiguracionComponent {
 readonly dispositivo=describirDispositivo;
 readonly sesionesActivas=inject(SesionesActivasService);
 readonly sesion=inject(SessionService);
 constructor(){this.sesionesActivas.cargar();}
 revocarSesion(id:number,esActual:boolean){if(esActual)this.sesion.logout();else this.sesionesActivas.cerrar(id);}
}
