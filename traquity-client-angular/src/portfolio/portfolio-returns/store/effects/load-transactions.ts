import {RxMethod, rxMethod} from '@ngrx/signals/rxjs-interop';
import {catchError, EMPTY, expand, forkJoin, map, Observable, of, pipe, reduce, switchMap, tap} from 'rxjs';
import {WritableSignalStore} from '../../../../common/types/signal-store.type';
import {PortfolioReturnsComputed, PortfolioReturnsState} from '../portfolio-returns.store';
import {PaginatedTransactionRead, SortOrder, TransactionApi, TransactionRead} from '../../../../gen/api/portfolio-transaction';
import {sortTransactions} from '../../../../common/functions/sort-transactions';
import {patchState} from '@ngrx/signals';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';
import {SecurityActions} from '../../../../store/security/security.actions';
import {RebasedPortfolioValue} from '../computed/rebased-portfolio-value.type';

export type LoadTransactionsArgs = {
  portfolioIds: number[]
  portfolioValues: RebasedPortfolioValue[]
}

function fetchPortfolioTransactions(transactionApi: TransactionApi, portfolioId: number, pageSize: number,
                                startDate: string): Observable<TransactionRead[]> {
  const firstPage: Observable<PaginatedTransactionRead> =
    transactionApi.getTransactions(portfolioId, 0, pageSize, SortOrder.ASC, undefined, startDate);

  return firstPage.pipe(
    expand((page: PaginatedTransactionRead): Observable<PaginatedTransactionRead> => {
      if (page.currentPage < page.lastPage) {
        return transactionApi.getTransactions(portfolioId, page.currentPage + 1, pageSize, SortOrder.ASC, undefined, startDate);
      } else {
        return EMPTY;
      }
    }),
    map((page: PaginatedTransactionRead): TransactionRead[] => page.items),
    reduce((accumulated: TransactionRead[], pageItems: TransactionRead[]): TransactionRead[] =>
      [...accumulated, ...pageItems], [] satisfies TransactionRead[])
  );
}

export function loadTransactions(signalStore: WritableSignalStore<PortfolioReturnsState, PortfolioReturnsComputed>,
                                 globalStore: Store<AppState>,
                                 transactionApi: TransactionApi): RxMethod<LoadTransactionsArgs> {
  const pageSize: number = 1000;
  return rxMethod<LoadTransactionsArgs>(
    pipe(
      switchMap((args: LoadTransactionsArgs): Observable<void> => {
        const {portfolioIds, portfolioValues} = args;
        if (portfolioValues.length === 0) {
          patchState(signalStore, {transactions: []});
          return EMPTY;
        }

        const minDate: string = portfolioValues[0].date;
        const portfolioTransactions$: Observable<TransactionRead[]>[] =
          portfolioIds.map((portfolioId: number): Observable<TransactionRead[]> =>
            fetchPortfolioTransactions(transactionApi, portfolioId, pageSize, minDate));
        const allTransactions$: Observable<TransactionRead[][]> =
          portfolioTransactions$.length === 0 ? of([]) : forkJoin(portfolioTransactions$);

        return allTransactions$.pipe(
          map((perPortfolio: TransactionRead[][]): TransactionRead[] => perPortfolio.flat()),
          tap((transactions: TransactionRead[]): void => {
            sortTransactions(transactions);
            transactions.reverse();
            patchState(signalStore, {transactions});

            const securityIds: Set<number> = new Set<number>();
            for (const transaction of transactions) {
              securityIds.add(transaction.securityId);
            }
            for (const securityId of securityIds) {
              globalStore.dispatch(SecurityActions.loadSecurity({securityId}));
            }
          }),
          map((): void => undefined), // typesafety: discard array so that void can be returned
          catchError((): Observable<void> => {
            patchState(signalStore, {transactions: []});
            return EMPTY;
          })
        );
      })
    )
  )
}
