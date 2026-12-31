import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const eng: FlowNode = { id: 'eng', label: 'engineer', x: 0.3, y: 0.5, w: 4.2, h: 2, kind: 'client' };
const code: FlowNode = { id: 'code', label: 'infra code', sub: 'timeout: 30 s', x: 0.3, y: 7.5, w: 4.2, h: 2, kind: 'plain' };
const tool: FlowNode = { id: 'tool', label: 'infra tool', x: 9.5, y: 7.5, w: 5, h: 2, kind: 'worker' };
const lb: FlowNode = { id: 'lb', label: 'load balancer', sub: 'in the cloud', x: 19, y: 4, w: 4.5, h: 2, kind: 'server' };
const wiki: FlowNode = { id: 'wiki', label: 'wiki page', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'plain' };

export const handMadeChange: Scenario = {
  id: 'hand-made-change',
  title: 'The fix that vanished',
  situation:
    'The sales report kept timing out, so an engineer raised the load balancer’s time limit from 30 to 120 seconds in the cloud console. Two weeks later the report failed again, just after an unrelated change was applied with the tool that builds the infrastructure from code. The limit was back at 30 seconds, and the new figure is still wanted.',
  question: 'How do you make the new limit last?',
  problem: {
    label: 'A limit raised by hand is put back to the old figure when the infrastructure tool next runs',
    w: 24,
    h: 10,
    nodes: [eng, code, tool, lb],
    hops: [
      { from: 'eng', to: 'lb', label: 'set 120 s', note: 'The hand edit works at once.', tag: { lb: '120 s' } },
      { from: 'code', to: 'tool', label: 'says 30 s', kind: 'data', note: 'Weeks later someone runs the tool for another change.' },
      { from: 'tool', to: 'lb', label: 'set 30 s', kind: 'event', note: 'The tool makes the cloud match the files.', set: { lb: 'hot' }, tag: { lb: '30 s again' } },
    ],
  },
  options: [
    {
      id: 'wiki-note',
      text: 'Set it by hand again and note the figure in the wiki',
      correct: false,
      why: 'A hand edit is a fair quick fix while the report is failing, and a note helps people remember why. The tool does not read the wiki. Its next run puts 30 seconds back.',
      flow: {
        label: 'The limit is raised by hand and noted in a wiki, and the next run undoes it again',
        w: 24,
        h: 10,
        nodes: [eng, code, tool, lb, wiki],
        hops: [
          { from: 'eng', to: 'lb', label: 'set 120 s', note: 'The report works again.', tag: { lb: '120 s' } },
          { from: 'eng', to: 'wiki', label: 'write a note', note: 'People can read it, the tool cannot.' },
          { from: 'code', to: 'tool', label: 'says 30 s', kind: 'data', note: 'The files are unchanged.' },
          { from: 'tool', to: 'lb', label: 'set 30 s', kind: 'event', note: 'The next run undoes the edit.', set: { lb: 'hot' }, tag: { lb: '30 s again' } },
        ],
      },
    },
    {
      id: 'stop-tool',
      text: 'Stop running the tool and manage the cloud by hand',
      correct: false,
      why: 'Pausing the tool can make sense for an hour during an incident, so it does not fight you. For good, it means nobody can rebuild or review the setup. The files go stale, and the first person to run them again can undo many hand edits at once.',
      flow: {
        label: 'Without the tool the files go stale and a later run undoes many hand edits at once',
        w: 24,
        h: 10,
        nodes: [eng, code, tool, lb],
        hops: [
          { from: 'eng', to: 'lb', label: 'set 120 s', note: 'With the tool paused, the edit stays.', tag: { lb: '120 s' } },
          { from: 'eng', to: 'lb', label: 'more edits', note: 'Months of changes exist only in the console.', tag: { lb: 'unrecorded' } },
          { from: 'code', to: 'tool', label: 'old files', kind: 'data', note: 'One day someone runs it again.' },
          { from: 'tool', to: 'lb', label: 'undo all', kind: 'error', note: 'Every unrecorded change is at risk together.', set: { lb: 'hot' } },
        ],
      },
    },
    {
      id: 'code-and-drift',
      text: 'Put 120 s in the code and schedule a drift check',
      correct: true,
      why: 'Once the files say 120 seconds, the tool keeps it there. A scheduled plan, which compares the files with the real cloud without changing anything, reports the next hand edit while someone still remembers it. Read the plan before each apply too, because a check only reports and does not protect.',
      flow: {
        label: 'The files are changed to 120 seconds and a scheduled plan reports any later hand edit',
        w: 24,
        h: 10,
        nodes: [eng, code, tool, lb],
        hops: [
          { from: 'eng', to: 'code', label: 'set 120 s', note: 'The change is committed and reviewed.', tag: { code: 'now 120 s' } },
          { from: 'code', to: 'tool', label: 'says 120 s', kind: 'data', note: 'The tool now works from the new figure.' },
          { from: 'tool', to: 'lb', label: 'apply 120 s', kind: 'event', note: 'Cloud and files agree.', set: { lb: 'good' }, tag: { lb: '120 s stays' } },
          { from: 'tool', to: 'lb', label: 'daily plan', note: 'A scheduled run only compares. Any difference alerts the team.', tag: { tool: 'no drift' } },
        ],
      },
    },
  ],
  explainSimply:
    'A cleaner puts the furniture back according to a floor plan every week. If you move a chair and want it to stay, you change the plan, not just the chair.',
  costs:
    'Even an urgent fix needs a follow-up change to the files, and someone has to act on each drift report. Between checks a hand edit can still go unnoticed.',
  lesson: { track: 'devops', slug: 'ops-iac-state-drift' },
  bottleneck: 'lb',
};
