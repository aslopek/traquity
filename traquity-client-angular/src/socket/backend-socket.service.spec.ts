import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {webSocket, WebSocketSubject, WebSocketSubjectConfig} from 'rxjs/webSocket';
import {BackendTokenService} from '../app/startup/backend-token.service';
import {BackendSocketService} from './backend-socket.service';
import {TraQuityMessage} from './traquity-message.type';

jest.mock('rxjs/webSocket', () => ({
  webSocket: jest.fn()
}));

type OpenSocket = (config: WebSocketSubjectConfig<string>) => WebSocketSubject<string>;

describe('BackendSocketService', (): void => {
  let scheduler: TestScheduler;
  let token: string | null;
  let textMarbles: string;
  let textValues: Record<string, string>;
  let send: jest.Mock<(message: string) => void>;
  let webSocketMock: jest.Mock<OpenSocket>;
  let service: BackendSocketService;

  function run(assertion: (helpers: RunHelpers) => void): void {
    scheduler.run((helpers: RunHelpers): void => {
      webSocketMock.mockImplementation((): WebSocketSubject<string> =>
        Object.assign(helpers.cold(textMarbles, textValues), {next: send}) as unknown as WebSocketSubject<string>);
      assertion(helpers);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    token = 'token';
    textMarbles = '-r--q-';
    // marble alphabet of the texts the socket receives
    textValues = {
      r: '{"subject":"ready"}',
      q: '{"subject":"registration-request"}'
    };

    send = jest.fn<(message: string) => void>();
    webSocketMock = webSocket as unknown as jest.Mock<OpenSocket>;
    webSocketMock.mockReset();

    const backendToken: Pick<BackendTokenService, 'get'> = {get: (): string | null => token};
    service = new BackendSocketService('wss://127.0.0.1:1/socket', backendToken as BackendTokenService);
  });

  it('sends the token to the URL and returns the messages', (): void => {
    run(({expectObservable}: RunHelpers): void => {
      expectObservable(service.messages()).toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
    });

    expect(webSocketMock).toHaveBeenCalledTimes(1);
    expect(webSocketMock).toHaveBeenCalledWith({
      url: 'wss://127.0.0.1:1/socket',
      serializer: expect.any(Function),
      deserializer: expect.any(Function)
    });
    expect(send.mock.calls).toEqual([['token']]);
  });

  it('sends nothing without a token', (): void => {
    token = null;

    run(({expectObservable}: RunHelpers): void => {
      expectObservable(service.messages()).toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
    });

    expect(webSocketMock).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();
  });

  it('opens no connection before the subscription', (): void => {
    service.messages();

    expect(webSocketMock).not.toHaveBeenCalled();
  });

  it('shares one connection among all subscribers', (): void => {
    run(({expectObservable}: RunHelpers): void => {
      // the first subscriber opens the connection at 0 ms, a connection delivers its message 4 ms after it was opened
      expectObservable(service.messages()).toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
      // the second subscriber joins at 2 ms and gets the message at 4 ms as well, a separate connection would deliver it at 6 ms
      expectObservable(service.messages(), '--^').toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
    });

    // two subscribers, but only one connection was opened
    expect(webSocketMock).toHaveBeenCalledTimes(1);
  });

  it('closes the connection with the last subscriber and opens a new one for the next', (): void => {
    run(({cold, expectObservable, expectSubscriptions}: RunHelpers): void => {
      // every connection plays these marbles from its own start, `subscriptions` records when each one was opened and closed
      const socket: ReturnType<typeof cold> = cold('-r--q-', textValues);
      webSocketMock.mockReturnValue(Object.assign(socket, {next: send}) as unknown as WebSocketSubject<string>);

      // the only subscriber leaves at 5 ms
      expectObservable(service.messages(), '^----!').toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
      // the next one joins at 7 ms and opens a new connection, which delivers a message of its own 4 ms later, at 11 ms
      expectObservable(service.messages(), '-------^----!').toBe('-----------m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
      // the first connection was open from 0 to 5 ms, the second one from 7 to 12 ms: exactly as long as there was a subscriber
      expectSubscriptions(socket.subscriptions).toBe(['^----!', '-------^----!']);
    });

    expect(webSocketMock).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['failed', '-q#'],
    ['closed', '-q|']
  ])('connects again with the current token two seconds after a %s connection', (_end: string, marbles: string): void => {
    textMarbles = marbles;
    send.mockImplementation((): void => {
      token = 'other token'; // change the token for the next call
    });

    run(({expectObservable}: RunHelpers): void => {
      // without the unsubscription, it would connect again forever
      expectObservable(service.messages(), '3s !').toBe('-m 2s -m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
    });

    expect(webSocketMock).toHaveBeenCalledTimes(2);
    expect(send.mock.calls).toEqual([
      ['token'],
      ['other token']
    ]);
  });

  it.each([
    ['that only confirms the connection', '{"subject":"ready"}'],
    ['of an unknown subject', '{"subject":"unknown"}'],
    ['without a subject', '{}'],
    ['that is no JSON', 'ready']
  ])('skips a message %s', (_description: string, text: string): void => {
    textMarbles = '-x--q-';
    textValues['x'] = text;

    run(({expectObservable}: RunHelpers): void => {
      expectObservable(service.messages()).toBe('----m', {
        m: {subject: 'registration-request'} satisfies TraQuityMessage
      });
    });

    expect(webSocketMock).toHaveBeenCalledTimes(1);
  });

  it('exchanges messages as plain text', (): void => {
    run(({expectObservable}: RunHelpers): void => {
      expectObservable(service.messages(), '^!').toBe('');
    });

    const config: WebSocketSubjectConfig<string> = webSocketMock.mock.calls[0][0];
    expect(config.serializer?.('a "message"')).toBe('a "message"');
    expect(config.deserializer?.({data: 'a "message"'} as MessageEvent<string>)).toBe('a "message"');
  });
});
