import { Colossus, ManhattanProject, Pyramids } from '../Wonders';
import {
  BronzeWorking,
  Masonry,
  NuclearFission,
} from '@civ-clone/civ1-science/Advances';
import {
  COMPUTER_BUILDS_NO_WONDER_RULE,
  COMPUTER_WONDER_RULE,
} from '../RuleIds';
import {
  ComputerWonderDependencies,
  WONDER_ORDER,
  giveWonder,
} from '../lib/computerWonder';
import Barbarian from '@civ-clone/base-civilization-barbarian/Barbarian';
import { RequirementRegistry } from '@civ-clone/core-requirement/RequirementRegistry';
import { requiresAdvance } from '../Requirements';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Advance from '@civ-clone/core-science/Advance';
import { Anarchy } from '@civ-clone/civ1-government/Governments';
import Build from '@civ-clone/core-city-build/Rules/Build';
import City from '@civ-clone/core-city/City';
import CityImprovementRegistry from '@civ-clone/core-city-improvement/CityImprovementRegistry';
import CityRegistry from '@civ-clone/core-city/CityRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Game } from '@civ-clone/core-game/Game';
import { Grassland } from '@civ-clone/civ1-world/Terrains';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import PendingEffectRegistry from '@civ-clone/core-pending-effect/PendingEffectRegistry';
import Player from '@civ-clone/core-player/Player';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Wonder from '@civ-clone/core-wonder/Wonder';
import WonderRegistry from '@civ-clone/core-wonder/WonderRegistry';
import World from '@civ-clone/core-world/World';
import buildingComplete from '../Rules/City/building-complete';
import { computerBuildsNoneRule } from '../Rules/City/build';
import { expect } from 'chai';
import register from '../registerRules';

type Side = {
  advances?: (typeof Advance)[];
  anarchy?: boolean;
  gold?: number;
  person?: boolean;
  power?: number;
};

// The draw that gives `WonderType`, and the one that gives the city in `slot`.
const wonderDraw = (WonderType: typeof Wonder): number =>
    (WONDER_ORDER.indexOf(WonderType) + 0.5) / WONDER_ORDER.length,
  slotDraw = (slot: number): number => (slot + 0.5) / 128;

