import { Component, input } from '@angular/core';
import {
  correoValido,
  longitudClave,
  limiteClave,
  requisitosClave,
} from '../data/validacion-credenciales';

@Component({
  selector: 'app-requisitos-clave',
  standalone: true,
  template: ` <div class="requisitos" aria-live="polite">
    @if (nueva()) {
      <div class="titulo">Requisitos de contraseña</div>
      @for (r of requisitosClave(clave()); track r.texto) {
        <div class="regla" [class.ok]="r.cumple">
          <span aria-hidden="true">{{ r.cumple ? '✓' : '○' }}</span> {{ r.texto }}
        </div>
      }
    } @else {
      <div
        class="regla"
        [class.ok]="longitudClave(clave()) >= 8"
        [class.falta]="clave().length > 0 && longitudClave(clave()) < 8"
      >
        {{ longitudClave(clave()) >= 8 ? '✓' : '○' }} Mínimo 8 caracteres
      </div>
    }
    <div class="contador">{{ longitudClave(clave()) }} caracteres ingresados · mínimo 8</div>
    @if (!limiteClave(clave())) {
      <div class="falta">La contraseña supera el límite de 72 bytes.</div>
    }
  </div>`,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .requisitos {
        margin-top: 8px;
        font-size: 12px;
        line-height: 1.6;
        color: var(--auth-muted, #94a3b8);
      }
      .titulo {
        font-weight: 600;
        color: var(--auth-title, #cbd5e1);
        margin-bottom: 3px;
      }
      .regla {
        display: flex;
        align-items: baseline;
        gap: 6px;
      }
      .ok {
        color: var(--auth-ok, #34d399);
      }
      .falta {
        color: var(--auth-error, #fca5a5);
      }
      .contador {
        font-size: 11px;
        color: var(--auth-muted, #94a3b8);
        margin-top: 3px;
      }
    `,
  ],
})
export class RequisitosClaveComponent {
  clave = input('');
  nueva = input(true);
  readonly longitudClave = longitudClave;
  readonly limiteClave = limiteClave;
  readonly requisitosClave = requisitosClave;
}
@Component({
  selector: 'app-validacion-correo',
  standalone: true,
  template: `@if (mostrar() && !correoValido(correo())) {
    <p class="error" aria-live="polite">
      {{
        correo().trim()
          ? 'Ingresa un correo válido (ej. usuario@dominio.com).'
          : 'El correo es obligatorio.'
      }}
    </p>
  }`,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .error {
        color: var(--auth-error, #fca5a5);
        font-size: 12px;
        line-height: 1.4;
        margin: 6px 0 0;
      }
    `,
  ],
})
export class ValidacionCorreoComponent {
  correo = input('');
  mostrar = input(false);
  readonly correoValido = correoValido;
}
