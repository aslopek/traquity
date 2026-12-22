import {AsyncPipe} from '@angular/common';
import {Component, DestroyRef, EventEmitter, inject, Signal, signal, viewChild, ViewContainerRef, WritableSignal,} from '@angular/core';
import {takeUntilDestroyed, toObservable} from '@angular/core/rxjs-interop';
import {FormControl, ReactiveFormsModule} from '@angular/forms';
import {MatButtonModule} from '@angular/material/button';
import {MatButtonToggleModule} from '@angular/material/button-toggle';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatIconModule} from '@angular/material/icon';
import {MatMenuModule} from '@angular/material/menu';
import {MatPaginator, MatPaginatorModule, PageEvent,} from '@angular/material/paginator';
import {MatSelectModule} from '@angular/material/select';
import {MatTableModule} from '@angular/material/table';
import {MatTooltipModule} from '@angular/material/tooltip';
import {LetDirective} from '@ngrx/component';
import {Store} from '@ngrx/store';
import {filter, firstValueFrom, Observable, switchMap} from 'rxjs';
import {SecurityNamePipe} from '../../../common/pipe/security-name.pipe';
import {TqCurrencyPipe} from '../../../common/pipe/tq-currency.pipe';
import {TqDatePipe} from '../../../common/pipe/tq-date.pipe';
import {TqNetValuePipe} from '../../../common/pipe/tq-net-value.pipe';
import {TqPercentPipe} from '../../../common/pipe/tq-percent.pipe';
import {TransactionTypeDisplayIconPipe} from '../../../common/pipe/transaction-type-display-icon.pipe';
import {TransactionTypeDisplayNamePipe} from '../../../common/pipe/transaction-type-display-name.pipe';
import {TransactionRead, TransactionType} from '../../../gen/api/portfolio-transaction';
import {isAiActive} from '../../../store/ai/ai.selector';
import {hideAbsoluteValues} from '../../../store/app-config/app-config.selector';
import {PortfolioActions} from '../../../store/portfolio/portfolio.actions';
import {selectedPortfolioCurrency, selectedPortfolioIds} from '../../../store/portfolio/portfolio.selector';
import {TransactionCreateComponent} from '../transaction-create/transaction-create.component';
import {TransactionDeleteComponent} from '../transaction-delete/transaction-delete.component';
import {TransactionImportComponent} from '../transaction-import/transaction-import.component';
import {TransactionPdfImportComponent} from '../transaction-pdf-import/transaction-pdf-import.component';
import {TableInputFieldComponent} from './table-input-field/table-input-field.component';
import {isValidQuantity} from '../transaction-quantity';
import {toTransactionUpdate} from '../transaction-update';
import {AppState} from '../../../store/app.state';
import {ReadableTransactionPageStore, transactionPageStore} from '../transaction-store/transaction-page.store';

@Component({
  selector: 'app-transaction-table',
  imports: [
    MatTableModule,
    SecurityNamePipe,
    TransactionTypeDisplayIconPipe,
    TransactionTypeDisplayNamePipe,
    MatIconModule,
    AsyncPipe,
    MatPaginatorModule,
    MatTooltipModule,
    MatButtonToggleModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatSelectModule,
    TqCurrencyPipe,
    TqDatePipe,
    TqPercentPipe,
    TableInputFieldComponent,
    TqNetValuePipe,
    LetDirective,
    MatMenuModule,
  ],
  templateUrl: 'transaction-table.component.html',
  styleUrls: ['transaction-table.component.scss'],
})
export class TransactionTableComponent {
  private readonly allColumnNames: readonly string[] = [
    'time',
    'type',
    'security',
    'quantity',
    'gross_value',
    'net_value',
    'tax',
    'fee',
    'edit',
    'delete',
  ] as const;
  private readonly columnNamesWithoutAbsoluteValues: readonly string[] = [
    'time',
    'type',
    'security',
    'gross_value',
    'net_value',
  ] as const;

  protected readonly TransactionType = TransactionType;
  protected readonly columnNames: WritableSignal<readonly string[]> = signal<readonly string[]>(this.columnNamesWithoutAbsoluteValues);
  protected readonly paginator: Signal<MatPaginator | undefined> = viewChild(MatPaginator);

  protected securityNameFilter: FormControl<string[] | null> = new FormControl<string[] | null>([]);

  protected hoveredTransactionId: number | null = null;

  protected updatedTransactionValues: null | {
    transactionType: TransactionType;
    quantity: number | undefined;
    grossValue: number;
    tax: number | undefined;
    fee: number | undefined;
  } = null;

  protected quantityValid: boolean = true;

  private readonly store: Store<AppState> = inject(Store);
  private readonly viewContainerRef: ViewContainerRef = inject(ViewContainerRef);
  protected readonly transactionPageStore: ReadableTransactionPageStore = inject(transactionPageStore);
  protected readonly portfolioCurrency: Signal<string> = this.store.selectSignal(selectedPortfolioCurrency);
  protected readonly hideAbsoluteValues$: Observable<boolean> = this.store.select(hideAbsoluteValues);
  protected readonly aiActive: Signal<boolean> = this.store.selectSignal(isAiActive);

