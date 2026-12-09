import { AbstractControl, ValidationErrors } from '@angular/forms';

export function longitudClave(clave: string): number { return Array.from(clave).length; }
export function requisitosClave(clave: string) {
  return [
    { texto: 'Mínimo 8 caracteres', cumple: longitudClave(clave) >= 8 },
    { texto: 'Una letra mayúscula', cumple: /\p{Lu}/u.test(clave) },
    { texto: 'Una letra minúscula', cumple: /\p{Ll}/u.test(clave) },
    { texto: 'Un número', cumple: /\p{Nd}/u.test(clave) },
    { texto: 'Un símbolo (por ejemplo: ! @ #)', cumple: /[\p{P}\p{S}]/u.test(clave) },
  ];
}
export function limiteClave(clave: string): boolean { return new TextEncoder().encode(clave).length <= 72; }
export function claveNuevaValida(clave: string): boolean {
  return limiteClave(clave) && requisitosClave(clave).every(r => r.cumple);
}
export function correoValido(valor: string): boolean {
  const correo = valor.trim();
  const partes = correo.split('@');
  if (partes.length !== 2 || correo.length > 254 || partes[0].length > 64) return false;
  const [local, dominio] = partes;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/.test(local) &&
    !local.startsWith('.') && !local.endsWith('.') && !local.includes('..') &&
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$/.test(dominio);
}
export function validarCorreo(c: AbstractControl): ValidationErrors | null {
  return correoValido(c.value ?? '') ? null : { correoFormato: true };
}
export function validarClaveNueva(c: AbstractControl): ValidationErrors | null {
  return claveNuevaValida(c.value ?? '') ? null : { requisitosClave: true };
}
export function validarClaveLogin(c: AbstractControl): ValidationErrors | null {
  return longitudClave(c.value ?? '') >= 8 && limiteClave(c.value ?? '') ? null : { longitudClave: true };
}
