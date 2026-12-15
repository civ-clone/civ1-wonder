import { Game } from '@civ-clone/core-game';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Client from '@civ-clone/core-client/Client';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import CityBuild from '@civ-clone/core-city-build/CityBuild';
import { IRng } from '@civ-clone/core-random';
import { Masonry } from '@civ-clone/civ1-science/Advances';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { Pyramids } from '../Wonders';
import Start from '@civ-clone/core-turn-based-game/Rules/Start';
import World from '@civ-clone/core-world/World';
import { WONDER_ORDER } from '../lib/computerWonder';
import { COMPUTER_WONDER_RULE } from '../RuleIds';
import { expect } from 'chai';
import register from '../registerRules';
import setUpCity from '@civ-clone/civ1-city/tests/lib/setUpCity';

// The rule `registerRules` registers, run as a turn's start runs it, against a game's own registries as a host
//  builds them (not stubs), so a registry entry the rule needs but a game lacks is found here.
describe('the computer player Wonder rule, with real registries (civ-clone/web-renderer#174)', (): void => {
  const setUp = async (draws: number[]) => {
    const remaining = [...draws],
      rng = Object.assign((): number => {
        if (remaining.length === 0) {
          throw new Error('more draws than expected');
        }

        return remaining.shift()!;
      }, {}) as unknown as IRng,
      game = new Game({ rng });

    register(game);

    let world: World | undefined;

    const player = async (
      computer: boolean,
      x: number,
      y: number
    ): Promise<Player> => {
      const owner = new Player(game.rules),
        research = new PlayerResearch(owner, game.advances, game.rules),
        city = await setUpCity({
          name: `${x},${y}`,
          size: 4,
          ruleRegistry: game.rules,
          player: owner,
          world,
          tile: world?.get(x, y),
          playerWorldRegistry: game.playerWorlds,
          tileImprovementRegistry: game.tileImprovements,
          cityGrowthRegistry: game.cityGrowth,
          workedTileRegistry: game.workedTiles,
        });

      world = city.tile().map() as World;

      research.addAdvance(Masonry);
      game.players.register(owner);
      game.playerResearch.register(research);
      game.playerGovernments.register(
        new PlayerGovernment(owner, game.availableGovernments, game.rules)
      );
      game.playerTreasuries.register(
        new PlayerTreasury(owner, Gold, game.cityBuilds, game.rules)
      );
      game.playerTreasuries.getByPlayerAndType(owner, Gold).add(90, 'test');
      game.clients.register(computer ? new AIClient(owner) : new Client(owner));
      game.cityBuilds.register(
        new CityBuild(city, game.availableCityBuildItems, game.rules)
      );
      game.cities.register(city);

      return owner;
    };

    const person = await player(false, 0, 0),
      computer = await player(true, 3, 3);

    return { computer, game, person, remaining };
  };

  const draws = [
    (WONDER_ORDER.indexOf(Pyramids) + 0.5) / WONDER_ORDER.length,
    // The computer player's city is the second of the 128 slots.
    1.5 / 128,
  ];

  it('is registered once with a game', (): void => {
    const game = new Game();

    register(game);

    expect(
      game.rules.entries().filter((rule) => rule.id() === COMPUTER_WONDER_RULE)
    ).length(1);
  });

  it('gives the computer player a Wonder at the start of a turn', async (): Promise<void> => {
    const { computer, game, remaining } = await setUp(draws);

    expect(() => game.rules.process(Start, game.turn)).not.throw();
    expect(remaining).eql([]);
    expect(
      game.wonders.getByPlayer(computer).map((wonder) => wonder.constructor)
    ).eql([Pyramids]);
    // A third of the gold, as it paid.
    expect(
      game.playerTreasuries.getByPlayerAndType(computer, Gold).value()
    ).eql(60);
  });

  it("gives nothing when the city drawn is a person's, and still runs", async (): Promise<void> => {
    const { game, remaining } = await setUp(
      // Every try draws the person's city (the game's level, King, gives four).
      [0, 1, 2, 3].flatMap(() => [draws[0], 0.5 / 128])
    );

    expect(() => game.rules.process(Start, game.turn)).not.throw();
    expect(game.wonders.entries()).eql([]);
    // All four tries were made.
    expect(remaining).eql([]);
  });
});
