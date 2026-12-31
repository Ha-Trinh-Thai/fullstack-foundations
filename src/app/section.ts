export type Section = 'foundations' | 'practice';

/** The site's two sections: everything outside `/practice` is Foundations. */
export const sectionOf = (pathname: string): Section => {
  const path = pathname.toLowerCase(); // as the router matches
  return path === '/practice' || path.startsWith('/practice/') ? 'practice' : 'foundations';
};
