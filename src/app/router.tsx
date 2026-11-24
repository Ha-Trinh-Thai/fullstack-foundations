import type { RouteObject } from 'react-router-dom';
import { Layout } from './Layout';
import { HomePage } from './HomePage';
import { TrackPage } from './TrackPage';
import { NotFound } from './NotFound';
import { LessonPage } from '../lesson/LessonPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ':track', element: <TrackPage /> },
      { path: ':track/:lesson', element: <LessonPage /> },
      { path: ':track/:lesson/:step', element: <LessonPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
