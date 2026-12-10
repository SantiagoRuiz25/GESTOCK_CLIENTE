import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService, Usuario } from '../../services/auth';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  section: 'PANEL' | 'GESTIÓN' | 'MANTENIMIENTO';
  rolesPermitidos: string[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css'
})
export class SidebarComponent implements OnInit {
  private authService = inject(AuthService);
  usuarioActual: Usuario | null = null;

  private todosLosRoles: string[] = [
    'Administrador',
    'Supervisor',
    'Operario',
    'Operador',
    'Técnico de Mantenimiento',
    'Técnico Mantenimiento',
    'Auditor'
  ];

  menuItems: MenuItem[] = [
    // PANEL
    { 
      label: 'Panel', 
      icon: 'M3 3v18h18 M7 16v-4 M12 16V7 M17 16V4', 
      route: '/app/panel', 
      section: 'PANEL', 
      rolesPermitidos: ['Administrador', 'Supervisor', 'Auditor'] 
    },
    { 
      label: 'Empresas', 
      icon: 'M4 21V5h12v16 M16 10h4v11 M2 21h20 M8 9h4 M8 13h4 M8 17h4', 
      route: '/app/empresas', 
      section: 'PANEL', 
      rolesPermitidos: ['Administrador'] 
    },
    { 
      label: 'Configuración', 
      icon: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2 M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14', 
      route: '/app/configuracion', 
      section: 'PANEL', 
      rolesPermitidos: this.todosLosRoles 
    },

    // GESTIÓN
    { 
      label: 'Inventario', 
      icon: 'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5', 
      route: '/app/gestion/inventario', 
      section: 'GESTIÓN', 
      rolesPermitidos: this.todosLosRoles
    },
    { 
      label: 'Recepción', 
      icon: 'M12 3v11 M8 10l4 4 4-4 M4 15v5h16v-5', 
      route: '/app/recepcion/recepcion-mercancias', 
      section: 'GESTIÓN', 
      rolesPermitidos: ['Administrador', 'Supervisor', 'Operario', 'Operador'] 
    },
    { 
      label: 'Historial Logístico', 
      icon: 'M7 4H4v18h16V4h-3 M8 2h8v4H8z M8 11h8 M8 15h8 M8 19h5', 
      route: '/app/recepcion/historial-logistico', 
      section: 'GESTIÓN', 
      rolesPermitidos: ['Administrador', 'Supervisor', 'Técnico de Mantenimiento', 'Técnico Mantenimiento', 'Auditor'] 
    },
    { 
      label: 'Auditorías', 
      icon: 'M6 3h8l4 4v14H6z M14 3v5h4 M9 13l2 2 4-4 M9 18h6', 
      route: '/app/gestion/auditorias', 
      section: 'GESTIÓN', 
      rolesPermitidos: ['Administrador', 'Auditor'] 
    },
    { 
      label: 'Roles y Usuarios', 
      icon: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M4 21v-2a8 8 0 0 1 16 0v2', 
      route: '/app/gestion/roles-yusuarios', 
      section: 'GESTIÓN', 
      rolesPermitidos: ['Administrador'] 
    },
    // (Ítem de Envíos eliminado de aquí)

    // MANTENIMIENTO
    { 
      label: 'Programación', 
      icon: 'M14 6a5 5 0 0 0-6 6L3 17l4 4 5-5a5 5 0 0 0 6-6l-4 2-2-2z', 
      route: '/app/programacion', 
      section: 'MANTENIMIENTO', 
      rolesPermitidos: ['Administrador', 'Supervisor', 'Técnico de Mantenimiento', 'Técnico Mantenimiento'] 
    },
    { 
      label: 'Incidencias', 
      icon: 'M12 3 2 21h20z M12 9v5 M12 17v.5', 
      route: '/app/incidencias', 
      section: 'MANTENIMIENTO', 
      rolesPermitidos: ['Administrador', 'Supervisor', 'Operario', 'Operador', 'Técnico de Mantenimiento', 'Técnico Mantenimiento'] 
    },
    {
      section: 'GESTIÓN', // o la sección donde prefieras ubicarlo ('PANEL' o 'MANTENIMIENTO')
      label: 'Reportes',
      icon: 'M4 3h12l4 4v14H4z M16 3v5h4 M8 16v-3 M12 16V9 M16 16v-5', // O el emoji/icono que utilices
      route: '/app/reportes',
      rolesPermitidos: ['Administrador', 'Gerente', 'Operador'] // Ajusta según los roles que deban verlo
    }
  ];

  ngOnInit(): void {
    this.usuarioActual = this.authService.obtenerUsuarioActual();
  }

  esPermitido(ruta: string): boolean {
    return this.authService.puedeAccederRuta(ruta);
  }

  tieneItemsVisibles(section: string): boolean {
    return this.menuItems.some(item => item.section === section && this.esPermitido(item.route));
  }
}