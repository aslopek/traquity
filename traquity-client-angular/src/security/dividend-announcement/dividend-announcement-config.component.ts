import {
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  InputSignal,
  linkedSignal,
  output,
  OutputEmitterRef,
  Signal,
  untracked,
  WritableSignal,
} from '@angular/core';
import {Store} from '@ngrx/store';
import {AppState} from '../../store/app.state';
import {getAllDataSources} from '../../store/dividend-announcement/dividend-announcement.selector';
import {DividendAnnouncementConfigCreate, DividendAnnouncementDataSourceRead} from '../../gen/api/notification/dividend-announcement';
import {
  DividendAnnouncementConfigParams,
  readableDividendAnnouncementConfigStore,
  ReadableDividendAnnouncementConfigStore,
} from './store/dividend-announcement-config-store';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';
import {disabled, FieldTree, form, FormField, SchemaPathTree,} from '@angular/forms/signals';
import {MatFormField, MatHint, MatInput, MatLabel} from '@angular/material/input';
import {MatOption, MatSelect} from '@angular/material/select';
import {MatSlideToggle} from '@angular/material/slide-toggle';
import {MatIcon} from '@angular/material/icon';

export type DividendAnnouncementConfigChangedEvent = DividendAnnouncementConfigCreate & { version: number | null };

@Component({
  selector: 'app-dividend-announcement-config',
  imports: [
    MatFormField,
    MatLabel,
    MatHint,
    MatSelect,
    FormField,
    MatOption,
    MatInput,
    MatSlideToggle,
    MatIcon,
  ],
  providers: [readableDividendAnnouncementConfigStore],
  templateUrl: './dividend-announcement-config.component.html',
  styleUrl: './dividend-announcement-config.component.scss',
})
export class DividendAnnouncementConfigComponent {
  readonly securityId: InputSignal<number | undefined> = input<number>();
  readonly isin: InputSignal<string | undefined> = input<string>();
  readonly configChanged: OutputEmitterRef<DividendAnnouncementConfigChangedEvent | null> =
    output<DividendAnnouncementConfigChangedEvent>();
  protected readonly dataSources: Signal<DividendAnnouncementDataSourceRead[]>;
  protected readonly dividendAnnouncementConfigStore: ReadableDividendAnnouncementConfigStore =
    inject(readableDividendAnnouncementConfigStore);
  protected readonly formModel: WritableSignal<DividendAnnouncementConfigParams>;
  protected readonly dividendAnnouncementConfigForm: FieldTree<DividendAnnouncementConfigParams>;

  constructor(store: Store<AppState>, destroyRef: DestroyRef) {
    this.dataSources = store.selectSignal(getAllDataSources);

    toObservable(this.securityId)
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((securityId: number | undefined): void => {
        if (securityId !== undefined) {
          this.dividendAnnouncementConfigStore.loadDividendAnnouncementConfig(
            securityId,
          );
        } else if (this.dataSources().length > 0) {
          this.dividendAnnouncementConfigStore.setNewConfigValues({
            dataSourceId: this.dataSources()[0].id,
            externalSecurityId: '',
            isActive: true
          });
          // A new security has no stored config to fall back on, so its preselected one counts as a change
          if (this.dividendAnnouncementConfigStore.newConfigValuesValid()) {
            this.configChanged.emit(this.configChangedEvent(this.dividendAnnouncementConfigStore.newConfigValues()));
          }
        }
      });

    this.formModel = linkedSignal<DividendAnnouncementConfigParams>(
      (): DividendAnnouncementConfigParams => this.dividendAnnouncementConfigStore.newConfigValues());

    this.dividendAnnouncementConfigForm = form(
      this.formModel,
      (path: SchemaPathTree<DividendAnnouncementConfigParams>) => {
        disabled(path.dataSourceId, {when: () => this.dataSources().length <= 1});
      },
    );

    effect((): void => {
      if (this.dividendAnnouncementConfigStore.isinKeyed() && this.formModel().externalSecurityId !== '') {
        this.formModel.update((model: DividendAnnouncementConfigParams): DividendAnnouncementConfigParams =>
          ({...model, externalSecurityId: ''}));
      }
    });

    effect((): void => {
      const formValues: DividendAnnouncementConfigParams = this.formModel();
      untracked((): void => {
        // The form holds the stored values themselves until the user changes one
        if (formValues === this.dividendAnnouncementConfigStore.newConfigValues()) {
          return;
        }
        this.dividendAnnouncementConfigStore.setNewConfigValues(formValues);
        this.configChanged.emit(this.dividendAnnouncementConfigStore.newConfigValuesValid() ? this.configChangedEvent(formValues) : null);
      });
    });
  }

  private configChangedEvent(newConfigValues: DividendAnnouncementConfigParams): DividendAnnouncementConfigChangedEvent {
    return {
      ...newConfigValues,
      externalSecurityId: this.dividendAnnouncementConfigStore.isinKeyed() ? undefined : newConfigValues.externalSecurityId,
      version: this.dividendAnnouncementConfigStore.existingConfig()?.version ?? null,
    };
  }
}
