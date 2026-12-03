import { moduloDeRuta, permisosDelRol, puedeAcceder } from './permisos-modulos';

describe('Permisos de módulos', () => {
  it('conserva accesos por defecto y normaliza roles heredados', () => {
    expect(permisosDelRol('Operador')).toEqual(permisosDelRol('Operario'));
    expect(puedeAcceder('Auditor',undefined,'inventario')).toBe(true);
    expect(puedeAcceder('Auditor',undefined,'empresas')).toBe(false);
  });
  it('aplica permisos personalizados incluso cuando están vacíos', () => {
    expect(puedeAcceder('Operario',['empresas'],'empresas')).toBe(true);
    expect(puedeAcceder('Operario',['empresas'],'inventario')).toBe(false);
    expect(puedeAcceder('Operario',[],'inventario')).toBe(false);
  });
  it('reserva usuarios para administradores', () => {
    expect(puedeAcceder('Operario',['usuarios'],'usuarios')).toBe(false);
    expect(puedeAcceder('Administrador',[],'usuarios')).toBe(true);
  });
  it('protege urls directas y rutas hijas', () => {
    expect(moduloDeRuta('/app/gestion/inventario/bodegas')).toBe('inventario');
    expect(moduloDeRuta('/app/registrar-empresa?x=1')).toBe('empresas');
    expect(moduloDeRuta('/auth/crear-usuario')).toBe('usuarios');
  });
});
