import { Link, useParams } from 'react-router-dom';
import { accent } from '../app/accent';
import layout from '../app/Layout.module.css';
import { Icon } from '../ui/Icon';
import { scenarioKey, solvedCount } from './lookup';
import { usePractice } from './practice-progress';
import { stories } from './stories';
import s from './practice.module.css';

export function PracticeSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { story: currentStory, scenario: currentScenario } = useParams();
  const { progress } = usePractice();

  return (
    <nav aria-label="Practice" className={layout.nav}>
      {stories.length === 0 && <div className={layout.navEmpty}>coming soon</div>}
      {stories.map((story) => {
        const solved = solvedCount(story, progress);
        return (
          <div key={story.id} style={accent(story.color)}>
            <div className={s.navStory}>
              <Link
                to={`/practice/${story.id}`}
                className={`${layout.navTrackBtn} ${s.navStoryLink}`}
                aria-current={story.id === currentStory && !currentScenario ? 'page' : undefined}
                onClick={onNavigate}
              >
                {story.title}
              </Link>
              <span className={layout.moduleCount} aria-hidden>
                {solved}/{story.scenarios.length}
              </span>
              <span className={layout.srOnly}>
                {solved} of {story.scenarios.length} solved
              </span>
            </div>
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
        );
      })}
    </nav>
  );
}