  constructor(
    private readonly dialog: MatDialog,
    destroyRef: DestroyRef,
  ) {
    this.hideAbsoluteValues$
      .pipe(takeUntilDestroyed(destroyRef))
      .subscribe((hideAbsoluteValues: boolean): void => {
        this.columnNames.set(hideAbsoluteValues
          ? this.columnNamesWithoutAbsoluteValues
          : this.allColumnNames);
      });

    toObservable(this.paginator).pipe(
      filter((paginator: MatPaginator | undefined): paginator is MatPaginator => !!paginator),
      switchMap((paginator: MatPaginator): EventEmitter<PageEvent> => paginator.page),
      takeUntilDestroyed(destroyRef)
    ).subscribe((event: PageEvent): void => {
      this.transactionPageStore.loadPage(event.pageIndex);
    });
  }

  protected openCreateDialog(): void {
    this.dialog.open(TransactionCreateComponent, {
      viewContainerRef: this.viewContainerRef,
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      width: '40em',
      maxHeight: '90vh',
    });
  }

  protected openCsvImportDialog(): void {
    this.dialog.open(TransactionImportComponent, {
      viewContainerRef: this.viewContainerRef,
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      width: '60rem',
      maxHeight: '90vh',
    });
  }

  protected openPdfImportDialog(): void {
    this.dialog.open(TransactionPdfImportComponent, {
      viewContainerRef: this.viewContainerRef,
      panelClass: 'mat-app-background',
      autoFocus: false,
      disableClose: true,
      width: '60rem',
      maxHeight: '90vh',
    });
  }

  getQuantity(transaction: TransactionRead): number {
    return (
      transaction.quantitySplitAdjusted ??
      transaction.quantityOriginal
    );
  }

  getGrossValuePerShare(transaction: TransactionRead): number {
    return transaction.grossValue / this.getQuantity(transaction);
  }

  protected getNetValuePerShare(transaction: TransactionRead): number {
    return transaction.netValue / this.getQuantity(transaction);
  }

  async deleteTransaction(transaction: TransactionRead): Promise<void> {
    const dialog: MatDialogRef<TransactionDeleteComponent> = this.dialog.open(
      TransactionDeleteComponent,
      {
        height: '20%',
        width: '25%',
        minHeight: '20em',
        minWidth: '25em',
        panelClass: 'mat-app-background',
        autoFocus: false,
        disableClose: true,
      },
    );
    dialog.componentInstance.portfolioId = this.selectedPortfolioId();
    dialog.componentInstance.transaction = transaction;
    dialog.componentInstance.securityId = transaction.securityId;
    const transactionDeleted: boolean = await firstValueFrom(
      dialog.afterClosed(),
    );
    if (transactionDeleted) {
      this.transactionPageStore.loadPage(this.transactionPageStore.transactionPage().currentPage);
      this.store.dispatch(PortfolioActions.reloadPortfolios());
    }
  }

  protected toggleTransactionType(type: TransactionType): void {
    let types: TransactionType[] = this.transactionPageStore.filteredTransactionTypes();
    if (types.includes(type)) {
      types = types.filter((t: TransactionType): boolean => t !== type);
      if (type === TransactionType.DIVIDEND) {
        types = types.filter((t: TransactionType): boolean => t !== TransactionType.SPECIAL_DIVIDEND);
      }
    } else {
      types = [...types, type];
      if (type === TransactionType.DIVIDEND) {
        types = [...types, TransactionType.SPECIAL_DIVIDEND];
      }
    }
    this.transactionPageStore.setFilteredTransactionTypes(types);
  }

  protected filterSecurityNames(selection: string[]): void {
    this.transactionPageStore.setFilteredSecurityNames(selection);
  }

  protected setEditMode(transaction?: TransactionRead): void {
    if (transaction === undefined) {
      this.transactionPageStore.setEditedTransactionId(null);
      this.updatedTransactionValues = null;
      this.quantityValid = true;
    } else {
      this.transactionPageStore.setEditedTransactionId(transaction.id);
      this.updatedTransactionValues = {
        transactionType: transaction.transactionType,
        quantity: this.getQuantity(transaction),
        grossValue: transaction.grossValue,
        tax: transaction.tax,
        fee: transaction.fee,
      };
    }
  }

  protected setQuantity(quantity: number | undefined): void {
    if (this.updatedTransactionValues === null) {
      return;
    }
    this.quantityValid = isValidQuantity(quantity);
    this.updatedTransactionValues = {
      ...this.updatedTransactionValues,
      quantity,
    };
  }

  protected setGrossValue(grossValue: number | undefined): void {
    if (
      this.updatedTransactionValues === null ||
      grossValue === undefined ||
      grossValue === 0
    ) {
      return;
    }
    this.updatedTransactionValues = {
      ...this.updatedTransactionValues,
      grossValue,
    };
  }

  protected setTax(tax: number | undefined): void {
    if (this.updatedTransactionValues === null) {
      return;
    }
    this.updatedTransactionValues = {
      ...this.updatedTransactionValues,
      tax,
    };
  }

  protected setFee(fee: number | undefined): void {
    if (this.updatedTransactionValues === null) {
      return;
    }
    this.updatedTransactionValues = {
      ...this.updatedTransactionValues,
      fee,
    };
  }

  protected updateTransaction(transaction: TransactionRead): void {
    if (this.updatedTransactionValues === null) {
      return;
    }
    const quantity: number | undefined = this.updatedTransactionValues.quantity;
    if (!isValidQuantity(quantity)) {
      return;
    }
    this.transactionPageStore.updateTransaction({
      portfolioId: this.selectedPortfolioId(),
      transactionId: transaction.id,
      update: toTransactionUpdate(transaction, {...this.updatedTransactionValues, quantity})
    });
  }

  private selectedPortfolioId(): number {
    return this.store.selectSignal(selectedPortfolioIds)()[0];
  }
}
