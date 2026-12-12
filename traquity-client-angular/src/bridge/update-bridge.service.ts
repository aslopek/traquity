import {Inject, Injectable} from '@angular/core';
import {defer, from, Observable} from 'rxjs';
import {BRIDGE_HOST, BridgeHost} from './bridge-host.token';
import {
  AvailableUpdate,
  TraQuityUpdateBridge,
  UpdateDownloadOutcome,
  UpdateDownloadProgress,
  UpdateFolderOutcome
} from './update-bridge.type';

/**
 * Wraps the `update:*` channels of the `window.traquityUpdate` `contextBridge` surface: an `available` flag plus one wrapper per channel,
 * each deferring the bridge call until subscription.
 */
@Injectable({providedIn: 'root'})
export class UpdateBridgeService {

  private readonly bridge: TraQuityUpdateBridge | null;

  constructor(@Inject(BRIDGE_HOST) bridgeHost: BridgeHost) {
    this.bridge = bridgeHost.traquityUpdate ?? null;
  }

  get available(): boolean {
    return this.bridge != null;
  }

  getAvailableUpdate(): Observable<AvailableUpdate | null> {
    return defer((): Observable<AvailableUpdate | null> => from(this.requireBridge().getAvailableUpdate()));
  }

  pickDownloadFolder(): Observable<UpdateFolderOutcome> {
    return defer((): Observable<UpdateFolderOutcome> => from(this.requireBridge().pickDownloadFolder()));
  }

  downloadUpdate(): Observable<UpdateDownloadOutcome> {
    return defer((): Observable<UpdateDownloadOutcome> => from(this.requireBridge().downloadUpdate()));
  }

  showDownloadInFolder(): Observable<void> {
    return defer((): Observable<void> => from(this.requireBridge().showDownloadInFolder()));
  }

  /**
   * A fresh subscription registers its own listener on the bridge and unregisters it on unsubscribe - two concurrent subscribers do not
   * share one registration.
   */
  readonly downloadProgress$: Observable<UpdateDownloadProgress> = new Observable<UpdateDownloadProgress>((subscriber) => {
    return this.requireBridge().onUpdateDownloadProgress((progress: UpdateDownloadProgress): void => subscriber.next(progress));
  });

  private requireBridge(): TraQuityUpdateBridge {
    if (this.bridge == null) {
      throw new Error('The traquity bridge is not available');
    }
    return this.bridge;
  }
}
