import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MDXProvider } from '@mdx-js/react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { routes } from './app/router';
import { mdxComponents } from './mdx/components';
import './styles/tokens.css';
import './styles/global.css';

const router = createHashRouter(routes);

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MDXProvider components={mdxComponents}>
      <RouterProvider router={router} />
    </MDXProvider>
  </StrictMode>,
);
