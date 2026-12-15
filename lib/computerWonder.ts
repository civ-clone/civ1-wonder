import {
  CityBuildRegistry,
  instance as cityBuildRegistryInstance,
} from '@civ-clone/core-city-build/CityBuildRegistry';
import {
  CityGrowthRegistry,
  instance as cityGrowthRegistryInstance,
} from '@civ-clone/core-city-growth/CityGrowthRegistry';
import {
  CityImprovementRegistry,
  instance as cityImprovementRegistryInstance,
} from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import {
  CityRegistry,
  instance as cityRegistryInstance,
} from '@civ-clone/core-city/CityRegistry';
import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import {
  GameDifficultyRegistry,
  instance as gameDifficultyRegistryInstance,
} from '@civ-clone/core-difficulty/GameDifficultyRegistry';
import {
  PlayerGovernmentRegistry,
  instance as playerGovernmentRegistryInstance,
} from '@civ-clone/core-government/PlayerGovernmentRegistry';
import {
  PlayerRegistry,
  instance as playerRegistryInstance,
} from '@civ-clone/core-player/PlayerRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  PlayerTreasuryRegistry,
  instance as playerTreasuryRegistryInstance,
} from '@civ-clone/core-treasury/PlayerTreasuryRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  UnitRegistry,
  instance as unitRegistryInstance,
} from '@civ-clone/core-unit/UnitRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import {
  ApolloProgram,
  Colossus,
  CopernicusObservatory,
  CureForCancer,
  DarwinsVoyage,
  GreatLibrary,
  GreatWall,
  HangingGardens,
  HooverDam,
  IsaacNewtonsCollege,
  JsBachsCathedral,
  Lighthouse,
  MagellansExpedition,
  ManhattanProject,
  MichelangelosChapel,
  Oracle,
  Pyramids,
  SetiProgram,
  ShakespearesTheatre,
  UnitedNations,
  WomensSuffrage,
} from '../Wonders';
import Advance from '@civ-clone/core-science/Advance';
import { Anarchy } from '@civ-clone/civ1-government/Governments';
import Buildable from '@civ-clone/core-city-build/Buildable';
import BuildingComplete from '@civ-clone/core-city-build/Rules/BulidingComplete';
import City from '@civ-clone/core-city/City';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import { NuclearFission } from '@civ-clone/civ1-science/Advances';
import Player from '@civ-clone/core-player/Player';
import Wonder from '@civ-clone/core-wonder/Wonder';
import { everBuilt, isStanding } from './wonderHistory';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import {
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import { met } from '@civ-clone/core-requirement/Requirement';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import { IConstructor } from '@civ-clone/core-registry/Registry';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';
import { militaryPower } from '@civ-clone/core-power/lib/strength';
import { wonderCosts } from '../Rules/City/build-cost';
import { instance as rngInstance } from '@civ-clone/core-random';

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
export const WONDER_ORDER: (typeof Wonder)[] = [
  Pyramids,
  HangingGardens,
  Colossus,
  Lighthouse,
  GreatLibrary,
  Oracle,
  GreatWall,
  MagellansExpedition,
  MichelangelosChapel,
  CopernicusObservatory,
  ShakespearesTheatre,
  IsaacNewtonsCollege,
  JsBachsCathedral,
  DarwinsVoyage,
  HooverDam,
  WomensSuffrage,
  ManhattanProject,
  UnitedNations,
  ApolloProgram,
  SetiProgram,
  CureForCancer,
];

/** v474.05 keeps 128 city slots, and draws one of them (`rand_scaled(128)`). */
export const CITY_SLOTS = 128;

/** A city given a Wonder has more citizens than a hundredth of its cost in shields (`size > cost / 10`, in tens). */
export const SHIELDS_PER_CITIZEN = 100;

// What a Wonder costs, as listed.
const costOf = (WonderType: typeof Wonder): number =>
  wonderCosts.find(([Listed]): boolean => Listed === WonderType)?.[1] ??
  Infinity;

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
export const giveWonder = (
  dependencies: ComputerWonderDependencies = {}
): Wonder | null => {
  const {
      cityBuildRegistry = cityBuildRegistryInstance,
      cityGrowthRegistry = cityGrowthRegistryInstance,
      cityImprovementRegistry = cityImprovementRegistryInstance,
      cityRegistry = cityRegistryInstance,
      clientRegistry = clientRegistryInstance,
      gameDifficultyRegistry = gameDifficultyRegistryInstance,
      playerGovernmentRegistry = playerGovernmentRegistryInstance,
      playerRegistry = playerRegistryInstance,
      playerResearchRegistry = playerResearchRegistryInstance,
      playerTreasuryRegistry = playerTreasuryRegistryInstance,
      randomNumberGenerator = rngInstance,
      requirementRegistry = requirementRegistryInstance,
      ruleRegistry = ruleRegistryInstance,
      unitRegistry = unitRegistryInstance,
      wonderRegistry = wonderRegistryInstance,
    } = dependencies,
    people = playerRegistry
      .entries()
      .filter((player: Player): boolean => isHuman(player, clientRegistry));

  if (people.length === 0) {
    return null;
  }

  const level = levelOf(gameDifficultyRegistry),
    cities = cityRegistry
      .entries()
      .filter((city: City): boolean => !city.destroyed()),
    has = (player: Player, AdvanceType: typeof Advance | null): boolean =>
      AdvanceType === null ||
      playerResearchRegistry.getByPlayer(player).completed(AdvanceType),
    aPersonHas = (AdvanceType: typeof Advance | null): boolean =>
      people.some((person: Player): boolean => has(person, AdvanceType)),
    // Whether `player` knows the advances the Wonder needs, by the game's requirements as they stand: the entries the
    //  build rules are made from, which a plugin may have changed, judged as they judge them (`met`: all of an entry's
    //  targets or any one). An advance is held by the player or, for a `world` entry, by anyone but the barbarians; a
    //  Wonder stands among the player's or, for a `world` entry, has ever been built. There is no city in hand, so a
    //  `city` entry's Wonder, and any other kind of target, isn't asked about here, and counts as held.
    canBuild = (player: Player, WonderType: typeof Wonder): boolean =>
      requirementRegistry
        .for(WonderType as unknown as IConstructor, 'requires')
        .every((entry): boolean =>
          met(entry, (target): boolean => {
            if (Object.isPrototypeOf.call(Wonder, target)) {
              const TargetWonder = target as typeof Wonder;

              return entry.range === 'world'
                ? everBuilt(
                    TargetWonder,
                    wonderRegistry,
                    cityImprovementRegistry
                  )
                : entry.range === 'player'
                ? wonderRegistry
                    .getByPlayer(player)
                    .some(
                      (wonder: Wonder): boolean =>
                        wonder instanceof TargetWonder && isStanding(wonder)
                    )
                : true;
            }

            if (!Object.isPrototypeOf.call(Advance, target)) {
              return true;
            }

            const AdvanceType = target as typeof Advance;

            return entry.range === 'world'
              ? playerResearchRegistry.some(
                  (playerResearch): boolean =>
                    playerResearch.completed(AdvanceType) &&
                    !isBarbarian(playerResearch.player())
                )
              : has(player, AdvanceType);
          })
        ),
    // A player the computer plays, as the rule that keeps Wonders from their builds has it: one nobody plays yet is
    //  given nothing.
    isComputer = (player: Player): boolean =>
      clientRegistry
        .getBy('player', player)
        .some((client): boolean => client instanceof AIClient),
    aPersonBuilds = (WonderType: typeof Wonder): boolean =>
      people.some((person: Player): boolean =>
        cityRegistry
          .getByPlayer(person)
          .some(
            (city: City): boolean =>
              cityBuildRegistry.getByCity(city).building()?.item() ===
              (WonderType as unknown as typeof Buildable)
          )
      ),
    built = (WonderType: typeof Wonder): boolean =>
      everBuilt(WonderType, wonderRegistry, cityImprovementRegistry),
    power = (player: Player): number =>
      militaryPower(unitRegistry.getByPlayer(player), ruleRegistry);

  for (let attempt = 0; attempt <= level; attempt++) {
    let WonderType =
      WONDER_ORDER[Math.floor(randomNumberGenerator() * WONDER_ORDER.length)];

    if (
      level === 0 &&
      !people.some((person: Player): boolean => canBuild(person, WonderType))
    ) {
      continue;
    }

    if (level < 2 && aPersonBuilds(WonderType)) {
      WonderType = ManhattanProject;
    }

    const city: City | undefined =
      cities[Math.floor(randomNumberGenerator() * CITY_SLOTS)];

    if (city === undefined) {
      continue;
    }

    const player = city.player();

    // The barbarians hold cities but are nobody's rival for a Wonder, so they are skipped.
    if (isBarbarian(player)) {
      continue;
    }

    if (playerGovernmentRegistry.getByPlayer(player).is(Anarchy)) {
      continue;
    }

    if (WonderType === ManhattanProject && !has(player, NuclearFission)) {
      continue;
    }

    if (
      attempt === 0 &&
      has(player, NuclearFission) &&
      !aPersonHas(NuclearFission) &&
      !built(ManhattanProject)
    ) {
      WonderType = ManhattanProject;
    }

    if (
      WonderType === ManhattanProject &&
      people.some(
        (person: Player): boolean =>
          has(person, NuclearFission) && power(player) > power(person)
      )
    ) {
      continue;
    }

    if (!isComputer(player)) {
      continue;
    }

    // What it costs anyone, as listed: a computer player's own costs are scaled by the level.
    const cost = costOf(WonderType);

    if (
      built(WonderType) ||
      !(
        cityGrowthRegistry.getByCity(city).size() >
        cost / SHIELDS_PER_CITIZEN
      ) ||
      !canBuild(player, WonderType)
    ) {
      continue;
    }

    const cityBuild = cityBuildRegistry.getByCity(city),
      treasury = playerTreasuryRegistry.getByPlayerAndType(player, Gold),
      wonder = (WonderType as unknown as typeof Buildable).build(
        city,
        ruleRegistry
      ) as unknown as Wonder;

    cityBuild.progress().set(0);
    treasury.subtract(
      Math.max(0, Math.min(Math.floor(treasury.value() / 3), cost))
    );

    ruleRegistry.process(BuildingComplete, cityBuild, wonder);

    return wonder;
  }

  return null;
};

export default giveWonder;