// A person (the first side) and computer players, each with one city of the size given, in the order given; `draws`
//  are what the random numbers come to, in turn.
const setup = async (
  level: number,
  sides: (Side & { size?: number; building?: typeof Wonder })[],
  draws: number[]
) => {
  const ruleRegistry = new RuleRegistry(),
    cityRegistry = new CityRegistry(),
    wonderRegistry = new WonderRegistry(),
    cityImprovementRegistry = new CityImprovementRegistry(),
    engine = new Engine(),
    requirementRegistry = new RequirementRegistry(ruleRegistry),
    world = await new World(
      new FillGenerator(40, 10, Grassland),
      ruleRegistry
    ).build(),
    players = sides.map(() => new Player(ruleRegistry)),
    side = (player: Player): (typeof sides)[number] =>
      sides[players.indexOf(player)],
    gold = new Map(players.map((player) => [player, side(player).gold ?? 0])),
    cities = players.map(
      (player, index) =>
        new City(
          player,
          world.get(4 + index * 6, 5),
          `City ${index}`,
          ruleRegistry
        )
    ),
    progress = new Map(cities.map((city) => [city, 55])),
    announced: [string, string][] = [],
    remaining = [...draws];

  cityRegistry.register(...cities);
  requirementRegistry.add(null, ...requiresAdvance);
  ruleRegistry.register(
    ...buildingComplete(
      { filter: () => [] } as any,
      undefined,
      ruleRegistry,
      wonderRegistry,
      engine,
      new PendingEffectRegistry()
    ),
    new MilitaryStrength(
      new Effect((unit: any) => ({ attack: unit.power, defence: 0 }))
    )
  );
  engine.on('wonder:built', (wonder: Wonder, city: City) =>
    announced.push([wonder.constructor.name, city.name()])
  );

  const dependencies: ComputerWonderDependencies = {
    cityBuildRegistry: {
      getByCity: (city: City) => ({
        building: () => {
          const { building } = side(city.player());

          return building ? { item: () => building } : null;
        },
        city: () => city,
        progress: () => ({
          set: (value: number) => progress.set(city, value),
        }),
      }),
    },
    cityGrowthRegistry: {
      getByCity: (city: City) => ({
        size: () => side(city.player()).size ?? 1,
      }),
    },
    cityImprovementRegistry,
    cityRegistry,
    clientRegistry: {
      getBy: (key: string, player: Player) => [
        side(player).person ? {} : Object.create(AIClient.prototype),
      ],
    },
    gameDifficultyRegistry: { get: () => ({ level: () => level }) },
    playerGovernmentRegistry: {
      getByPlayer: (player: Player) => ({
        is: (Government: unknown) =>
          Government === Anarchy && (side(player).anarchy ?? false),
      }),
    },
    playerRegistry: { entries: () => players },
    playerResearchRegistry: {
      getByPlayer: (player: Player) => ({
        completed: (AdvanceType: typeof Advance) =>
          (side(player).advances ?? []).includes(AdvanceType),
      }),
      some: (predicate: (research: unknown) => boolean) =>
        players.some((player: Player): boolean =>
          predicate({
            completed: (AdvanceType: typeof Advance) =>
              (side(player).advances ?? []).includes(AdvanceType),
            player: () => player,
          })
        ),
    },
    playerTreasuryRegistry: {
      getByPlayerAndType: (player: Player) => ({
        value: () => gold.get(player)!,
        subtract: (value: number) =>
          gold.set(player, gold.get(player)! - value),
      }),
    },
    randomNumberGenerator: () => {
      if (remaining.length === 0) {
        throw new Error('more draws than expected');
      }

      return remaining.shift()!;
    },
    requirementRegistry,
    ruleRegistry,
    unitRegistry: {
      getByPlayer: (player: Player) => [{ power: side(player).power ?? 0 }],
    },
    wonderRegistry,
  } as unknown as ComputerWonderDependencies;

  return {
    announced,
    cities,
    dependencies,
    requirementRegistry,
    gold: (index: number) => gold.get(players[index]),
    progress: (index: number) => progress.get(cities[index]),
    remaining,
    wonderRegistry,
  };
};

