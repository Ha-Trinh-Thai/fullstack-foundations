import { Link } from 'react-router-dom';
import stories from 'virtual:practice-index';
import { accent } from '../app/accent';
import s from '../app/pages.module.css';
import { solvedCount } from './lookup';
import { usePractice } from './practice-progress';
import local from './practice.module.css';

export function PracticeHome() {
  const { progress } = usePractice();

  return (
    <div className={s.homePage}>
      <h1 className={s.hero}>Practice</h1>
      <p className={s.muted}>Something is broken. Pick a fix and watch what it does.</p>
      {stories.length === 0 ? (
        <p className={s.muted}>The first story is coming soon.</p>
      ) : (
        <div className={s.cards}>
          {stories.map((story) => {
            const total = story.scenarios.length;
            const solved = solvedCount(story, progress);
            return (
              <Link
                key={story.id}
                to={`/practice/${story.id}`}
                className={s.card}
                style={accent(story.color)}
              >
                <p className={local.kicker}>{story.topic}</p>
                <h2>{story.title}</h2>
                <p className={s.muted}>{story.summary}</p>
                <p className={s.meta}>
                  {solved} / {total} solved
                </p>
                <div className={s.bar} aria-hidden>
                  <span style={{ width: total ? `${(solved / total) * 100}%` : 0 }} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
