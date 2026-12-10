const todos = ['Administrador','Supervisor','Operario','Auditor','Técnico de Mantenimiento'];
export const MODULOS = [
  {id:'panel',nombre:'Acceso al Panel',ruta:'/app/panel',roles:['Administrador','Supervisor','Auditor']},
  {id:'empresas',nombre:'Gestión de Empresas',ruta:'/app/empresas',roles:['Administrador']},
  {id:'inventario',nombre:'Control de Inventario',ruta:'/app/gestion/inventario',roles:todos},
  {id:'recepcion',nombre:'Gestión de Recepción',ruta:'/app/recepcion/recepcion-mercancias',roles:['Administrador','Supervisor','Operario']},
  {id:'historial',nombre:'Historial Logístico',ruta:'/app/recepcion/historial-logistico',roles:['Administrador','Supervisor','Auditor','Técnico de Mantenimiento']},
  {id:'auditorias',nombre:'Auditorías',ruta:'/app/gestion/auditorias',roles:['Administrador','Auditor']},
  {id:'usuarios',nombre:'Roles y Usuarios',ruta:'/app/gestion/roles-yusuarios',roles:['Administrador']},
  {id:'programacion',nombre:'Programación',ruta:'/app/programacion',roles:['Administrador','Supervisor','Técnico de Mantenimiento']},
  {id:'incidencias',nombre:'Incidencias',ruta:'/app/incidencias',roles:['Administrador','Supervisor','Operario','Técnico de Mantenimiento']},
  {id:'reportes',nombre:'Reportes',ruta:'/app/reportes',roles:['Administrador','Supervisor','Auditor']},
  {id:'configuracion',nombre:'Configuración del Sistema',ruta:'/app/configuracion',roles:todos}
];
export function normalizarRolModulo(rol:string):string {
  return rol === 'Operador' ? 'Operario' : ['Técnico Mantenimiento','TecnicoMantenimiento'].includes(rol) ? 'Técnico de Mantenimiento' : rol;
}
export function permisosDelRol(rol:string):string[] {
  return MODULOS.filter(m=>m.roles.includes(normalizarRolModulo(rol))).map(m=>m.id);
}
export function moduloDeRuta(ruta:string):string|undefined {
  const path=ruta.split(/[?#]/)[0].replace(/\/$/,'');
  if(path==='/app/registrar-empresa'||path==='/auth/registrar-empresa') return 'empresas';
  if(path==='/auth/crear-usuario'||path==='/auth/creacion-usuarios') return 'usuarios';
  return MODULOS.find(m=>path===m.ruta||path.startsWith(m.ruta+'/'))?.id;
}
export function puedeAcceder(rol:string,permisos:string[]|undefined|null,modulo:string):boolean {
  if(rol==='Administrador') return MODULOS.some(m=>m.id===modulo);
  return modulo!=='usuarios' && (permisos??permisosDelRol(rol)).includes(modulo);
}