describe("a computer player's Wonder (civ-clone/web-renderer#174)", (): void => {
  it('is given to the city drawn, which spends its shields and a third of its gold', async (): Promise<void> => {
    const {
        announced,
        dependencies,
        gold,
        progress,
        remaining,
        wonderRegistry,
      } = await setup(
        3,
        [{ person: true }, { advances: [Masonry], gold: 90, size: 4 }],
        [wonderDraw(Pyramids), slotDraw(1)]
      ),
      wonder = giveWonder(dependencies);

    expect(wonder).instanceof(Pyramids);
    expect(wonderRegistry.entries()).eql([wonder]);
    expect(announced).eql([['Pyramids', 'City 1']]);
    expect([gold(1), progress(1)]).eql([60, 0]);
    // The first to succeed is the turn's last.
    expect(remaining).eql([]);
  });

  it('pays no more than the Wonder costs', async (): Promise<void> => {
    const { dependencies, gold } = await setup(
      3,
      [{ person: true }, { advances: [BronzeWorking], gold: 900, size: 3 }],
      [wonderDraw(Colossus), slotDraw(1)]
    );

    expect(giveWonder(dependencies)).instanceof(Colossus);
    expect(gold(1)).equal(700);
  });

  it("tries once for each level from 0 to the game's", async (): Promise<void> => {
    // Every draw an empty slot.
    const tries = async (level: number): Promise<number> => {
      const draws = Array.from({ length: 12 }, (_, index) =>
          index % 2 ? slotDraw(100) : wonderDraw(Pyramids)
        ),
        { dependencies, remaining } = await setup(
          level,
          [
            { person: true, advances: [Masonry] },
            { advances: [Masonry], size: 9 },
          ],
          draws
        );

      expect(giveWonder(dependencies)).null;

      return (draws.length - remaining.length) / 2;
    };

    expect([await tries(0), await tries(1), await tries(4)]).eql([1, 2, 5]);
  });

  it('needs more citizens than a hundredth of the cost, the advance, and a Wonder never built', async (): Promise<void> => {
    const given = async (
      side: Side & { size?: number },
      before: (setup: any) => void = () => {}
    ) => {
      const made = await setup(
        0,
        [{ person: true, advances: [Masonry] }, side],
        [wonderDraw(Pyramids), slotDraw(1)]
      );

      before(made);

      return giveWonder(made.dependencies) !== null;
    };

    expect(await given({ advances: [Masonry], size: 3 })).false;
    expect(await given({ advances: [Masonry], size: 4 })).true;
    expect(await given({ advances: [], size: 4 })).false;
    expect(
      await given({ advances: [Masonry], size: 4 }, (made) =>
        made.wonderRegistry.register(
          new Pyramids(made.cities[0], new RuleRegistry())
        )
      )
    ).false;
  });

  it("passes over a person's city, an empty slot, and a player in Anarchy", async (): Promise<void> => {
    const given = async (slot: number, anarchy = false): Promise<boolean> =>
      giveWonder(
        (
          await setup(
            0,
            [
              { person: true, advances: [Masonry], size: 9 },
              { advances: [Masonry], anarchy, size: 9 },
            ],
            [wonderDraw(Pyramids), slotDraw(slot)]
          )
        ).dependencies
      ) !== null;

    expect([await given(0), await given(2), await given(1, true)]).eql([
      false,
      false,
      false,
    ]);
    expect(await given(1)).true;
  });

  it("on Chieftain, gives none the person couldn't build yet", async (): Promise<void> => {
    const made = (level: number) =>
      setup(
        level,
        [{ person: true }, { advances: [Masonry], size: 9 }],
        // On Chieftain the try ends before a city is drawn.
        level === 0
          ? [wonderDraw(Pyramids)]
          : [wonderDraw(Pyramids), slotDraw(1)]
      );

    expect(giveWonder((await made(0)).dependencies)).null;
    expect(giveWonder((await made(1)).dependencies)).instanceof(Pyramids);
  });

  it('on Chieftain and Warlord, turns a Wonder a person is building into the Manhattan Project', async (): Promise<void> => {
    const given = async (level: number, fission: boolean) =>
      giveWonder(
        (
          await setup(
            level,
            [
              {
                person: true,
                advances: [Masonry, NuclearFission],
                building: Pyramids,
                power: 5,
              },
              {
                advances: fission ? [Masonry, NuclearFission] : [Masonry],
                size: 9,
              },
            ],
            // Two draws for each try: on Warlord the first try fails and the second is the same.
            Array.from({ length: 2 * (level + 1) }, (_, index) =>
              index % 2 ? slotDraw(1) : wonderDraw(Pyramids)
            )
          )
        ).dependencies
      )?.constructor.name ?? null;

    // Not without Nuclear Fission; with it, the Manhattan Project.
    expect([await given(0, false), await given(1, false)]).eql([null, null]);
    expect([await given(0, true), await given(1, true)]).eql([
      'ManhattanProject',
      'ManhattanProject',
    ]);
    // From Prince up, the person is beaten to it.
    expect(await given(2, false)).equal('Pyramids');
  });

  it('makes the first try the Manhattan Project for a player with Nuclear Fission when no person has it', async (): Promise<void> => {
    const { dependencies } = await setup(
      0,
      [
        { person: true, advances: [Masonry] },
        { advances: [Masonry, NuclearFission], size: 9 },
      ],
      [wonderDraw(Pyramids), slotDraw(1)]
    );

    expect(giveWonder(dependencies)).instanceof(ManhattanProject);
  });

  it('keeps the Manhattan Project from a player stronger than a person who has Nuclear Fission', async (): Promise<void> => {
    const given = async (power: number): Promise<boolean> =>
      giveWonder(
        (
          await setup(
            0,
            [
              { person: true, advances: [NuclearFission], power: 10 },
              { advances: [NuclearFission], power, size: 9 },
            ],
            [wonderDraw(ManhattanProject), slotDraw(1)]
          )
        ).dependencies
      ) !== null;

    expect([await given(11), await given(10)]).eql([false, true]);
  });

  it('gives nothing, and draws nothing, with no person playing', async (): Promise<void> => {
    const { dependencies } = await setup(
      4,
      [{ advances: [Masonry], size: 9 }],
      []
    );

    expect(giveWonder(dependencies)).null;
  });

  it("isn't offered to a computer player's city to build, but is to a person's, or one nobody plays", (): void => {
    const computer = Object.create(AIClient.prototype),
      // The city's player is 'player'; 'person', where there is one, is played by a person.
      offered = (clients: unknown[], person: boolean = true): boolean => {
        const city = { player: () => 'player' } as unknown as City,
          rule = computerBuildsNoneRule(
            {
              getBy: (key: string, player: string) =>
                player === 'person' ? [{}] : clients,
            } as any,
            {
              entries: () => (person ? ['player', 'person'] : ['player']),
            } as any
          );

        return (
          rule.validate(city, Pyramids as any) &&
          (rule.process(city, Pyramids as any) as any).validate()
        );
      };

    expect([offered([computer]), offered([{}]), offered([])]).eql([
      false,
      true,
      true,
    ]);
  });

  it("is offered to a computer player's city while no person plays, as none is given then", (): void => {
    const city = { player: () => 'player' } as unknown as City,
      rule = computerBuildsNoneRule(
        { getBy: () => [Object.create(AIClient.prototype)] } as any,
        { entries: () => ['player', 'other'] } as any
      );

    expect((rule.process(city, Pyramids as any) as any).validate()).true;
  });

  it("doesn't keep a Wonder a plugin adds from a computer player's city, as none is given (civ-clone/plugin-culture#22)", (): void => {
    class PluginWonder extends Wonder {}

    const city = { player: () => 'player' } as unknown as City,
      rule = computerBuildsNoneRule(
        {
          getBy: (key: string, player: string) =>
            player === 'person' ? [{}] : [Object.create(AIClient.prototype)],
        } as any,
        { entries: () => ['player', 'person'] } as any
      ),
      // The city's player is the computer's; 'person' is played by a person.
      refused = (BuildItem: unknown): boolean =>
        rule.validate(city, BuildItem as any) &&
        !(rule.process(city, BuildItem as any) as any).validate();

    expect(refused(Pyramids)).true;
    expect(refused(PluginWonder)).false;
  });

  it("goes by the game's requirements as they stand, not as they were listed", async (): Promise<void> => {
    const { dependencies, requirementRegistry } = await setup(
        3,
        [{ person: true }, { advances: [BronzeWorking], size: 4 }],
        [wonderDraw(Pyramids), slotDraw(1)]
      ),
      entry = requirementRegistry
        .for(Pyramids as any, 'requires')
        .find(({ targets }) => targets.includes(Masonry as any))!;

    // A plugin has the Pyramids need Bronze Working.
    requirementRegistry.replace(entry.id, {
      ...entry,
      targets: [BronzeWorking as any],
    } as any);

    expect(giveWonder(dependencies)).instanceof(Pyramids);
  });

  it('takes any one advance where a requirement says any will do', async (): Promise<void> => {
    const given = async (advances: any[], mode: 'all' | 'any') => {
      const { dependencies, requirementRegistry } = await setup(
          3,
          [{ person: true }, { advances, size: 4 }],
          [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
        ),
        entry = requirementRegistry
          .for(Pyramids as any, 'requires')
          .find(({ targets }) => targets.includes(Masonry as any))!;

      // A plugin has the Pyramids need Masonry and Bronze Working, or either.
      requirementRegistry.replace(entry.id, {
        ...entry,
        mode,
        targets: [Masonry as any, BronzeWorking as any],
      } as any);

      return giveWonder(dependencies);
    };

    expect(await given([Masonry], 'any')).instanceof(Pyramids);
    expect(await given([Masonry], 'all')).null;
    expect(await given([Masonry, BronzeWorking], 'all')).instanceof(Pyramids);
  });

  it("counts an entry as met when any of its targets is, a Wonder of the player's included, as the build rules do", async (): Promise<void> => {
    const given = async (mode: 'all' | 'any', holdsColossus: boolean) => {
      const { cities, dependencies, requirementRegistry, wonderRegistry } =
          await setup(
            3,
            [{ person: true }, { advances: [], size: 4 }],
            [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
          ),
        entry = requirementRegistry
          .for(Pyramids as any, 'requires')
          .find(({ targets }) => targets.includes(Masonry as any))!;

      // A plugin has the Pyramids need Bronze Working or the Colossus, standing among the player's.
      requirementRegistry.replace(entry.id, {
        ...entry,
        mode,
        targets: [BronzeWorking as any, Colossus as any],
      } as any);

      if (holdsColossus) {
        // Its own rule registry, so the global one's `Created` rules don't record it for later tests.
        wonderRegistry.register(new Colossus(cities[1], new RuleRegistry()));
      }

      return giveWonder(dependencies);
    };

    expect(await given('any', true)).instanceof(Pyramids);
    // Holding neither, it isn't met.
    expect(await given('any', false)).null;
    // Needing both, the advance is missing.
    expect(await given('all', true)).null;
  });

  it('counts an advance anyone holds where a requirement is of the world', async (): Promise<void> => {
    const given = async (range: 'player' | 'world', personHolds: boolean) => {
      const { dependencies, requirementRegistry } = await setup(
          3,
          [
            { person: true, advances: personHolds ? [BronzeWorking] : [] },
            { advances: [], size: 4 },
          ],
          [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
        ),
        entry = requirementRegistry
          .for(Pyramids as any, 'requires')
          .find(({ targets }) => targets.includes(Masonry as any))!;

      requirementRegistry.replace(entry.id, {
        ...entry,
        range,
        targets: [BronzeWorking as any],
      } as any);

      return giveWonder(dependencies);
    };

    expect(await given('world', true)).instanceof(Pyramids);
    expect(await given('world', false)).null;
    expect(await given('player', true)).null;
  });

  it("counts no advance of the barbarians' where a requirement is of the world", async (): Promise<void> => {
    const { cities, dependencies, requirementRegistry } = await setup(
        3,
        [
          { person: true },
          { advances: [], size: 4 },
          { advances: [BronzeWorking], size: 1 },
        ],
        [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
      ),
      entry = requirementRegistry
        .for(Pyramids as any, 'requires')
        .find(({ targets }) => targets.includes(Masonry as any))!;

    requirementRegistry.replace(entry.id, {
      ...entry,
      range: 'world',
      targets: [BronzeWorking as any],
    } as any);

    // Only the barbarians know Bronze Working.
    cities[2].player().setCivilization(new Barbarian());

    expect(giveWonder(dependencies)).null;
  });

  it('gives nothing to the city of a player nobody plays', async (): Promise<void> => {
    const { dependencies } = await setup(
      3,
      [{ person: true }, { advances: [Masonry], size: 4 }],
      [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
    );

    (dependencies.clientRegistry as any).getBy = (
      key: string,
      player: Player
    ) =>
      player === (dependencies.playerRegistry as any).entries()[0] ? [{}] : [];

    expect(giveWonder(dependencies)).null;
  });

  it('gives nothing to a city the barbarians hold', async (): Promise<void> => {
    const { cities, dependencies } = await setup(
      3,
      [{ person: true }, { advances: [Masonry], size: 4 }],
      [wonderDraw(Pyramids), slotDraw(1), 0, 0, 0, 0, 0, 0]
    );

    cities[1].player().setCivilization(new Barbarian());

    expect(giveWonder(dependencies)).null;
  });

  it('registers both rules with a game, under their ids', (): void => {
    const game = new Game();

    register(game);

    const ids = (rules: { id(): string | null }[]) =>
      rules.map((rule) => rule.id());

    expect(ids(game.rules.get(Build))).include(COMPUTER_BUILDS_NO_WONDER_RULE);
    expect(
      game.rules.entries().some((rule) => rule.id() === COMPUTER_WONDER_RULE)
    ).true;
  });
});
