import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RecepcionMercanciasComponent } from './recepcion-mercancias';

describe('RecepcionMercanciasComponent', () => {
  let component: RecepcionMercanciasComponent;
  let fixture: ComponentFixture<RecepcionMercanciasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecepcionMercanciasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecepcionMercanciasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/v1/recepcion/movimientos').flush({Data: []});
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
