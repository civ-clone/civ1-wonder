import {
  ComputerWonderDependencies,
  giveWonder,
} from '../../lib/computerWonder';
import { COMPUTER_WONDER_RULE } from '../../RuleIds';
import Effect from '@civ-clone/core-rule/Effect';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';

// Once every player has moved, a computer player's city may be given a Wonder (`lib/computerWonder`).
export const getRules = (
  dependencies: ComputerWonderDependencies = {}
): Start[] => [
  new Start(
    COMPUTER_WONDER_RULE,
    new Effect((): void => {
      giveWonder(dependencies);
    })
  ),
];

export default getRules;
