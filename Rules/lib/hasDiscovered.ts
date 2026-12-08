import {
  PlayerResearchRegistry,
  instance as playerResearchRegistryInstance,
} from '@civ-clone/core-science/PlayerResearchRegistry';
import Advance from '@civ-clone/core-science/Advance';
import City from '@civ-clone/core-city/City';
import Criterion from '@civ-clone/core-rule/Criterion';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import Unit from '@civ-clone/core-unit/Unit';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';

export const discoveredByPlayer = (
  AdvanceType: typeof Advance,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance
) =>
  new Criterion((item: City | Unit): boolean =>
    playerResearchRegistry.getByPlayer(item.player()).completed(AdvanceType)
  );

// "Any player" is any civilization: v474.05 counts civilizations 1–7 only (`has_tech(0, …)` is always 0), so what the
//  Barbarians know makes nothing obsolete (civ-clone/web-renderer#1626).
export const notDiscoveredByAnyPlayer = (
  AdvanceType: typeof Advance | null,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance
) =>
  new Criterion(
    (): boolean =>
      AdvanceType === null ||
      !playerResearchRegistry.some(
        (playerResearch) =>
          !isBarbarian(playerResearch.player()) &&
          playerResearch.completed(AdvanceType)
      )
  );

// For a `Complete` rule: true only for the first player to discover `AdvanceType`, because by the time `Complete` is
//  processed the discovering player's research already includes it. This is the moment `notDiscoveredByAnyPlayer`
//  stops holding.
export const notDiscoveredByAnyOtherPlayer = (
  AdvanceType: typeof Advance,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance
) =>
  new Criterion(
    (discoveringPlayerResearch: PlayerResearch): boolean =>
      // Nor is it the Barbarians' to discover first: the first civilization to is still the first.
      !isBarbarian(discoveringPlayerResearch.player()) &&
      !playerResearchRegistry.some(
        (playerResearch) =>
          playerResearch !== discoveringPlayerResearch &&
          !isBarbarian(playerResearch.player()) &&
          playerResearch.completed(AdvanceType)
      )
  );

export const notDiscoveredByPlayer = (
  AdvanceType: typeof Advance | null,
  playerResearchRegistry: PlayerResearchRegistry = playerResearchRegistryInstance
) =>
  new Criterion(
    (item: City | Unit): boolean =>
      AdvanceType === null ||
      !playerResearchRegistry.getByPlayer(item.player()).completed(AdvanceType)
  );
