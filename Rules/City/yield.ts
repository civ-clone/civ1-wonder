import {
  DESPOTISM_PENALTY,
  TRADE_BONUS,
  governmentTileYield,
} from '@civ-clone/civ1-world/lib/governmentTileYield';
import {
  PendingEffectRegistry,
  instance as pendingEffectRegistryInstance,
} from '@civ-clone/core-pending-effect';
import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import { Pollution, Railroad } from '@civ-clone/civ1-world/TileImprovements';
import { RAILROAD_BONUS } from '@civ-clone/civ1-world/Rules/Tile/yield-modifier';
import {
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import {
  TileImprovementRegistry,
  instance as tileImprovementRegistryInstance,
} from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import { Colossus, CureForCancer, HangingGardens } from '../../Wonders';
import { Happiness, Trade } from '@civ-clone/civ1-city/Yields';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import { cityHasWonder, playerHasWonder } from '../lib/hasWonder';
import City from '@civ-clone/core-city/City';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import Description from '@civ-clone/core-rule/Description';
import Effect from '@civ-clone/core-rule/Effect';
import Priority from '@civ-clone/core-rule/Priority';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import Wonder from '@civ-clone/core-wonder/Wonder';
import Yield, { YieldValue } from '@civ-clone/core-yield/Yield';
import { leaderCelebration } from '@civ-clone/civ1-city-happiness/lib/cityStatus';

/** The trade the Colossus adds to each square its city works that already gives trade. */
export const colossusTrade: number = 1;

// The providers of what the railroad, the government and pollution added to a square's trade, after the point where
//  the Colossus adds its own.
const afterColossus = [
  Railroad.name,
  DESPOTISM_PENALTY,
  TRADE_BONUS,
  Pollution.name,
];

/**
 * The trade the Colossus adds to one square its city works (v474.05 `CityWorker.cs`
 *  `F0_1d12_6abc_GetCityResourceCount`, L4089-4093, civ-clone/web-renderer#692). Its +1 goes on the square's trade
 *  before the railroad's half, the government's steps and pollution, and only on a square that already has trade
 *  there, so this is what the rest of the square's chain makes of `base + 1` less what it makes of `base`. Under
 *  Anarchy and Despotism an Ocean's 2 goes to 3 and back to 2, so it adds nothing. The chain only ever grows with
 *  its input, so this is never negative.
 */
export const colossusSquareTrade = (
  tileYields: Yield[],
  government: PlayerGovernment | null,
  celebrating: boolean,
  railroad: boolean,
  polluted: boolean
): number => {
  const base = tileYields
    .filter((tileYield: Yield): boolean => tileYield instanceof Trade)
    .flatMap((tileYield: Yield): YieldValue[] => tileYield.values())
    .filter(
      ([, provider]: YieldValue): boolean => !afterColossus.includes(provider)
    )
    .reduce((total: number, [value]: YieldValue): number => total + value, 0);

  if (base <= 0) {
    return 0;
  }

  const chain = (value: number): number => {
    const railroaded = railroad
        ? value + Math.floor(value * RAILROAD_BONUS)
        : value,
      governed = governmentTileYield(
        Trade,
        railroaded,
        government,
        celebrating
      );

    return polluted ? Math.ceil(governed / 2) : governed;
  };

  return chain(base + colossusTrade) - chain(base);
};

/** The happy citizen each of these adds to every city of its owner. */
export const happinessWonders: [typeof Wonder, number][] = [
  [HangingGardens, 1],
  [CureForCancer, 1],
];

export const getRules: (
  playerResearchRegistry?: PlayerResearchRegistry,
  wonderRegistry?: WonderRegistry,
  requirementRegistry?: RequirementRegistry,
  playerGovernmentRegistry?: PlayerGovernmentRegistry,
  tileImprovementRegistry?: TileImprovementRegistry,
  pendingEffects?: PendingEffectRegistry
) => CityYield[] = (
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  requirementRegistry: RequirementRegistry = requirementRegistryInstance,
  playerGovernmentRegistry: PlayerGovernmentRegistry = playerGovernmentRegistryInstance,
  tileImprovementRegistry: TileImprovementRegistry = tileImprovementRegistryInstance,
  pendingEffects: PendingEffectRegistry = pendingEffectRegistryInstance
): CityYield[] => [
  // Worked out per square, as tile yields are kept per player and not per city (as celebration is, in
  //  civ1-city-happiness, civ-clone/web-renderer#401). Beside celebration: after the worked squares, and before trade
  //  routes and corruption, which count it. Celebration adds what the square's chain makes of its base less what the
  //  square yields now, and this adds the Colossus' part on top, so the two can run in either order.
  new CityYield(
    new Priority(1),
    cityHasWonder(
      Colossus,
      wonderRegistry,
      playerResearchRegistry,
      requirementRegistry
    ),
    new Effect((city: City): Yield => {
      let government: PlayerGovernment | null = null;

      try {
        government = playerGovernmentRegistry.getByPlayer(city.player());
      } catch (e) {
        // A player with no government yet, as civ1-world's tile rules allow for.
        if (
          !(e instanceof TypeError) ||
          !e.message.match(/Wrong number of PlayerGovernments/)
        ) {
          throw e;
        }
      }

      const celebrating = leaderCelebration(city, pendingEffects) !== null;

      return new Trade(
        city
          .tilesWorked()
          .entries()
          .reduce((total: number, tile): number => {
            const improvements = tileImprovementRegistry.getByTile(tile),
              has = (Improvement: typeof TileImprovement): boolean =>
                improvements.some(
                  (improvement: TileImprovement): boolean =>
                    improvement instanceof Improvement
                );

            return (
              total +
              colossusSquareTrade(
                tile.yields(city.player()),
                government,
                celebrating,
                has(Railroad),
                has(Pollution)
              )
            );
          }, 0),
        Colossus.name
      );
    }),
    // What it does, for the Civilopedia (civ-clone/web-renderer#1196).
    new Description({
      type: 'tile_yield',
      subject: Colossus,
      yield: Trade,
      value: colossusTrade,
      on: 'producing',
    })
  ),

  ...happinessWonders.map(
    ([WonderType, happiness]) =>
      new CityYield(
        playerHasWonder(
          WonderType,
          wonderRegistry,
          playerResearchRegistry,
          requirementRegistry
        ),
        new Effect((): Yield => new Happiness(happiness, WonderType.name)),
        new Description({
          type: 'happy',
          subject: WonderType,
          value: happiness,
          scope: 'player',
        })
      )
  ),
];

export default getRules;
