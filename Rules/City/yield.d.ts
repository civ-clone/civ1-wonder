import { PendingEffectRegistry } from '@civ-clone/core-pending-effect';
import { PlayerGovernmentRegistry } from '@civ-clone/core-government/PlayerGovernmentRegistry';
import { RequirementRegistry } from '@civ-clone/core-requirement/RequirementRegistry';
import { TileImprovementRegistry } from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { WonderRegistry } from '@civ-clone/core-wonder/WonderRegistry';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import Wonder from '@civ-clone/core-wonder/Wonder';
import Yield from '@civ-clone/core-yield/Yield';
/** The trade the Colossus adds to each square its city works that already gives trade. */
export declare const colossusTrade: number;
/**
 * The trade the Colossus adds to one square its city works (v474.05 `CityWorker.cs`
 *  `F0_1d12_6abc_GetCityResourceCount`, L4089-4093, civ-clone/web-renderer#692). Its +1 goes on the square's trade
 *  before the railroad's half, the government's steps and pollution, and only on a square that already has trade
 *  there, so this is what the rest of the square's chain makes of `base + 1` less what it makes of `base`. Under
 *  Anarchy and Despotism an Ocean's 2 goes to 3 and back to 2, so it adds nothing. The chain only ever grows with
 *  its input, so this is never negative.
 */
export declare const colossusSquareTrade: (
  tileYields: Yield[],
  government: PlayerGovernment | null,
  celebrating: boolean,
  railroad: boolean,
  polluted: boolean
) => number;
/** The happy citizen each of these adds to every city of its owner. */
export declare const happinessWonders: [typeof Wonder, number][];
export declare const getRules: (
  playerResearchRegistry?: PlayerResearchRegistry,
  wonderRegistry?: WonderRegistry,
  requirementRegistry?: RequirementRegistry,
  playerGovernmentRegistry?: PlayerGovernmentRegistry,
  tileImprovementRegistry?: TileImprovementRegistry,
  pendingEffects?: PendingEffectRegistry
) => CityYield[];
export default getRules;
