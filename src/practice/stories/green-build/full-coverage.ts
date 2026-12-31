import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const code: FlowNode = { id: 'code', label: 'price code', x: 9.5, y: 1, w: 5, kind: 'server' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 4.5, kind: 'server' };

export const fullCoverage: Scenario = {
  id: 'full-coverage',
  title: 'A perfect score, a dead discount',
  situation:
    'The code SAVE10 should take 10% off, but a release shipped where it takes nothing off. The coverage report shows 100% of lines and branches, and the build was green. In the test files, many tests call the price code and only expect that some number comes back.',
  question:
    'You have repaired the discount. How do you find the other mistakes these tests would let through?',
  problem: {
    label: 'Tests run all the price code but accept any number, so a broken discount reaches the shop',
    w: 24,
    h: 10.5,
    nodes: [tests, code, build, shop],
    hops: [
      { from: 'tests', to: 'code', label: 'SAVE10 on €30', note: 'The test runs the discount code.' },
      { from: 'code', to: 'tests', label: '€30', kind: 'response', note: 'It should be €27. The test only asks for a number, so €30 is accepted.', set: { tests: 'hot' }, tag: { tests: 'any number passes' } },
      { from: 'tests', to: 'build', label: '100%, green', kind: 'response', note: 'Every line ran, which is all the report counts.' },
      { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The broken discount goes live.' },
      { at: 'shop', note: 'Shoppers with a code pay the full price.', set: { shop: 'down' }, tag: { shop: 'no discount' } },
    ],
  },
  options: [
    {
      id: 'every-file',
      text: 'Make the build fail if any file drops below 100% coverage',
      correct: false,
      why: 'A strict rule would stop new code that no test runs at all. The discount code was already run by a test, and every file is already at 100%, so this rule finds nothing new.',
      flow: {
        label: 'A stricter coverage rule passes at once and the weak tests stay as they are',
        w: 24,
        h: 10.5,
        nodes: [{ ...tests, tone: 'hot' }, code, build, shop],
        hops: [
          { from: 'build', to: 'tests', label: '100% per file?', note: 'The build now asks for full coverage in each file.' },
          { from: 'tests', to: 'build', label: 'already there', kind: 'response', note: 'It passes on the first try. No test has changed.' },
          { at: 'code', note: 'A later edit breaks the shipping fee.', set: { code: 'hot' }, tag: { code: 'new bug' } },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The weak tests accept the wrong fee, and it ships.', set: { shop: 'down' } },
        ],
      },
    },
    {
      id: 'mutation-run',
      text: 'Run mutation tests, and add the missing checks they reveal',
      correct: true,
      why: 'A mutation tool makes a small deliberate mistake in the code, such as never applying SAVE10, and runs your tests. If they still pass, you have found something no test checks. You add an expected result, such as €27, and the tool confirms that the test now fails on the mistake.',
      flow: {
        label: 'A tool breaks the price code on purpose, shows which mistakes go unnoticed, and the tests gain real expected values',
        w: 24,
        h: 10.5,
        nodes: [{ ...tests, tone: 'hot' }, code, build, shop, { id: 'tool', label: 'mutation tool', x: 9.5, y: 5.6, w: 5, kind: 'pattern' }],
        hops: [
          { from: 'tool', to: 'code', label: 'SAVE10 never applies', note: 'It plants one small mistake at a time.' },
          { from: 'tool', to: 'tests', label: 'run tests', note: 'A good test should fail on the planted mistake.' },
          { from: 'tests', to: 'tool', label: 'all still pass', kind: 'error', note: 'The mistake survived, so this spot is unguarded.' },
          { at: 'tests', note: 'You add the exact total that SAVE10 must give: €27 on €30.', tag: { tests: 'expects €27' } },
          { from: 'tool', to: 'tests', label: 'run again', note: 'The same planted mistake is tried once more.' },
          { from: 'tests', to: 'tool', label: 'fails: caught', kind: 'response', note: 'The test now guards the discount. Repeat for the other survivors.', set: { tests: 'good' } },
        ],
      },
    },
    {
      id: 'more-calls',
      text: 'Add many more tests in the same style, with other carts',
      correct: false,
      why: 'New inputs can turn up crashes, and they help once each test states the right answer. Written like the ones you have, expecting only some number, they pass for wrong prices too.',
      flow: {
        label: 'More tests of the same kind also accept wrong prices',
        w: 24,
        h: 10.5,
        nodes: [{ ...tests, tone: 'hot' }, code, build, shop],
        hops: [
          { from: 'tests', to: 'code', label: '50 new carts', note: 'Big carts, small carts and odd codes are tried.' },
          { at: 'code', note: 'A later edit breaks the shipping fee.', set: { code: 'hot' }, tag: { code: 'new bug' } },
          { from: 'code', to: 'tests', label: 'wrong totals', kind: 'response', note: 'Each total is still a number, so each test is happy.' },
          { from: 'tests', to: 'build', label: 'green', kind: 'response', note: 'More tests, the same blind spot.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The wrong fee reaches shoppers.', set: { shop: 'down' } },
        ],
      },
    },
  ],
  explainSimply:
    'A teacher who only checks that every question has something written beside it will pass wrong answers. To test the teacher, you slip in a wrong answer on purpose and see whether it gets marked.',
  costs:
    'The tool runs tests once for each planted mistake, so it is slow: point it at price rules and run it at night or on changed files. Some survivors change nothing a user could see, and a person has to sort those out. It also cannot show that a rule you never wrote is missing.',
  lesson: { track: 'testing', slug: 'coverage-mutation' },
  bottleneck: 'tests',
};
