import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const tests: FlowNode = { id: 'tests', label: 'tests', x: 0.5, y: 1, kind: 'worker' };
const fake: FlowNode = { id: 'fake', label: 'payment fake', sub: 'written by hand', x: 9.5, y: 1, w: 5, kind: 'plain' };
const pay: FlowNode = { id: 'pay', label: 'payment company', sub: 'test and live', x: 18, y: 1, w: 5.5, kind: 'external' };
const build: FlowNode = { id: 'build', label: 'build', x: 0.5, y: 7.5, kind: 'worker' };
const shop: FlowNode = { id: 'shop', label: 'shop', x: 18.5, y: 7.5, w: 4.5, kind: 'server' };

export const outdatedFake: Scenario = {
  id: 'outdated-fake',
  title: 'Paid, but still waiting',
  situation:
    'Since this morning, paid orders stay “pending”: the payment company now answers `state: "paid"` where it used to say `status: "paid"`. The build is green, because the tests never call the company and use a fake, a hand-written stand-in, that still says `status`. The company will not run your tests or join your tools, but it offers a test environment you may call, which usually gets changes before the live one.',
  question:
    'You will patch the code today. What stops the next change like this from slipping past the tests?',
  problem: {
    label: 'The tests agree with an old stand-in, the build is green, and the live shop cannot read the new answer',
    w: 24,
    h: 10.5,
    nodes: [tests, fake, pay, build, shop],
    hops: [
      { at: 'pay', note: 'The company renames a field in its answer.', tag: { pay: 'now says state' } },
      { from: 'tests', to: 'fake', label: 'charge', note: 'The tests ask the stand-in, not the company.' },
      { from: 'fake', to: 'tests', label: 'status: paid', kind: 'response', note: 'The stand-in gives the old answer, and the code reads it happily.', tag: { fake: 'old answer' } },
      { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'Nothing in the build knows what the company says today.', set: { build: 'good' } },
      { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The shop runs code that only understands the old answer.' },
      { from: 'pay', to: 'shop', label: 'state: paid', kind: 'error', note: 'The shop finds no `status`, so paid orders stay pending.', set: { shop: 'down' }, tag: { shop: 'stuck orders' } },
    ],
  },
  options: [
    {
      id: 'more-tests',
      text: 'Write many more payment tests that use the same fake',
      correct: false,
      why: 'More tests help when your own logic has untried cases, such as a declined card. They cannot help here: every one of them asks the fake, and the fake only knows what a developer once wrote into it.',
      flow: {
        label: 'Many new tests agree with the old fake, so the next change reaches the shop',
        w: 24,
        h: 10.5,
        nodes: [tests, fake, pay, build, shop],
        hops: [
          { from: 'tests', to: 'fake', label: '40 new cases', note: 'Declines, refunds and retries are all tried against the fake.' },
          { at: 'pay', note: 'Later, the company changes another field.', tag: { pay: 'new answer' } },
          { from: 'fake', to: 'tests', label: 'old answers', kind: 'response', note: 'The fake has not heard of the change.' },
          { from: 'tests', to: 'build', label: 'all pass', kind: 'response', note: 'Forty more green tests, all resting on the same guess.' },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The shop meets the real answer first, in front of shoppers.', set: { shop: 'down' }, tag: { shop: 'broken again' } },
        ],
      },
    },
    {
      id: 'coverage-target',
      text: 'Raise the coverage target for all the payment code to 100%',
      correct: false,
      why: 'A higher target can push the team to test error paths that no test reaches today. It measures your own code, though, not what the company sends. The new tests would use the same fake and pass.',
      flow: {
        label: 'The coverage target is met with the old fake, and the next change still reaches the shop',
        w: 24,
        h: 10.5,
        nodes: [tests, fake, pay, build, shop],
        hops: [
          { from: 'build', to: 'tests', label: 'need 100%', note: 'The build now fails until every line of payment code runs in a test.' },
          { from: 'tests', to: 'fake', label: 'new cases', note: 'The team adds cases, using the fake they already have.' },
          { from: 'tests', to: 'build', label: '100%, all pass', kind: 'response', note: 'The target is met. Nobody has asked the company anything.' },
          { at: 'pay', note: 'Later, the company changes another field.', tag: { pay: 'new answer' } },
          { from: 'build', to: 'shop', label: 'release', kind: 'event', note: 'The build is still green, and the shop cannot read the answer.', set: { shop: 'down' }, tag: { shop: 'broken again' } },
        ],
      },
    },
    {
      id: 'shared-contract',
      text: 'Check the fake and the real service against one contract',
      correct: true,
      why: 'A contract is a written list of what your shop relies on, such as “there is a `state` field, and a successful payment says `paid`”. The build checks the fake against it, and a nightly job checks a real reply from the company’s test environment against the same list. If something on the list changes there, the job fails, although the company never takes part. The lesson shows the fuller form, where the other side checks the contract too.',
      flow: {
        label: 'One list of expected fields is checked against the fake and against the test environment of the payment company',
        w: 24,
        h: 10.5,
        nodes: [tests, fake, pay, build, shop, { id: 'contract', label: 'contract', sub: 'fields you rely on', x: 9.5, y: 5.6, w: 5, kind: 'pattern' }],
        hops: [
          { from: 'contract', to: 'fake', label: 'every build', note: 'The fake must give what the list says, so tests rest on an agreed shape.' },
          { from: 'contract', to: 'pay', label: 'every night', note: 'The same list is checked against a real reply from the test environment.' },
          { from: 'pay', to: 'contract', label: 'field renamed', kind: 'error', note: 'Next time, suppose the new shape appears there before it goes live.', set: { contract: 'hot' } },
          { from: 'contract', to: 'build', label: 'nightly job fails', kind: 'event', note: 'The team hears the next morning, with the field named.' },
          { from: 'build', to: 'shop', label: 'fixed release', kind: 'response', note: 'They release code that accepts both the old and the new answer before the live change, then update the list and the fake.', set: { shop: 'good', contract: 'good' }, tag: { shop: 'orders paid' } },
        ],
      },
    },
  ],
  explainSimply:
    'You rehearse a phone order with a friend who plays the supplier. If the real supplier starts answering differently, your friend does not know, and the rehearsal still goes well. So you write down what you expect to hear, and check both your friend and the real supplier against that note.',
  costs:
    'You must keep the list up to date, and run a job that depends on someone else’s test environment, which is sometimes down. It only warns you in time if the company shows changes there first. A change made straight to live is noticed only by watching production, so keep an alert on orders stuck as pending.',
  lesson: { track: 'testing', slug: 'contract-testing' },
  bottleneck: 'shop',
};
