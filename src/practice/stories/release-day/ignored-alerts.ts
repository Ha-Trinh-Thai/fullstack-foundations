import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const rules: FlowNode = { id: 'rules', label: 'alert rules', sub: 'CPU, disk, errors', x: 0.3, y: 3.5, w: 4.6, h: 2, kind: 'pattern' };
const oncall: FlowNode = { id: 'oc', label: 'on-call', sub: 'one phone', x: 19, y: 3.5, w: 4.5, h: 2, kind: 'client' };
const shop: FlowNode = { id: 'api', label: 'shop API', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'server' };
const tickets: FlowNode = { id: 'tk', label: 'ticket queue', sub: 'for working hours', x: 19, y: 0.3, w: 4.5, h: 2, kind: 'plain' };

export const ignoredAlerts: Scenario = {
  id: 'ignored-alerts',
  title: '200 alerts a night',
  situation:
    'The on-call phone gets about 200 alerts a night, such as CPU over 80% or a server that restarted and recovered. Almost none needed anyone to act. Last night checkouts began failing at 02:10, the alert for it was one more message in the pile, and nobody looked until 02:50.',
  question: 'How do you make sure the next real outage gets noticed?',
  problem: {
    label: 'Hundreds of harmless alerts bury the one alert that says checkouts are failing',
    w: 24,
    h: 10,
    nodes: [rules, oncall, shop],
    hops: [
      { from: 'rules', to: 'oc', label: '200 a night', kind: 'event', note: 'Most are about things inside the servers that sort themselves out.', tag: { oc: 'skims them' } },
      { at: 'api', note: 'At 02:10 checkouts start failing.', set: { api: 'down' } },
      { from: 'api', to: 'rules', label: 'errors rising', kind: 'data', note: 'The rule that watches failed checkouts fires.' },
      { from: 'rules', to: 'oc', label: 'one more alert', kind: 'event', note: 'It looks like all the others, and waits 40 minutes to be read.', set: { oc: 'hot' }, tag: { oc: 'missed it' } },
    ],
  },
  options: [
    {
      id: 'more-people',
      text: 'Put two more people on call each night',
      correct: false,
      why: 'More people help when the alerts are real and there are too many for one person. Here almost all are noise, so three people learn to ignore them instead of one. It also costs more people their sleep.',
      flow: {
        label: 'Three people share the same noise and the real alert is still easy to miss',
        w: 24,
        h: 10,
        nodes: [rules, { ...oncall, tone: 'hot' }, shop],
        hops: [
          { at: 'oc', note: 'Three phones now receive the alerts.', tag: { oc: '3 people' } },
          { from: 'rules', to: 'oc', label: '200 a night', kind: 'event', note: 'The alerts are no more useful than before. Each person expects another false alarm.' },
          { from: 'api', to: 'rules', label: 'errors rising', kind: 'data', note: 'The next outage begins.' },
          { from: 'rules', to: 'oc', label: 'one more alert', kind: 'event', note: 'It is still buried, and each may think another is looking.', tag: { oc: 'still buried' } },
        ],
      },
    },
    {
      id: 'symptoms',
      text: 'Alert the phone only when shoppers are affected',
      correct: true,
      why: 'The phone then rings only when checkouts fail, are very slow or do not answer at all. An alert then means real people are being hurt now, so it gets read. Things that matter but can wait, such as a disk filling over several days, become tickets. CPU and restarts stay on a dashboard to help you find the cause.',
      flow: {
        label: 'Only alerts about shoppers reach the on-call phone, and slower problems go to a ticket queue',
        w: 24,
        h: 10,
        nodes: [rules, { ...oncall, tone: 'hot' }, shop, tickets],
        hops: [
          { at: 'rules', note: 'The team asks of every rule: must someone act now? Most are deleted or turned into tickets.', tag: { rules: 'reviewed' } },
          { from: 'rules', to: 'tk', label: 'disk filling', kind: 'event', note: 'Real but slow problems wait for the working day.' },
          { from: 'api', to: 'rules', label: 'errors rising', kind: 'data', note: 'The next time checkouts fail, are very slow or get no answer for a few minutes, the rule fires.', set: { api: 'hot' } },
          { from: 'rules', to: 'oc', label: 'alert: orders fail', kind: 'error', note: 'It is the only alert that night, with a link to what to do.', set: { oc: 'good' }, tag: { oc: 'acts at once' } },
        ],
      },
    },
    {
      id: 'raise-thresholds',
      text: 'Raise every alert threshold, so only big problems reach the phone',
      correct: false,
      why: 'Raising one threshold is right when that rule is known to fire on normal behaviour. Raising all of them makes the phone quieter but also makes the checkout rule slower to fire, or blind to smaller failures. Harmless causes can still cross the higher lines.',
      flow: {
        label: 'With every threshold raised, noise continues and a smaller outage never fires an alert',
        w: 24,
        h: 10,
        nodes: [rules, { ...oncall, tone: 'hot' }, shop],
        hops: [
          { at: 'rules', note: 'All limits go up, including the one for failed checkouts, from 2% to 10%.', tag: { rules: 'all raised' } },
          { from: 'rules', to: 'oc', label: '90 a night', kind: 'event', note: 'There are fewer alerts, but most are still noise.' },
          { at: 'api', note: 'Later 6% of checkouts start failing.', set: { api: 'hot' }, tag: { api: '6% failing' } },
          { from: 'api', to: 'rules', label: '6% errors', kind: 'data', note: 'That is under the new limit, so no alert is sent.' },
          { at: 'oc', note: 'The phone says nothing about the outage.', tag: { oc: 'never told' } },
        ],
      },
    },
  ],
  explainSimply:
    'If the smoke alarm goes off every time you make toast, people stop getting up for it. Set it to go off for real smoke, and keep a note of the small jobs for the morning.',
  costs:
    'Someone has to decide what deserves a phone alert and review it every month. A symptom alert tells you that shoppers are hurting, not why, and some causes will only be seen once they start to hurt.',
  lesson: { track: 'devops', slug: 'ops-metrics-alerting' },
  bottleneck: 'oc',
};
