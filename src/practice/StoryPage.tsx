import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import stories from 'virtual:practice-index';
import { accent, moduleNum } from '../app/accent';
import { NotFound } from '../app/NotFound';
import s from '../app/pages.module.css';
import { findStory, scenarioKey } from './lookup';
import { usePractice } from './practice-progress';
import local from './practice.module.css';
import { preloadStory } from './story-loader';
import { useHeadingFocus } from './useHeadingFocus';

export function StoryPage() {
  const { story: storyId } = useParams();
  const heading = useHeadingFocus(storyId);
  const story = findStory(stories, storyId);
  const { progress } = usePractice();
  const knownId = story?.id;
  // The reader is about to open a scenario; have it ready.
  useEffect(() => {
    if (knownId) preloadStory(knownId);
  }, [knownId]);
  if (!story) return <NotFound what="story" />;

  return (
    <div className={s.page} style={accent(story.color)}>
      <p className={local.kicker}>{story.topic}</p>
      <h1 ref={heading} tabIndex={-1} className={s.trackTitle}>{story.title}</h1>
      <p className={s.muted}>{story.intro}</p>
      <div className={s.module}>
        <ol className={s.lessonList}>
          {story.scenarios.map((scenario, i) => (
            <li key={scenario.id}>
              <span className={s.num} aria-hidden>
                {moduleNum(i)}
              </span>{' '}
              <Link to={`/practice/${story.id}/${scenario.id}`}>{scenario.title}</Link>
              {progress[scenarioKey(story.id, scenario.id)]?.solved && (
                <span className={s.badgeDone}>✓ solved</span>
              )}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
