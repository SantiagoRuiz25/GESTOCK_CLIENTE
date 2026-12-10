import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ProgramacionMantenimientoComponent } from './programacion-mantenimiento.component';

describe('ProgramacionMantenimientoComponent', () => {
  let component: ProgramacionMantenimientoComponent;
  let fixture: ComponentFixture<ProgramacionMantenimientoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])],
      imports: [ProgramacionMantenimientoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ProgramacionMantenimientoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
