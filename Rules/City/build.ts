import { Build, IBuildCriterion } from '@civ-clone/core-city-build/Rules/Build';
import {
  Deriver,
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import {
  COMPUTER_BUILDS_NO_WONDER_RULE,
  HOOVER_DAM_PLANT_RULE_PREFIX,
} from '../../RuleIds';
import {
  ClientRegistry,
  instance as clientRegistryInstance,
} from '@civ-clone/core-client/ClientRegistry';
import { HooverDam } from '../../Wonders';
import { WONDER_ORDER } from '../../lib/computerWonder';
import {
  PlayerRegistry,
  instance as playerRegistryInstance,
} from '@civ-clone/core-player/PlayerRegistry';
import Player from '@civ-clone/core-player/Player';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import {
  CityImprovementRegistry,
  instance as cityImprovementRegistryInstance,
} from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import {
  HydroPlant,
  NuclearPlant,
  PowerPlant,
} from '@civ-clone/civ1-city-improvement/CityImprovements';
import {
  LandMassRegistry,
  instance as landMassRegistryInstance,
} from '@civ-clone/core-world/LandMassRegistry';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  Requirement,
  Target,
  met,
} from '@civ-clone/core-requirement/Requirement';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Advance from '@civ-clone/core-science/Advance';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import City from '@civ-clone/core-city/City';
import CityImprovement from '@civ-clone/core-city-improvement/CityImprovement';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { IConstructor } from '@civ-clone/core-registry/Registry';
import Wonder from '@civ-clone/core-wonder/Wonder';
import buildRequirements from '../../Requirements';
import { everBuilt, isStanding } from '../../lib/wonderHistory';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import { onWonderLandMass } from '../lib/onWonderLandMass';

/**
 * A Wonder is built once in the world, and never again, even once it is lost with its city: a state of the game, so a
 * rule written by hand. v474.05 offers a Wonder only while it has never been built (`ECONOMY.C` `find_slot` 231:
 * `if (has_tech(civ, improvements[i].prereq) && (marvel_site - 24)[i] == -1)`), and a lost one is `0x80`, not `-1`
 * (`ECONOMY.C` `vanish` 113-114). Before civ-clone/web-renderer#971 a lost Wonder could be built again.
 */
export const builtOnceRule = (
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  cityImprovementRegistry: CityImprovementRegistry = cityImprovementRegistryInstance
): Build =>
  new Build(
    'civ1-wonder:city/build/once',
    Wonder,
    new Criterion((city: City, BuildItem: IConstructor): boolean =>
      Object.isPrototypeOf.call(Wonder, BuildItem)
    ),
    new Effect(
      (city: City, WonderType: IConstructor): IBuildCriterion =>
        new Criterion(
          (): boolean =>
            !everBuilt(
              WonderType as typeof Wonder,
              wonderRegistry,
              cityImprovementRegistry
            )
        )
    )
  );

/**
 * A computer player's city isn't offered a Wonder: v474.05's never choose one to build (`ECONOMY.C` `find_slot`
 *  leaves every Wonder unranked for them), and are given theirs instead (`lib/computerWonder`). A person's city is
 *  offered them as ever, whoever chooses for it, and so is the city of a player nobody plays yet. civ-clone/web-renderer#174.
 *
 * Only Civ1's own 21, the ones the computer players are given (`WONDER_ORDER`): a Wonder a plugin adds, such as
 *  Culture's, is never given, so a computer player's city builds it as it builds any other building
 *  (civ-clone/plugin-culture#22).
 */
export const computerBuildsNoneRule = (
  clientRegistry: ClientRegistry = clientRegistryInstance,
  playerRegistry: PlayerRegistry = playerRegistryInstance
): Build =>
  new Build(
    COMPUTER_BUILDS_NO_WONDER_RULE,
    ...WONDER_ORDER,
    new Criterion((city: City, BuildItem: IConstructor): boolean =>
      WONDER_ORDER.includes(BuildItem as unknown as typeof Wonder)
    ),
    new Effect(
      (city: City): IBuildCriterion =>
        new Criterion(
          (): boolean =>
            !clientRegistry
              .getBy('player', city.player())
              .some((client): boolean => client instanceof AIClient) ||
            // With no person playing, none is given either, so the computer players build their own.
            !playerRegistry
              .entries()
              .some((player: Player): boolean =>
                isHuman(player, clientRegistry)
              )
        )
    )
  );

/**
 * The rule `entry` is played by: a city may build its subject only once each advance and Wonder it `requires` is held,
 * by the city's player or, for a `world` entry, by anyone (the Manhattan Project, for Nuclear units; an advance
 * anyone but the barbarians knows). A Wonder in a
 * `world` entry counts once it has ever been built, even if it has been lost with its city since: v474.05 offers
 * Nuclear units once the Manhattan Project has ever been built (`ECONOMY.C` `find_slot` 190:
 * `if (i == 25 && (marvel_site[17] == -1 || !has_tech(civ, 27))) continue;`), and a lost Wonder is `0x80`, not `-1`
 * (civ-clone/web-renderer#971). In a `city` or `player` entry it counts only while it stands in that city or the
 * player's, and not in a city destroyed (`isStanding`, civ-clone/web-renderer#975).
 */
