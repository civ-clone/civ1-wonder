// Must come first: what makes a Wonder obsolete is read from the game's requirements.
import './lib/requirements';

import AdvanceRegistry from '@civ-clone/core-science/AdvanceRegistry';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import {
  Alphabet,
  Electricity,
  University,
} from '@civ-clone/civ1-science/Advances';
import { Colossus, GreatLibrary } from '../Wonders';
import Effect from '@civ-clone/core-rule/Effect';
import Obsolete from '@civ-clone/core-wonder/Rules/Obsolete';
import Player from '@civ-clone/core-player/Player';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import WonderRegistry from '@civ-clone/core-wonder/WonderRegistry';
import { expect } from 'chai';
import researchComplete from '../Rules/Player/research-complete';
import setUpCity from '@civ-clone/civ1-city/tests/lib/setUpCity';

describe('Player.research-complete', (): void => {
  it('should grant a technology to the Player that owns the GreatLibrary when at least two other players have discovered it', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [player1Research, player2Research, player3Research, player4Research] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({
        player: player1Research.player(),
        ruleRegistry,
      });

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry)
    );

    playerResearchRegistry.register(
      player1Research,
      player2Research,
      player3Research,
      player4Research
    );

    wonderRegistry.register(new GreatLibrary(city, ruleRegistry));

    expect(player1Research.completed(Alphabet)).to.false;

    (
      [
        [player2Research, false],
        [player3Research, true],
      ] as [PlayerResearch, boolean][]
    ).forEach(
      ([playerResearch, expectedCompletion]: [
        PlayerResearch,
        boolean
      ]): void => {
        playerResearch.addAdvance(Alphabet);

        expect(player1Research.completed(Alphabet)).to.equal(
          expectedCompletion
        );
      }
    );
  });

  // civ-clone/web-renderer#972: v474.05's Barbarians learn nothing (`has_tech(0, …)` is always 0), and only the
  //  civilizations count towards the two (`ECONOMY.C` ~844, civilizations 1 to 7).
  (
    [
      ['owns the Great Library', true, false, false],
      ['are one of the two', false, true, false],
    ] as [string, boolean, boolean, boolean][]
  ).forEach(([description, barbarianOwner, barbarianHolder, granted]): void =>
    it(`should grant nothing when the Barbarians ${description}`, async (): Promise<void> => {
      const ruleRegistry = new RuleRegistry(),
        advanceRegistry = new AdvanceRegistry(),
        wonderRegistry = new WonderRegistry(),
        playerResearchRegistry = new PlayerResearchRegistry(),
        [ownerResearch, holderResearch, otherResearch] = [
          new Player(ruleRegistry),
          new Player(ruleRegistry),
          new Player(ruleRegistry),
        ].map(
          (player: Player): PlayerResearch =>
            new PlayerResearch(player, advanceRegistry, ruleRegistry)
        ),
        city = await setUpCity({
          player: ownerResearch.player(),
          ruleRegistry,
        });

      if (barbarianOwner) {
        ownerResearch.player().setCivilization(new Barbarian());
      }

      if (barbarianHolder) {
        holderResearch.player().setCivilization(new Barbarian());
      }

      ruleRegistry.register(
        ...researchComplete(
          playerResearchRegistry,
          ruleRegistry,
          wonderRegistry
        )
      );
      playerResearchRegistry.register(
        ownerResearch,
        holderResearch,
        otherResearch
      );
      wonderRegistry.register(new GreatLibrary(city, ruleRegistry));

      holderResearch.addAdvance(Alphabet);
      otherResearch.addAdvance(Alphabet);

      expect(ownerResearch.completed(Alphabet)).to.equal(granted);
    })
  );

  it('should grant it when neither is the Barbarians', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [ownerResearch, holderResearch, otherResearch] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({
        player: ownerResearch.player(),
        ruleRegistry,
      });

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry)
    );
    playerResearchRegistry.register(
      ownerResearch,
      holderResearch,
      otherResearch
    );
    wonderRegistry.register(new GreatLibrary(city, ruleRegistry));

    holderResearch.addAdvance(Alphabet);
    otherResearch.addAdvance(Alphabet);

    expect(ownerResearch.completed(Alphabet)).to.true;
  });

  it('should stop granting technologies once anyone discovers University', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [player1Research, player2Research, player3Research, player4Research] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({
        player: player1Research.player(),
        ruleRegistry,
      });

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry)
    );

    playerResearchRegistry.register(
      player1Research,
      player2Research,
      player3Research,
      player4Research
    );

    wonderRegistry.register(new GreatLibrary(city, ruleRegistry));

    player2Research.addAdvance(University);

    [player2Research, player3Research, player4Research].forEach(
      (playerResearch: PlayerResearch): void =>
        playerResearch.addAdvance(Alphabet)
    );

    expect(player1Research.completed(Alphabet)).to.false;
  });

  it('should make a Wonder obsolete only when the obsoleting Advance is first discovered', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      playerResearches = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({
        player: playerResearches[0].player(),
        ruleRegistry,
      });

    let obsoleted = 0;

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry),
      new Obsolete(new Effect((): void => void obsoleted++))
    );

    playerResearchRegistry.register(...playerResearches);

    wonderRegistry.register(new Colossus(city, ruleRegistry));

    playerResearches.forEach((playerResearch: PlayerResearch): void =>
      playerResearch.addAdvance(Electricity)
    );

    expect(obsoleted).to.equal(1);
  });

  // civ-clone/web-renderer#1626: v474.05 counts civilizations 1–7 only, so what the Barbarians know changes nothing.
  it('should not count the Barbarians as the first to discover what makes a Wonder obsolete', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [barbarians, owner, rival] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({ player: owner.player(), ruleRegistry });

    barbarians.player().setCivilization(new Barbarian());

    let obsoleted = 0;

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry),
      new Obsolete(new Effect((): void => void obsoleted++))
    );

    playerResearchRegistry.register(barbarians, owner, rival);
    wonderRegistry.register(new Colossus(city, ruleRegistry));

    barbarians.addAdvance(Electricity);

    expect(obsoleted).to.equal(0);

    rival.addAdvance(Electricity);

    expect(obsoleted).to.equal(1);

    owner.addAdvance(Electricity);

    expect(obsoleted).to.equal(1);
  });

  it('should grant nothing, nor announce it obsolete, for a Great Library completed in a city already destroyed (a game from before #975)', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [player1Research, player2Research, player3Research, player4Research] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      city = await setUpCity({
        player: player1Research.player(),
        ruleRegistry,
      });

    let obsoleted = 0;

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry),
      new Obsolete(new Effect((): void => void obsoleted++))
    );

    playerResearchRegistry.register(
      player1Research,
      player2Research,
      player3Research,
      player4Research
    );

    // Registered after its city went, as one completed on the turn its city starved away was.
    city.destroy();
    wonderRegistry.register(new GreatLibrary(city, ruleRegistry));

    [player2Research, player3Research, player4Research].forEach(
      (playerResearch: PlayerResearch): void =>
        playerResearch.addAdvance(Alphabet)
    );

    expect(player1Research.completed(Alphabet)).to.false;

    player2Research.addAdvance(University);

    expect(obsoleted).to.equal(0);
  });

  it('should grant to, and announce obsolete, the Great Library standing, not one completed in a city already destroyed', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      advanceRegistry = new AdvanceRegistry(),
      wonderRegistry = new WonderRegistry(),
      playerResearchRegistry = new PlayerResearchRegistry(),
      [player1Research, player2Research, player3Research, player4Research] = [
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
        new Player(ruleRegistry),
      ].map(
        (player: Player): PlayerResearch =>
          new PlayerResearch(player, advanceRegistry, ruleRegistry)
      ),
      lostCity = await setUpCity({
        player: player1Research.player(),
        ruleRegistry,
      }),
      city = await setUpCity({
        player: player2Research.player(),
        ruleRegistry,
      }),
      obsoleted: GreatLibrary[] = [];

    ruleRegistry.register(
      ...researchComplete(playerResearchRegistry, ruleRegistry, wonderRegistry),
      new Obsolete(
        new Effect((wonder: GreatLibrary): void => void obsoleted.push(wonder))
      )
    );

    playerResearchRegistry.register(
      player1Research,
      player2Research,
      player3Research,
      player4Research
    );

    lostCity.destroy();

    const lost = new GreatLibrary(lostCity, ruleRegistry),
      standing = new GreatLibrary(city, ruleRegistry);

    wonderRegistry.register(lost, standing);

    [player1Research, player3Research, player4Research].forEach(
      (playerResearch: PlayerResearch): void =>
        playerResearch.addAdvance(Alphabet)
    );

    expect(player2Research.completed(Alphabet)).to.true;

    player3Research.addAdvance(University);

    expect(obsoleted.length).to.equal(1);
    expect(obsoleted[0] === standing).to.true;
  });
});
