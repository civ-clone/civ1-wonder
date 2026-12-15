import {
  Anarchy,
  Despotism,
  Monarchy,
  Republic,
} from '@civ-clone/civ1-government/Governments';
import {
  DESPOTISM_PENALTY,
  TRADE_BONUS,
} from '@civ-clone/civ1-world/lib/governmentTileYield';
import { Food, Trade } from '@civ-clone/civ1-world/Yields';
import {
  PendingEffect,
  PendingEffectRegistry,
} from '@civ-clone/core-pending-effect';
import { Pollution, Railroad } from '@civ-clone/civ1-world/TileImprovements';
import AvailableGovernmentRegistry from '@civ-clone/core-government/AvailableGovernmentRegistry';
import City from '@civ-clone/core-city/City';
import CityYield from '@civ-clone/core-city/Rules/Yield';
import { Colossus } from '../Wonders';
import Effect from '@civ-clone/core-rule/Effect';
import Priority from '@civ-clone/core-rule/Priority';
import Government from '@civ-clone/core-government/Government';
import { LEADER_CELEBRATION } from '@civ-clone/civ1-city-happiness/lib/cityStatus';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import PlayerGovernmentRegistry from '@civ-clone/core-government/PlayerGovernmentRegistry';
import PlayerResearchRegistry from '@civ-clone/core-science/PlayerResearchRegistry';
import RequirementRegistry from '@civ-clone/core-requirement/RequirementRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import TileImprovement from '@civ-clone/core-tile-improvement/TileImprovement';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import WonderRegistry from '@civ-clone/core-wonder/WonderRegistry';
import Yield from '@civ-clone/core-yield/Yield';
import celebrationYield from '@civ-clone/civ1-city-happiness/Rules/City/celebration-yield';
import { expect } from 'chai';
import wonderCityYield from '../Rules/City/yield';
import tileYieldModifier from '@civ-clone/civ1-world/Rules/Tile/yield-modifier';
import YieldModifier from '@civ-clone/core-world/Rules/YieldModifier';

