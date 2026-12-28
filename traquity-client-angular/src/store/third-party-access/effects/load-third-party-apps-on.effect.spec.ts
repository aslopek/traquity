import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import {Actions} from '@ngrx/effects';
import {Action} from '@ngrx/store';
import {Observable} from 'rxjs';
import {RunHelpers, TestScheduler} from 'rxjs/testing';
import {ThirdPartyAppRead} from '../../../gen/api/third-party-access';
import {thirdPartyAppReadFactory} from '../../../testing/third-party-app-read.factory';
import {AppActions} from '../../app.actions';
import {ThirdPartyAccessActions} from '../third-party-access.actions';
import {loadThirdPartyAppsOn, LoadThirdPartyAppsOnEffectArgs} from './load-third-party-apps-on.effect';

type GetThirdPartyApps = () => Observable<ThirdPartyAppRead[]>;
type MockedApi = LoadThirdPartyAppsOnEffectArgs['thirdPartyAccessApi'];

describe('loadThirdPartyAppsOn', (): void => {
  let scheduler: TestScheduler;
  let actionValues: Record<string, Action>;
  let actionMarbles: string;
  let responseMarbles: string;
  let getThirdPartyApps: jest.Mock<GetThirdPartyApps>;
  let effectArgs: Omit<LoadThirdPartyAppsOnEffectArgs, 'actions$'>;

  function expectEffect(expectedMarbles: string, expectedValues?: Record<string, Action>): void {
    scheduler.run(({cold, hot, expectObservable}: RunHelpers): void => {
      getThirdPartyApps.mockReturnValue(cold(responseMarbles, {v: [thirdPartyAppReadFactory({id: 1})]}));
      const actions$: Actions = new Actions(hot<Action>(actionMarbles, actionValues));
      expectObservable(loadThirdPartyAppsOn({actions$, ...effectArgs})).toBe(expectedMarbles, expectedValues);
    });
  }

  beforeEach((): void => {
    scheduler = new TestScheduler((actual: unknown, expected: unknown): void => {
      expect(actual).toEqual(expected);
    });

    actionMarbles = '-i';
    responseMarbles = '--(v|)';

    // marble alphabet of the action stream: `i` initializes the app, `d` reports a decided registration request
    actionValues = {
      i: AppActions.initialize(),
      d: ThirdPartyAccessActions.registrationRequestDecided({requestId: 7})
    };

    getThirdPartyApps = jest.fn<GetThirdPartyApps>();
    effectArgs = {
      thirdPartyAccessApi: {getThirdPartyApps: getThirdPartyApps as unknown as MockedApi['getThirdPartyApps']}
    };
  });

  it('loads the third-party apps', (): void => {
    expectEffect('---l', {
      l: ThirdPartyAccessActions.loadThirdPartyAppsDone({thirdPartyApps: [thirdPartyAppReadFactory({id: 1})]})
    });

    expect(getThirdPartyApps.mock.calls).toEqual([[]]);
  });

  it('loads the third-party apps again after a decided registration request', (): void => {
    actionMarbles = '-i----d';

    expectEffect('---l----l', {
      l: ThirdPartyAccessActions.loadThirdPartyAppsDone({thirdPartyApps: [thirdPartyAppReadFactory({id: 1})]})
    });

    expect(getThirdPartyApps.mock.calls).toEqual([[], []]);
  });

  it('emits nothing for a failed request and loads again afterwards', (): void => {
    actionMarbles = '-i----d';
    responseMarbles = '--#';

    expectEffect('');

    expect(getThirdPartyApps.mock.calls).toEqual([[], []]);
  });
});
