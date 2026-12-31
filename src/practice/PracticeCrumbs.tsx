import { Link, useParams } from 'react-router-dom';
import stories from 'virtual:practice-index';
import layout from '../app/Layout.module.css';
import { Icon } from '../ui/Icon';
import { findScenario, findStory } from './lookup';

/** Story › scenario; nothing on /practice itself or for an unknown story. */
export function PracticeCrumbs() {
  const { story: storyId, scenario: scenarioId } = useParams();
  const story = findStory(stories, storyId);
  if (!story) return null;
  const scenario = findScenario(story, scenarioId);

  return (
    <nav aria-label="Breadcrumb" className={layout.crumbs}>
      <Link to={`/practice/${story.id}`}>{story.title}</Link>
      {scenario && (
        <>
          <Icon name="chevron-right" size={12} />
          <span className={layout.crumbCurrent}>{scenario.title}</span>
        </>
      )}
    </nav>
  );
}
