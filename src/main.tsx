import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MDXProvider } from '@mdx-js/react';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import { routes } from './app/router';
import { mdxComponents } from './mdx/components';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles/tokens.css';
import './styles/global.css';
import './mdx/code.css';

const router = createHashRouter(routes);

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <MDXProvider components={mdxComponents}>
      <RouterProvider router={router} />
    </MDXProvider>
  </StrictMode>,
);
