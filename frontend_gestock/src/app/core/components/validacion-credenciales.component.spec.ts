import { TestBed } from '@angular/core/testing';
import { RequisitosClaveComponent, ValidacionCorreoComponent } from './validacion-credenciales.component';
import { claveNuevaValida, correoValido } from '../data/validacion-credenciales';

describe('Validación en tiempo real', () => {
  it('aplica los cinco requisitos y el límite de bcrypt', () => {
    expect(claveNuevaValida('Clave-12')).toBe(true);
    expect(claveNuevaValida('Árbol1!a')).toBe(true);
    for (const valor of ['abc123!a','ABC123!A','Abcdefg!','Abcdef12','Ab1!abc','Abcdef1 ','Aa1!'+'x'.repeat(69)]) {
      expect(claveNuevaValida(valor)).toBe(false);
    }
    expect(correoValido('nombre+tag@dominio.co')).toBe(true);
    for (const correo of ['usuario','a@dominio','a@.com','a@@dominio.com','a..b@dominio.com','a@dominio-.com']) {
      expect(correoValido(correo)).toBe(false);
    }
  });
  it('actualiza las cinco marcas mientras se escribe', async () => {
    const f=TestBed.createComponent(RequisitosClaveComponent);
    f.componentRef.setInput('clave','abc');
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.ok').length).toBe(1);
    expect(f.nativeElement.textContent).toContain('3 caracteres');
    f.componentRef.setInput('clave','Clave-12');
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.ok').length).toBe(5);
    f.componentRef.setInput('nueva',false);
    f.componentRef.setInput('clave','abcdefgh');
    f.detectChanges();
    expect(f.nativeElement.querySelectorAll('.ok').length).toBe(1);
    expect(f.nativeElement.textContent).not.toContain('mayúscula');
  });
  it('el error del correo desaparece una vez completado el formato', () => {
    const f=TestBed.createComponent(ValidacionCorreoComponent);
    f.componentRef.setInput('mostrar',true);
    f.componentRef.setInput('correo','usuario@');
    f.detectChanges();
    expect(f.nativeElement.textContent).toContain('Ingresa un correo válido');
    f.componentRef.setInput('correo','usuario@gestock.com');
    f.detectChanges();
    expect(f.nativeElement.textContent).not.toContain('Ingresa un correo válido');
  });
});
