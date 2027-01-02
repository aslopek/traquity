import {InjectionToken} from '@angular/core';

/** The URL of the backend's WebSocket */
export const BACKEND_SOCKET_URL: InjectionToken<string> = new InjectionToken<string>('BACKEND_SOCKET_URL');
