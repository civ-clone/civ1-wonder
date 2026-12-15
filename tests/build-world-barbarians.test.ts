import { BronzeWorking } from '@civ-clone/civ1-science/Advances';
import AdvanceRegistry from '@civ-clone/core-science/AdvanceRegistry';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import City from '@civ-clone/core-city/City';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import { Requirement } from '@civ-clone/core-requirement/Requirement';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { Pyramids } from '../Wonders';
import { buildRulesFor } from '../Rules/City/build';
import { expect } from 'chai';

describe('a world requirement on an advance', (): void => {
  const allows = (barbarian: boolean): boolean => {
    const ruleRegistry = new RuleRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      builder = new Player(ruleRegistry),
      holder = new Player(ruleRegistry),
      research = new PlayerResearch(
        holder,
        new AdvanceRegistry(),
        ruleRegistry
      ),
      [rule] = buildRulesFor(
        new Requirement({
          id: 'test:city/build/requires-world-advance',
          subject: Pyramids as any,
          relation: 'requires',
          targets: [BronzeWorking as any],
          range: 'world',
        }),
        playerResearchRegistry
      ),
      city = { player: () => builder } as unknown as City;

    playerResearchRegistry.register(
      new PlayerResearch(builder, new AdvanceRegistry(), ruleRegistry),
      research
    );
    research.addAdvance(BronzeWorking);

    if (barbarian) {
      holder.setCivilization(new Barbarian());
    }

    return (rule.process(city, Pyramids) as any).validate(city, Pyramids);
  };

  it('is met when another player knows the advance', (): void => {
    expect(allows(false)).true;
  });

  // As base-wonder's `buildRulesFor` has it (civ-clone/web-renderer#1776).
  it('is not met when only the barbarians know it', (): void => {
    expect(allows(true)).false;
  });
});
