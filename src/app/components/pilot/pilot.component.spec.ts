import { ComponentFixture, TestBed } from '@angular/core/testing';
import {PilotComponent} from './pilot.component';

describe('PilotComponent', () => {
  let component: PilotComponent;
  let fixture: ComponentFixture<PilotComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PilotComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(PilotComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
