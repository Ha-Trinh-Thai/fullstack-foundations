import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import stories from 'virtual:practice-index';
import { accent } from '../app/accent';
import layout from '../app/Layout.module.css';
import { Icon } from '../ui/Icon';
import { scenarioKey, solvedCount } from './lookup';
import { usePractice } from './practice-progress';
import s from './practice.module.css';

export function PracticeSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { story: currentStory, scenario: currentScenario } = useParams();
  const { progress } = usePractice();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  // Navigating to a story always opens it.
  useEffect(() => {
    if (currentStory) setOpen((o) => ({ ...o, [currentStory]: true }));
  }, [currentStory]);

  // Until touched: the current story is open, and so is a lone story on /practice.
  const isOpen = (id: string) =>
    open[id] ?? (currentStory ? id === currentStory : stories.length === 1);

  return (
    <nav aria-label="Practice" className={layout.nav}>
      {stories.length === 0 && <div className={layout.navEmpty}>coming soon</div>}
      {stories.map((story) => {
        const solved = solvedCount(story, progress);
        const expanded = isOpen(story.id);
        const panelId = `practice-nav-${story.id}`;
        return (
          <div key={story.id} style={accent(story.color)}>
            <button
              type="button"
              className={layout.navTrackBtn}
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setOpen((o) => ({ ...o, [story.id]: !expanded }))}
            >
              <span className={layout.chev} aria-hidden>
                <Icon name={expanded ? 'chevron-down' : 'chevron-right'} size={14} />
              </span>
              <span className={s.navStoryTitle}>{story.title}</span>
              <span className={layout.moduleCount} aria-hidden>
                {solved}/{story.scenarios.length}
              </span>
              <span className={layout.srOnly}>
                , {solved} of {story.scenarios.length} solved
              </span>
            </button>
            <div id={panelId} role="group" aria-label={story.title} hidden={!expanded}>
              <Link
                to={`/practice/${story.id}`}
                className={layout.navLesson}
                aria-current={story.id === currentStory && !currentScenario ? 'page' : undefined}
                onClick={onNavigate}
              >
                <span className={layout.mark} aria-hidden />
                <span className={layout.navLessonTitle}>
                  Overview <span className={layout.srOnly}>of {story.title}</span>
                </span>
              </Link>
              {story.scenarios.map((scenario) => {
                const done = !!progress[scenarioKey(story.id, scenario.id)]?.solved;
                const current = story.id === currentStory && scenario.id === currentScenario;
                return (
                  <Link
                    key={scenario.id}
                    to={`/practice/${story.id}/${scenario.id}`}
                    className={layout.navLesson}
                    data-done={String(done)}
                    aria-current={current ? 'page' : undefined}
                    onClick={onNavigate}
                  >
                    <span className={layout.mark} aria-hidden>
                      <Icon name={done ? 'circle-check' : 'circle'} size={14} />
                    </span>
                    <span className={layout.navLessonTitle}>{scenario.title}</span>
                    {done && <span className={layout.srOnly}>, solved</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
