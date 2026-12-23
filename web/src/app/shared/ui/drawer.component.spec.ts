import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { describe, expect, it } from 'vitest';
import { DrawerComponent } from './drawer.component';
import { APP_ICONS } from './icons';

@Component({
  standalone: true,
  imports: [DrawerComponent],
  template: `
    <app-drawer ariaLabel="Test panel" (closed)="closedCount = closedCount + 1">
      <h2 drawer-header>Heading</h2>
      <p>Content</p>
    </app-drawer>
  `,
})
class DrawerHostComponent {
  closedCount = 0;
}

describe('DrawerComponent', () => {
  it('renders a dialog and emits closed on Escape key', () => {
    TestBed.configureTestingModule({
      providers: [provideIcons(APP_ICONS)],
    });
    const fixture = TestBed.createComponent(DrawerHostComponent);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(fixture.componentInstance.closedCount).toBe(1);
  });
});
