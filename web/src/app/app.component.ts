import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { Program } from './core/api/models/curriculum.model';
import { CurriculumApiService } from './core/api/services/curriculum-api.service';
import { ToastService } from './core/services/toast.service';
import { AppFooterComponent } from './layout/app-footer.component';
import { AppHeaderComponent } from './layout/app-header.component';
import { ToastContainerComponent } from './layout/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, AppHeaderComponent, AppFooterComponent, ToastContainerComponent],
  host: { class: 'block min-h-screen' },
  template: `
    <div class="flex min-h-screen flex-col">
      <app-header [programTitle]="program()?.title ?? 'Curricle'" />

      <main class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <router-outlet />
      </main>

      <app-footer [updated]="program()?.updated ?? null" />
      <app-toast-container />
    </div>
  `,
})
export class AppComponent implements OnInit {
  private readonly curriculumApi = inject(CurriculumApiService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly program = signal<Program | null>(null);

  ngOnInit(): void {
    this.curriculumApi
      .getProgram()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (prog) => this.program.set(prog),
        error: () => this.toast.error('Failed to load program metadata.'),
      });
  }
}