export const buildRulesFor = (
  entry: Requirement,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  cityImprovementRegistry: CityImprovementRegistry = cityImprovementRegistryInstance
): Build[] => {
  if (entry.relation !== 'requires') {
    return [];
  }

  // Whose Wonder or advance counts is the entry's `range`: Civ1's Manhattan Project is anyone's (`world`), an
  //  advance the city's player's (`player`).
  const has = (city: City, target: Target): boolean => {
    if (Object.prototype.isPrototypeOf.call(Wonder, target)) {
      const isTarget = (wonder: Wonder): boolean =>
        wonder instanceof (target as typeof Wonder) && isStanding(wonder);

      return entry.range === 'world'
        ? everBuilt(
            target as typeof Wonder,
            wonderRegistry,
            cityImprovementRegistry
          )
        : entry.range === 'city'
        ? wonderRegistry.getByCity(city).some(isTarget)
        : wonderRegistry.getByPlayer(city.player()).some(isTarget);
    }

    // The barbarians' advances count for nobody, as base-wonder's `buildRulesFor` has it (civ-clone/web-renderer#1776).
    return entry.range === 'world'
      ? playerResearchRegistry.some(
          (playerResearch: PlayerResearch): boolean =>
            playerResearch.completed(target as typeof Advance) &&
            !isBarbarian(playerResearch.player())
        )
      : playerResearchRegistry
          .getByPlayer(city.player())
          .completed(target as typeof Advance);
  };

  return [
    new Build(
      entry.id,
      entry.subject,
      new Criterion(
        (city: City, BuildItem: IConstructor): boolean =>
          BuildItem === entry.subject
      ),
      new Effect(
        (city: City): IBuildCriterion =>
          new Criterion((): boolean =>
            met(entry, (target: Target): boolean => has(city, target))
          )
      )
    ),
  ];
};

/** What `registerRules` gives the game's `requirements` to make each entry's rule with. */
export const deriveBuildRules =
  (
    playerResearchRegistry: PlayerResearchRegistry,
    wonderRegistry: WonderRegistry,
    cityImprovementRegistry: CityImprovementRegistry = cityImprovementRegistryInstance
  ): Deriver =>
  (entry: Requirement): Build[] =>
    buildRulesFor(
      entry,
      playerResearchRegistry,
      wonderRegistry,
      cityImprovementRegistry
    );

/**
 * As v474.05's production menu, a city that Hoover Dam already acts as a plant for isn't offered one (OpenCivOne's
 * decompile, `Segment_1ade.cs` `F0_1ade_0421`).
 */
export const hooverDamPlantRules = (
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  landMassRegistry: LandMassRegistry = landMassRegistryInstance,
  requirementRegistry: RequirementRegistry = requirementRegistryInstance
): Build[] =>
  ([PowerPlant, HydroPlant, NuclearPlant] as (typeof CityImprovement)[]).map(
    (Plant): Build => {
      const hooverDam = onWonderLandMass(
        HooverDam,
        wonderRegistry,
        playerResearchRegistry,
        landMassRegistry,
        requirementRegistry
      );

      return new Build(
        `${HOOVER_DAM_PLANT_RULE_PREFIX}/${Plant.name}`,
        Plant,
        new Criterion(
          (city: City, BuildItem: IConstructor): boolean => BuildItem === Plant
        ),
        new Effect(
          (city: City): IBuildCriterion =>
            new Criterion((): boolean => !hooverDam.validate(city))
        )
      );
    }
  );

/**
 * Every rule about building Wonders, and what they make buildable or not, as `registerRules` registers them: built
 * once, one for each of `Requirements`' build entries, then Hoover Dam's plants. For a rule registry without a game's
 * `requirements` (tests): a game's are registered through `game.requirements`, so a plugin can change an entry and its
 * rule together.
 */
export const getRules: (
  playerResearchRegistry?: PlayerResearchRegistry,
  wonderRegistry?: WonderRegistry,
  landMassRegistry?: LandMassRegistry,
  requirementRegistry?: RequirementRegistry,
  cityImprovementRegistry?: CityImprovementRegistry,
  clientRegistry?: ClientRegistry,
  playerRegistry?: PlayerRegistry
) => Build[] = (
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  landMassRegistry: LandMassRegistry = landMassRegistryInstance,
  requirementRegistry: RequirementRegistry = requirementRegistryInstance,
  cityImprovementRegistry: CityImprovementRegistry = cityImprovementRegistryInstance,
  clientRegistry: ClientRegistry = clientRegistryInstance,
  playerRegistry: PlayerRegistry = playerRegistryInstance
): Build[] => [
  builtOnceRule(wonderRegistry, cityImprovementRegistry),
  computerBuildsNoneRule(clientRegistry, playerRegistry),
  ...buildRequirements.flatMap((entry: Requirement): Build[] =>
    buildRulesFor(
      entry,
      playerResearchRegistry,
      wonderRegistry,
      cityImprovementRegistry
    )
  ),
  ...hooverDamPlantRules(
    playerResearchRegistry,
    wonderRegistry,
    landMassRegistry,
    requirementRegistry
  ),
];

export default getRules;
