import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ButtonVariant, PillTone, UiButtonDirective } from './button.directive';

@Component({
  standalone: true,
  imports: [UiButtonDirective],
  template: `
    <button type="button" uiButton [variant]="variant()" [tone]="tone()" [active]="active()">
      Click
    </button>
  `,
})
class TestHostComponent {
  readonly variant = signal<ButtonVariant>('primary');
  readonly tone = signal<PillTone>('accent');
  readonly active = signal(false);
}

describe('UiButtonDirective', () => {
  it('applies variant, pill, and active classes reactively', () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();

    const btn = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    expect(btn.classList.contains('ui-btn')).toBe(true);
    expect(btn.classList.contains('ui-btn-primary')).toBe(true);

    fixture.componentInstance.variant.set('pill');
    fixture.componentInstance.tone.set('warn');
    fixture.componentInstance.active.set(true);
    fixture.detectChanges();

    expect(btn.classList.contains('ui-btn-primary')).toBe(false);
    expect(btn.classList.contains('ui-btn-pill')).toBe(true);
    expect(btn.classList.contains('ui-btn-pill-warn')).toBe(true);
  });
});
