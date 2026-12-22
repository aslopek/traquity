import {Lot, PortfolioHoldingApi} from '../../../../gen/api/portfolio-holding';
import {signalStore, withComputed, withMethods, withState} from '@ngrx/signals';
import {ReadableSignalStore, WritableSignalStore} from '../../../../common/types/signal-store.type';
import {setPortfoliosAndSecurities, SetPortfoliosAndSecuritiesFunction} from './methods/set-portfolios-and-securities';
import {setSimulationInputs} from './methods/set-simulation-inputs';
import {sharesHeld} from './computed/shares-held';
import {currentPricePerShare} from './computed/current-price-per-share';
import {saleResult, SaleResult} from './computed/sale-result';
import {lotsWithSoldFraction, LotWithSoldFraction} from './computed/lots-with-sold-fraction';
import {inject, Signal} from '@angular/core';
import {Store} from '@ngrx/store';
import {AppState} from '../../../../store/app.state';

export type SellSimulationInputs = {
  sharesToSell: number
  pricePerShare: number
  taxFreeGainsPercent: number
  taxRatePercent: number
  fee: number
  feesReduceTaxableGain: boolean
  buyTaxesReduceTaxableGain: boolean
};

export type HoldingDialogState = {
  portfolioIds: number[]
  securityIds: number[]
  lots: Lot[]
  simulationInputs: SellSimulationInputs | null
};

export type HoldingDialogComputed = {
  currentPricePerShare: Signal<number | null>
  lotsWithSoldFraction: Signal<LotWithSoldFraction[]>
  saleResult: Signal<SaleResult | null>
  sharesHeld: Signal<number>
};

export type HoldingDialogMethods = {
  setPortfoliosAndSecurities: SetPortfoliosAndSecuritiesFunction
  setSimulationInputs: (inputs: SellSimulationInputs | null) => void
};

export const initialState: HoldingDialogState = {
  portfolioIds: [],
  securityIds: [],
  lots: [],
  simulationInputs: null
};

export type ReadableHoldingDialogStore = ReadableSignalStore<HoldingDialogState, HoldingDialogComputed, HoldingDialogMethods>;

export const HoldingDialogStore = signalStore(
  withState(initialState),
  withComputed((signalStore: ReadableSignalStore<HoldingDialogState>): HoldingDialogComputed => {
    return {
      currentPricePerShare: currentPricePerShare(signalStore),
      lotsWithSoldFraction: lotsWithSoldFraction(signalStore),
      saleResult: saleResult(signalStore),
      sharesHeld: sharesHeld(signalStore)
    };
  }),
  withMethods((signalStore: WritableSignalStore<HoldingDialogState, HoldingDialogComputed>,
               portfolioHoldingApi: PortfolioHoldingApi = inject(PortfolioHoldingApi),
               globalStore: Store<AppState> = inject(Store)): HoldingDialogMethods => {
    return {
      setPortfoliosAndSecurities: setPortfoliosAndSecurities(signalStore, portfolioHoldingApi, globalStore),
      setSimulationInputs: (inputs: SellSimulationInputs | null): void => setSimulationInputs(signalStore, inputs)
    };
  })
);
