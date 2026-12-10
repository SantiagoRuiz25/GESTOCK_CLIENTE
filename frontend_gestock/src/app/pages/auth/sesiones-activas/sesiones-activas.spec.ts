import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SesionesActivasComponent } from './sesiones-activas';

describe('SesionesActivasComponent', () => {
  let fixture: ComponentFixture<SesionesActivasComponent>;
  let http: HttpTestingController;
  const url = '/v1/usuarios/sesiones';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SesionesActivasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SesionesActivasComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => http.verify());

  it('muestra el listado que devuelve el MID', async () => {
    http.expectOne(url).flush({ Data: [{
      id: 10, navegador: 'Chrome de prueba', es_actual: true,
      ultima_actividad: '2026-12-02T18:00:00Z', expira_en: '2026-12-03T02:00:00Z',
    }] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Esta sesión');
    expect(fixture.nativeElement.textContent).toContain('Chrome de prueba');
    expect(fixture.nativeElement.textContent).toContain('Sesiones abiertas (1)');
  });
});
