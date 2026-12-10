import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditoriasComponent } from './auditorias';

describe('Auditorias', () => {
  let component: AuditoriasComponent;
  let fixture: ComponentFixture<AuditoriasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers:[provideHttpClient(),provideHttpClientTesting(),provideRouter([])],
      imports: [AuditoriasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditoriasComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
