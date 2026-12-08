import { CityBuildRegistry } from '@civ-clone/core-city-build/CityBuildRegistry';
import { CityGrowthRegistry } from '@civ-clone/core-city-growth/CityGrowthRegistry';
import { CityImprovementRegistry } from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import { CityRegistry } from '@civ-clone/core-city/CityRegistry';
import { ClientRegistry } from '@civ-clone/core-client/ClientRegistry';
import { GameDifficultyRegistry } from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import { PlayerGovernmentRegistry } from '@civ-clone/core-government/PlayerGovernmentRegistry';
import { PlayerRegistry } from '@civ-clone/core-player/PlayerRegistry';
import { PlayerResearchRegistry } from '@civ-clone/core-science/PlayerResearchRegistry';
import { PlayerTreasuryRegistry } from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { UnitRegistry } from '@civ-clone/core-unit/UnitRegistry';
import { WonderRegistry } from '@civ-clone/core-wonder/WonderRegistry';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { RequirementRegistry } from '@civ-clone/core-requirement/RequirementRegistry';
export interface ComputerWonderDependencies {
  cityBuildRegistry?: CityBuildRegistry;
  cityGrowthRegistry?: CityGrowthRegistry;
  cityImprovementRegistry?: CityImprovementRegistry;
  cityRegistry?: CityRegistry;
  clientRegistry?: ClientRegistry;
  gameDifficultyRegistry?: GameDifficultyRegistry;
  playerGovernmentRegistry?: PlayerGovernmentRegistry;
  playerRegistry?: PlayerRegistry;
  playerResearchRegistry?: PlayerResearchRegistry;
  playerTreasuryRegistry?: PlayerTreasuryRegistry;
  requirementRegistry?: RequirementRegistry;
  randomNumberGenerator?: () => number;
  ruleRegistry?: RuleRegistry;
  unitRegistry?: UnitRegistry;
  wonderRegistry?: WonderRegistry;
}
/** The Wonders in v474.05's order, 1 to 21 (`rand_scaled(21) + 1`): the Manhattan Project is the 17th. */
export declare const WONDER_ORDER: (typeof Wonder)[];
/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
export declare const CITY_SLOTS = 128;
/** A city given a Wonder has more citizens than a hundredth of its cost in shields (`size > cost / 10`, in tens). */
export declare const SHIELDS_PER_CITIZEN = 100;
/**
 * What v474.05 does once every player has moved (civd `TURN.C` `ai_event`): one try for each level from 0 up to the
 *  game's, so one on Chieftain and five on Emperor, each drawing a Wonder and one of 128 city slots, and stopping at
 *  the first that gives a computer player's city its Wonder.
 *
 * - On Chieftain, a Wonder the people can't build yet is passed over. (v474.05 reads the advance from the wrong table,
 *   the city improvements'; the Wonder's own is meant.)
 * - On Chieftain and Warlord, a Wonder a person's city is building becomes the Manhattan Project instead.
 * - An empty slot, a person's city, or one whose player is in Anarchy, is passed over.
 * - The Manhattan Project goes only to a player with Nuclear Fission; on the first try it takes the draw's place when
 *   that player has Nuclear Fission, no person does, and it has never been built; and it is passed over when a person
 *   has Nuclear Fission and the city's player is the stronger.
 * - The city gets the Wonder if it has never been built, the city has more citizens than a hundredth of its cost, and
 *   its player has the advance. Its shields are spent, and its player pays a third of its gold, at most the Wonder's
 *   cost.
 *
 * The Wonder is completed as a city's own would be (`BuildingComplete`), so it is announced, and a city building it
 *  has to choose again. With no person playing there is nobody to be measured against, and nothing is given.
 * For Darwin's Voyage v474.05 then makes two calls civd names `reduce_attitude` (`TURN.C` 659–660): that is its
 *  free-advance function (`ECONOMY.C` 543), the same two calls a city's own Darwin's Voyage makes (`CITYMGT.C`
 *  761–762), so `BuildingComplete` gives them here too (civ-clone/web-renderer#1690).
 * civ-clone/web-renderer#174.
 */
export declare const giveWonder: (
  dependencies?: ComputerWonderDependencies
) => Wonder | null;
export default giveWonder;
