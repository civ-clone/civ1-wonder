import * as Items from '../Wonders';
import buildItems from '../buildOrder';
import { expect } from 'chai';

describe('buildOrder', (): void => {
  it("lists every Wonder once, in the original game's order", (): void => {
    expect(buildItems.map((Item) => Item.name)).to.deep.equal([
      'Pyramids',
      'HangingGardens',
      'Colossus',
      'Lighthouse',
      'GreatLibrary',
      'Oracle',
      'GreatWall',
      'MagellansExpedition',
      'MichelangelosChapel',
      'CopernicusObservatory',
      'ShakespearesTheatre',
      'IsaacNewtonsCollege',
      'JsBachsCathedral',
      'DarwinsVoyage',
      'HooverDam',
      'WomensSuffrage',
      'ManhattanProject',
      'UnitedNations',
      'ApolloProgram',
      'SetiProgram',
      'CureForCancer',
    ]);
    expect(new Set(buildItems).size).to.equal(buildItems.length);
    expect(
      Object.values(Items).filter((Item) => !buildItems.includes(Item as never))
    ).to.deep.equal([]);
  });
});
