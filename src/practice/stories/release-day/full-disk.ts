import type { FlowNode } from '../../../diagram/flow/Flow';
import type { Scenario } from '../../types';

const api: FlowNode = { id: 'api', label: 'API container', sub: 'on api-1', x: 0.3, y: 4.8, w: 4.6, h: 2, kind: 'server' };
const docker: FlowNode = { id: 'dk', label: 'Docker', x: 9.5, y: 4.8, w: 5, h: 2, kind: 'worker' };
const disk: FlowNode = { id: 'disk', label: 'disk', sub: '100 GB', x: 19, y: 4.8, w: 4.5, h: 2, kind: 'db' };
const ops: FlowNode = { id: 'ops', label: 'the team', x: 9.5, y: 0.3, w: 5, h: 2, kind: 'client' };

export const fullDisk: Scenario = {
  id: 'full-disk',
  title: 'No space left at 03:00',
  situation:
    'At 03:00 `api-1` stopped working because its 100 GB disk was full, and nearly all the growth was one file in which Docker keeps everything the API container prints. It grows by 2 GB a day, and the other files on the disk take a steady 40 GB. The team needs the recent hours on the server, and older lines are already copied to a log service.',
  question: 'What do you change so that it does not fill up again?',
  problem: {
    label: 'Everything the API prints is added to one file that grows until the disk is full',
    w: 24,
    h: 8.8,
    nodes: [api, docker, disk],
    hops: [
      { from: 'api', to: 'dk', label: 'log lines', kind: 'data', note: 'Each request prints a line.' },
      { from: 'dk', to: 'disk', label: '+2 GB a day', kind: 'data', note: 'Docker appends to the same file for as long as the container exists.', set: { disk: 'hot' } },
      { at: 'disk', note: 'The 60 GB that was free is gone after about 30 days.', set: { disk: 'down' }, tag: { disk: 'full' } },
    ],
  },
  options: [
    {
      id: 'rotate',
      text: 'Cap the log at 10 files of 100 MB and drop the oldest',
      correct: true,
      why: 'With `max-size` 100m and `max-file` 10, Docker starts a new file at 100 MB and deletes the oldest, so this log stays near 1 GB. At 2 GB a day that is about the last 12 hours. The setting only reaches containers created afterwards, so recreate this one, with the server out of the load balancer.',
      flow: {
        label: 'Docker keeps ten log files of 100 megabytes and deletes the oldest, so the disk stays mostly free',
        w: 24,
        h: 8.8,
        nodes: [api, docker, { ...disk, tone: 'hot' }, ops],
        hops: [
          { from: 'ops', to: 'dk', label: 'set the cap', kind: 'event', note: 'The limit goes into Docker’s settings, and Docker is restarted.', tag: { dk: 'max 1 GB' } },
          { from: 'ops', to: 'api', label: 'recreate', kind: 'event', note: 'A new container picks up the limit, and the old file goes with the old one.' },
          { from: 'api', to: 'dk', label: 'log lines', kind: 'data', note: 'The app prints as before.' },
          { from: 'dk', to: 'disk', label: 'rotate', kind: 'data', note: 'When the tenth file is full, the oldest is deleted.', set: { disk: 'good' }, tag: { disk: '1 GB kept' } },
        ],
      },
    },
    {
      id: 'bigger-disk',
      text: 'Move to a 400 GB disk, four times the size',
      correct: false,
      why: 'A bigger disk is a good way to buy time in an emergency, or when the data is all needed. This file has no limit, so 360 GB of free room lasts about 180 days instead of 30. Then the server stops again.',
      flow: {
        label: 'A larger disk takes six times as long to fill and then fills anyway',
        w: 24,
        h: 8.8,
        nodes: [api, docker, { ...disk, sub: '400 GB' }],
        hops: [
          { at: 'disk', note: 'There is now 360 GB of room for the log.', tag: { disk: '360 GB free' } },
          { from: 'api', to: 'dk', label: 'log lines', kind: 'data', note: 'Nothing about the logging changed.' },
          { from: 'dk', to: 'disk', label: '+2 GB a day', kind: 'data', note: 'The same file keeps growing.', set: { disk: 'hot' } },
          { at: 'disk', note: 'About 180 days later it is full again.', set: { disk: 'down' }, tag: { disk: 'full' } },
        ],
      },
    },
    {
      id: 'nightly-restart',
      text: 'Restart the API container every night at 02:00',
      correct: false,
      why: 'A nightly restart can hide a slow memory leak while someone hunts for it. A restart keeps the same container, and so the same log file with everything in it. The disk fills just as fast.',
      flow: {
        label: 'The restarted container keeps its old log file, which goes on growing',
        w: 24,
        h: 8.8,
        nodes: [api, docker, { ...disk, tone: 'hot' }, ops],
        hops: [
          { from: 'ops', to: 'api', label: 'restart', kind: 'event', note: 'The process stops and starts inside the same container.', tag: { api: 'restarted' } },
          { from: 'api', to: 'dk', label: 'log lines', kind: 'data', note: 'It prints again at the same rate.' },
          { from: 'dk', to: 'disk', label: 'same file', kind: 'data', note: 'New lines are added after the old ones.', tag: { disk: 'still growing' } },
          { at: 'disk', note: 'The disk fills on the same day as before.', set: { disk: 'down' }, tag: { disk: 'full' } },
        ],
      },
    },
  ],
  explainSimply:
    'A security camera that keeps every recording will fill any shelf. One that records over the oldest tape never does, and you still have the latest hours.',
  costs:
    'Old lines are deleted from the server, so anything you want later must already be copied elsewhere. A burst of logging shortens the hours you keep, and other things can still fill the disk, so keep an alert on it.',
  lesson: { track: 'devops', slug: 'docker-production-host' },
  bottleneck: 'disk',
};
