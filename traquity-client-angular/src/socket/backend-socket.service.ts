import {Inject, Injectable} from '@angular/core';
import {defer, filter, map, Observable, repeat, retry, share} from 'rxjs';
import {webSocket, WebSocketSubject} from 'rxjs/webSocket';
import {BackendTokenService} from '../app/startup/backend-token.service';
import {BACKEND_SOCKET_URL} from './backend-socket-url.token';
import {TraQuityMessage, traQuityMessageSchema} from './traquity-message.type';

const reconnectDelayInMilliseconds: number = 2_000;

/**
 * Receives the messages initiated by the backend.
 */
@Injectable({
  providedIn: 'root',
})
export class BackendSocketService {

  private readonly messages$: Observable<TraQuityMessage> = defer((): Observable<string> => this.connect()).pipe(
    // reconnects after the connection failed
    retry({delay: reconnectDelayInMilliseconds}),
    // reconnects after the connection was closed properly
    repeat({delay: reconnectDelayInMilliseconds}),
    map(parseMessage),
    // skips unknown messages and `ready`, which only confirms the connection
    filter((message: TraQuityMessage | null): message is TraQuityMessage => message != null),
    // all subscribers use the same connection
    share()
  );

  constructor(@Inject(BACKEND_SOCKET_URL) private readonly url: string,
              private readonly backendToken: BackendTokenService) {
  }

  /**
   * Never completes.
   *
   * @returns an Observable for streaming the messages from the backend
   */
  messages(): Observable<TraQuityMessage> {
    return this.messages$;
  }

  private connect(): Observable<string> {
    const socket: WebSocketSubject<string> = webSocket<string>({
      url: this.url,
      serializer: (message: string): string => message,
      deserializer: ({data}: MessageEvent<string>): string => data
    });

    const token: string | null = this.backendToken.get();
    if (token != null) {
      // sent as soon as the connection is open
      socket.next(token);
    }
    return socket;
  }
}

function parseMessage(text: string): TraQuityMessage | null {
  try {
    return traQuityMessageSchema.safeParse(JSON.parse(text)).data ?? null;
  } catch {
    return null;
  }
}
