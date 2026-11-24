import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MDXProvider } from '@mdx-js/react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { routes } from './app/router';
import { mdxComponents } from './mdx/components';
import './styles/tokens.css';
import './styles/global.css';

const router = createHashRouter(routes, {
  future: { v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true, v7_partialHydration: true, v7_skipActionErrorRevalidation: true },
});

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MDXProvider components={mdxComponents}>
      <RouterProvider router={router} future={{ v7_startTransition: true }} />
    </MDXProvider>
  </StrictMode>,
);