// civ-clone/web-renderer#692: the Colossus' +1 goes on a square's trade before the railroad, the government's steps
//  and pollution (v474.05 `CityWorker.cs` L4089-4093). The tile yields here are what civ1-world's tile rules give a
//  city that isn't celebrating.
describe('city:yield:colossus', (): void => {
  const setUp = (
    GovernmentType: typeof Government,
    // A number is a square's trade before civ1-world's tile rules, which then run on it as the game's do.
    squares: (Yield[] | number)[],
    {
      celebrating = false,
      polluted = false,
      railroad = false,
      withColossus = true,
      withCelebration = false,
      celebrationFirst = false,
      // Called with the city's yields so far by a rule standing in for trade routes and corruption, which read them.
      observe,
    }: {
      celebrating?: boolean;
      polluted?: boolean;
      railroad?: boolean;
      withColossus?: boolean;
      withCelebration?: boolean;
      celebrationFirst?: boolean;
      observe?: (yields: Yield[]) => void;
    } = {}
  ): Yield[] => {
    const ruleRegistry = new RuleRegistry(),
      pendingEffects = new PendingEffectRegistry(),
      playerGovernmentRegistry = new PlayerGovernmentRegistry(),
      player = new Player(ruleRegistry),
      playerGovernment = new PlayerGovernment(
        player,
        new AvailableGovernmentRegistry(),
        ruleRegistry
      ),
      tiles: { id: () => string; yields: (player?: Player) => Yield[] }[] = [],
      city = {
        destroyed: () => false,
        player: () => player,
        tilesWorked: () => ({ entries: () => tiles }),
      } as unknown as City,
      // Only `getByTile` is read, and only for `instanceof`.
      tileImprovementRegistry = {
        getByTile: (): TileImprovement[] => [
          ...(polluted ? [Object.create(Pollution.prototype)] : []),
          ...(railroad ? [Object.create(Railroad.prototype)] : []),
        ],
      } as unknown as TileImprovementRegistry,
      // Only `getByCity` is read, by `cityHasWonder`.
      wonderRegistry = {
        getByCity: () =>
          withColossus
            ? [
                Object.assign(Object.create(Colossus.prototype), {
                  city: () => city,
                }),
              ]
            : [],
      } as unknown as WonderRegistry;

    playerGovernmentRegistry.register(playerGovernment);
    playerGovernment.set(new GovernmentType());

    const tileRules = new RuleRegistry();

    tileRules.register(
      ...tileYieldModifier(tileImprovementRegistry, playerGovernmentRegistry)
    );

    squares.forEach((square: Yield[] | number, i: number): void => {
      // Tile yields are kept per player: a call that doesn't ask for the city's player gets nothing.
      const tile = {
          id: () => `tile-${i}`,
          yields: (forPlayer?: Player): Yield[] =>
            forPlayer === player ? tileYields : [],
        },
        tileYields: Yield[] =
          typeof square === 'number' ? [new Trade(square, 'Terrain')] : square;

      if (typeof square === 'number') {
        tileRules.process(YieldModifier, tile, player, tileYields);
      }

      tiles.push(tile);
    });

    if (celebrating) {
      pendingEffects.register(new PendingEffect(LEADER_CELEBRATION, city));
    }

    const colossusRules = wonderCityYield(
        new PlayerResearchRegistry(),
        wonderRegistry,
        new RequirementRegistry(),
        playerGovernmentRegistry,
        tileImprovementRegistry,
        pendingEffects
      ).slice(0, 1),
      celebrationRules = withCelebration
        ? celebrationYield(
            pendingEffects,
            playerGovernmentRegistry,
            tileImprovementRegistry
          )
        : [];

    // Trade routes and corruption come after the worked squares, at civ1-city's trade routes' priority, 500. It is
    //  registered first, so that of two rules at the same priority it would run before the Colossus'.
    if (observe) {
      ruleRegistry.register(
        new CityYield(
          new Priority(500),
          new Effect((city: City, yields: Yield[]): void =>
            observe([...yields])
          )
        )
      );
    }

    ruleRegistry.register(
      ...(celebrationFirst
        ? [...celebrationRules, ...colossusRules]
        : [...colossusRules, ...celebrationRules])
    );

    // As `City#yields` runs them: each rule is given the yields so far.
    const yields: Yield[] = [];

    ruleRegistry.get(CityYield).forEach((rule: CityYield): void => {
      if (rule.validate(city, yields)) {
        yields.push(
          ...([rule.process(city, yields)].flat().filter(Boolean) as Yield[])
        );
      }
    });

    return yields;
  };

  const total = (yields: Yield[], YieldType: typeof Yield): number =>
    yields
      .filter((cityYield) => cityYield instanceof YieldType)
      .reduce((sum, cityYield) => sum + cityYield.value(), 0);

  const ocean = (): Yield[] => [new Food(1, 'Ocean'), new Trade(2, 'Ocean')];

  const traded = (yields: Yield[]): number => total(yields, Trade);

  // Through civ1-world's own tile rules, so the providers they add are the ones the Colossus reads past.
  (
    [
      // Gold under Despotism: 6, penalty to 5. With the Colossus: 7, then 6.
      ['Gold under Despotism', Despotism, 6, {}, 1],
      // Gold with a railroad under Despotism: 6 + 3 = 9, penalty to 8. With the Colossus: 7 + 3 = 10, then 9.
      [
        'Gold with a railroad under Despotism',
        Despotism,
        6,
        { railroad: true },
        1,
      ],
      // An Ocean under Despotism: 2. With the Colossus: 3, then 2.
      ['an Ocean under Despotism', Despotism, 2, {}, 0],
      // An Ocean with a railroad under Despotism: 2 + 1 = 3, then 2. With the Colossus: 3 + 1 = 4, then 3.
      [
        'an Ocean with a railroad under Despotism',
        Despotism,
        2,
        { railroad: true },
        1,
      ],
      // A River with a railroad under The Republic: 1 + 0, +1 = 2. With the Colossus: 2 + 1 = 3, +1 = 4.
      [
        'a River with a railroad under The Republic',
        Republic,
        1,
        { railroad: true },
        2,
      ],
      // A River with a railroad under Monarchy: 1 + 0 = 1. With the Colossus: 2 + 1 = 3.
      [
        'a River with a railroad under Monarchy',
        Monarchy,
        1,
        { railroad: true },
        2,
      ],
      // A polluted Ocean under Monarchy: 2, halved to 1. With the Colossus: 3, halved to 2.
      ['a polluted Ocean under Monarchy', Monarchy, 2, { polluted: true }, 1],
      ['a square with no trade', Monarchy, 0, { railroad: true }, 0],
    ] as [
      string,
      typeof Government,
      number,
      { railroad?: boolean; polluted?: boolean },
      number
    ][]
  ).forEach(([name, GovernmentType, base, options, expected]): void => {
    it(`adds ${expected} to ${name}, through civ1-world's tile rules`, (): void => {
      expect(traded(setUp(GovernmentType, [base], options))).to.equal(expected);
    });
  });

  it('adds nothing to an Ocean under Despotism or Anarchy: 2 goes to 3, and the penalty takes it back to 2', (): void => {
    expect(total(setUp(Despotism, [ocean()]), Trade)).to.equal(0);
    expect(total(setUp(Anarchy, [ocean()]), Trade)).to.equal(0);
  });

  it('adds 1 to an Ocean under Monarchy', (): void => {
    expect(total(setUp(Monarchy, [ocean()]), Trade)).to.equal(1);
  });

  it('adds 1 to a square under The Republic, which already has its trade bonus', (): void => {
    // Ocean: 2, +1 for The Republic. With the Colossus: 3, +1.
    expect(
      total(
        setUp(Republic, [[new Trade(2, 'Ocean'), new Trade(1, TRADE_BONUS)]]),
        Trade
      )
    ).to.equal(1);
  });

  it('adds 1 to a square of 1 trade under Despotism, as the penalty only takes from more than 2 (1 → 2)', (): void => {
    expect(total(setUp(Despotism, [[new Trade(1, 'River')]]), Trade)).to.equal(
      1
    );
  });

  it('counts its +1 in the railroad half: a River with a railroad under Monarchy goes from 1 to 3', (): void => {
    // Without the Colossus: 1, railroad + floor(1 / 2) = 1. With it: 2, railroad + 1 = 3.
    expect(
      total(
        setUp(Monarchy, [[new Trade(1, 'River')]], { railroad: true }),
        Trade
      )
    ).to.equal(2);
  });

  it('reads the square before the railroad, the government and pollution', (): void => {
    // Ocean with a railroad under Despotism: 2 + 1 = 3, then the penalty to 2. With the Colossus: 3 + 1 = 4, then 3.
    expect(
      total(
        setUp(
          Despotism,
          [
            [
              new Trade(2, 'Ocean'),
              new Trade(1, Railroad.name),
              new Trade(-1, DESPOTISM_PENALTY),
            ],
          ],
          { railroad: true }
        ),
        Trade
      )
    ).to.equal(1);
  });

  it('adds nothing to a square with no trade', (): void => {
    expect(
      total(setUp(Monarchy, [[new Food(2, 'Grassland')]]), Trade)
    ).to.equal(0);
  });

  it('adds the halved difference on a polluted square', (): void => {
    // Ocean under Monarchy, polluted: 2 → 1. With the Colossus: 3 → 2.
    expect(
      total(
        setUp(
          Monarchy,
          [[new Trade(2, 'Ocean'), new Trade(-1, Pollution.name)]],
          { polluted: true }
        ),
        Trade
      )
    ).to.equal(1);
  });

  it('sums its squares', (): void => {
    expect(
      total(
        setUp(Monarchy, [ocean(), [new Food(2, 'Grassland')], ocean()]),
        Trade
      )
    ).to.equal(2);
  });

  it('adds nothing without the Colossus', (): void => {
    expect(
      total(setUp(Monarchy, [ocean()], { withColossus: false }), Trade)
    ).to.equal(0);
  });

  (
    [
      // Despotism, celebrating: no penalty, so the Ocean's 2 goes to 3 with the Colossus.
      [Despotism, 3],
      // Monarchy, celebrating: The Republic's bonus, 2 + 1 = 3. With the Colossus: 3 + 1 = 4.
      [Monarchy, 4],
    ] as [typeof Government, number][]
  ).forEach(([GovernmentType, expected]): void =>
    [false, true].forEach((celebrationFirst: boolean): void => {
      it(`gives a celebrating ${
        GovernmentType.name
      } city's Ocean ${expected} trade, with celebration's rule ${
        celebrationFirst ? 'first' : 'last'
      }`, (): void => {
        // The Ocean's 2 is what its tile yields now: civ1-world's tile rules work it out for a city that isn't
        //  celebrating.
        const yields = setUp(GovernmentType, [ocean()], {
          celebrating: true,
          withCelebration: true,
          celebrationFirst,
        });

        expect(2 + total(yields, Trade)).to.equal(expected);
      });
    })
  );

  it("is added before the rules that read a city's trade, such as trade routes and corruption", (): void => {
    let seen: Yield[] = [];

    setUp(Monarchy, [ocean()], {
      observe: (yields: Yield[]): void => {
        seen = yields;
      },
    });

    // The Ocean's 2 under Monarchy goes to 3, so the Colossus has added 1 by the time a rule at Priority(500) looks.
    expect(total(seen, Trade)).to.equal(1);
  });

  (
    [
      // Monarchy, celebrating, an Ocean (2) with a railroad: its own 2 + 1 = 3. Celebration takes it to 3 + 1 = 4 (The
      //  Republic's bonus, on the railroad's too), and the Colossus' 1 goes through the railroad's half (+1) to 5.
      [
        'an Ocean with a railroad under Monarchy',
        Monarchy,
        3,
        { railroad: true },
        5,
      ],
      // Despotism, celebrating: no penalty, so the 3 stays 3 where the square gives 2, and the Colossus takes it to 4.
      [
        'an Ocean with a railroad under Despotism',
        Despotism,
        2,
        { railroad: true },
        4,
      ],
      // Monarchy, celebrating, a polluted Ocean: its own 2 halves to 1. Celebration: (2 + 1) halved, rounded up, is 2.
      //  The Colossus' 1 makes (3 + 1) halved, which is 2 too, so it adds nothing.
      ['a polluted Ocean under Monarchy', Monarchy, 1, { polluted: true }, 2],
    ] as [
      string,
      typeof Government,
      number,
      { railroad?: boolean; polluted?: boolean },
      number
    ][]
  ).forEach(([name, GovernmentType, own, options, expected]): void =>
    [false, true].forEach((celebrationFirst: boolean): void => {
      it(`gives ${name} ${expected} trade when its city celebrates, with celebration's rule ${
        celebrationFirst ? 'first' : 'last'
      }`, (): void => {
        // `own` is what the square yields now, for a city that isn't celebrating: the rest comes from the rules.
        expect(
          own +
            total(
              setUp(GovernmentType, [2], {
                ...options,
                celebrating: true,
                withCelebration: true,
                celebrationFirst,
              }),
              Trade
            )
        ).to.equal(expected);
      });
    })
  );
});
