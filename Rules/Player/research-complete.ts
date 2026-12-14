import { Requirement, Target } from '@civ-clone/core-requirement/Requirement';
import {
  Deriver,
  RequirementRegistry,
  instance as requirementRegistryInstance,
} from '@civ-clone/core-requirement/RequirementRegistry';
import { isObsolete } from '../lib/obsolete';
import { obsoletedBy } from '../../Requirements';
import { GreatLibrary } from '../../Wonders';
import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  WonderRegistry,
  instance as wonderRegistryInstance,
} from '@civ-clone/core-wonder/WonderRegistry';
import Advance from '@civ-clone/core-science/Advance';
import Complete from '@civ-clone/core-science/Rules/Complete';
import Criterion from '@civ-clone/core-rule/Criterion';
import Description from '@civ-clone/core-rule/Description';
import Effect from '@civ-clone/core-rule/Effect';
import Obsolete from '@civ-clone/core-wonder/Rules/Obsolete';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Wonder from '@civ-clone/core-wonder/Wonder';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import { notDiscoveredByAnyOtherPlayer } from '../lib/hasDiscovered';
import { isStanding } from '../../lib/wonderHistory';

// A Wonder of the type standing: not one still in `wonders` whose city is destroyed, which is lost
//  (civ-clone/web-renderer#975). A lost Wonder goes obsolete unannounced, and a lost Great Library gives no one anything.
const standingOfType =
  (WonderType: typeof Wonder) =>
  (wonder: Wonder): boolean =>
    wonder instanceof WonderType && isStanding(wonder);

/**
 * The rule `entry` is played by: the first time anyone discovers the advance that makes its Wonder obsolete, the Wonder
 * is announced `Obsolete`. A Wonder is obsoleted by one advance, for the world, so an entry naming more, or another
 * range, is refused.
 */
export const obsoleteRulesFor = (
  entry: Requirement,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance
): Complete[] => {
  if (entry.relation !== 'obsoletedBy') {
    return [];
  }

  // Obsolescence here is the world's: a Wonder stops working for everyone once anyone has the advance, which is what
  //  `isObsolete` reads. An entry saying otherwise would read one way and play another, so it is refused.
  if (entry.range !== 'world') {
    throw new TypeError(
      `'${entry.id}': a Wonder goes obsolete for the world, so its range must be 'world', not '${entry.range}'.`
    );
  }

  if (entry.targets.length !== 1) {
    throw new TypeError(
      `'${entry.id}': a Wonder is made obsolete by one advance, not ${entry.targets.length}.`
    );
  }

  const WonderType = entry.subject as typeof Wonder,
    [ObsoletingAdvance] = entry.targets as Target[] as (typeof Advance)[];

  return [
    new Complete(
      entry.id,
      new Criterion(() => wonderRegistry.some(standingOfType(WonderType))),
      new Criterion(
        (playerResearch: PlayerResearch, advance: Advance) =>
          advance instanceof ObsoletingAdvance
      ),
      // Only the first discovery makes a wonder obsolete; later ones would process `Obsolete` again.
      notDiscoveredByAnyOtherPlayer(ObsoletingAdvance, playerResearchRegistry),
      new Effect(() => {
        const [wonder] = wonderRegistry.filter(standingOfType(WonderType));

        ruleRegistry.process(Obsolete, wonder, wonder.city());
      })
    ),
  ];
};

/** What `registerRules` gives the game's `requirements` to make each obsolete entry's rule with. */
export const deriveObsoleteRules =
  (
    playerResearchRegistry: PlayerResearchRegistry,
    ruleRegistry: RuleRegistry,
    wonderRegistry: WonderRegistry
  ): Deriver =>
  (entry: Requirement): Complete[] =>
    obsoleteRulesFor(
      entry,
      playerResearchRegistry,
      ruleRegistry,
      wonderRegistry
    );

/**
 * How many other players must know an advance before the Great Library gives it to its owner: two, as in Civ1 v474.05,
 *  which checks as anyone gains an advance (civ-clone/web-renderer#1286).
 */
export const greatLibraryKnownBy: number = 2;

/** The Great Library's rule's id, which a plugin can place its own rule against (core-rule's `Before`, `After`). */
export const GREAT_LIBRARY_RULE =
  'civ1-wonder:player/research-complete/great-library';

/** The Great Library's rule: the hand-written part of what happens when research completes. */
export const greatLibraryRules = (
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  requirementRegistry: RequirementRegistry = requirementRegistryInstance
): Complete[] => [
  new Complete(
    GREAT_LIBRARY_RULE,
    new Criterion(
      (): boolean =>
        wonderRegistry.some(standingOfType(GreatLibrary)) &&
        !isObsolete(GreatLibrary, playerResearchRegistry, requirementRegistry)
    ),
    new Criterion(
      (playerResearch: PlayerResearch, completedResearch: Advance): boolean => {
        const [owningPlayer] = wonderRegistry
            .filter(standingOfType(GreatLibrary))
            .map(
              (greatLibrary: GreatLibrary): Player =>
                greatLibrary.city().player()
            ),
          owningPlayerResearch =
            playerResearchRegistry.getByPlayer(owningPlayer);

        // The Barbarians learn nothing, from the Great Library either: v474.05's `has_tech()` knows no advance of
        //  theirs (civ-clone/web-renderer#972).
        return (
          !isBarbarian(owningPlayer) &&
          !owningPlayerResearch.completed(completedResearch.sourceClass())
        );
      }
    ),
    // Only the civilizations count (v474.05 `ECONOMY.C` ~844, civilizations 1 to 7), not the Barbarians.
    new Criterion(
      (playerResearch: PlayerResearch, completedResearch: Advance): boolean =>
        playerResearchRegistry.filter(
          (playerResearch: PlayerResearch): boolean =>
            !isBarbarian(playerResearch.player()) &&
            playerResearch.completed(completedResearch.sourceClass())
        ).length >= greatLibraryKnownBy
    ),
    new Effect(
      (playerResearch: PlayerResearch, completedResearch: Advance): void => {
        const [owningPlayer] = wonderRegistry
            .filter(standingOfType(GreatLibrary))
            .map(
              (greatLibrary: GreatLibrary): Player =>
                greatLibrary.city().player()
            ),
          owningPlayerResearch =
            playerResearchRegistry.getByPlayer(owningPlayer);

        return owningPlayerResearch.addAdvance(completedResearch.sourceClass());
      }
    ),
    // What it does, for the Civilopedia (civ-clone/web-renderer#1196).
    new Description({
      type: 'shared_advances',
      subject: GreatLibrary,
      value: greatLibraryKnownBy,
    })
  ),
];

/**
 * Every rule about what happens when research completes, as `registerRules` registers them: the Great Library's, then
 * one for each of `Requirements`' obsolete entries. For a rule registry without a game's `requirements` (tests).
 */
export const getRules: (
  playerResearchRegistry?: PlayerResearchRegistry,
  ruleRegistry?: RuleRegistry,
  wonderRegistry?: WonderRegistry,
  requirementRegistry?: RequirementRegistry
) => Complete[] = (
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  wonderRegistry: WonderRegistry = wonderRegistryInstance,
  requirementRegistry: RequirementRegistry = requirementRegistryInstance
): Complete[] => [
  ...greatLibraryRules(
    playerResearchRegistry,
    ruleRegistry,
    wonderRegistry,
    requirementRegistry
  ),
  ...obsoletedBy.flatMap((entry: Requirement): Complete[] =>
    obsoleteRulesFor(
      entry,
      playerResearchRegistry,
      ruleRegistry,
      wonderRegistry
    )
  ),
];

export default getRules;
