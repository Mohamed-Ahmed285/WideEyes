import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IncomePage } from './income-page';

describe('IncomePage', () => {
  let component: IncomePage;
  let fixture: ComponentFixture<IncomePage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IncomePage],
    }).compileComponents();

    fixture = TestBed.createComponent(IncomePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
