import {Inject, Injectable} from '@angular/core';
import {defer, from, Observable} from 'rxjs';
import {BRIDGE_HOST, BridgeHost} from './bridge-host.token';
import {
  AvailableUpdate,
  TraQuityUpdateBridge,
  UpdateDownloadOutcome,
  UpdateDownloadProgress,
  UpdateInstallation
} from './update-bridge.type';

/**
 * Wraps the `update:*` channels of the `window.traquityUpdate` `contextBridge` surface: an `available` flag plus one wrapper per channel.
 * A wrapper of a request/response channel defers the bridge call until subscription.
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

  getInstallation(): Observable<UpdateInstallation | null> {
    return defer((): Observable<UpdateInstallation | null> => from(this.requireBridge().getUpdateInstallation()));
  }

  downloadUpdate(keepJavaRuntime: boolean): Observable<UpdateDownloadOutcome> {
    return defer((): Observable<UpdateDownloadOutcome> => from(this.requireBridge().downloadUpdate(keepJavaRuntime)));
  }

  /**
   * Fire-and-forget: nothing here may depend on the app still running afterward.
   */
  restartToUpdate(): void {
    this.requireBridge().restartToUpdate();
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
