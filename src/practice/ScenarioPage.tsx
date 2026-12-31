import { useParams } from 'react-router-dom';
import { accent } from '../app/accent';
import { NotFound } from '../app/NotFound';
import pages from '../app/pages.module.css';
import { InlineCode } from '../ui/InlineCode';
import { findScenario, findStory, scenarioKey } from './lookup';
import { ScenarioPlayer } from './ScenarioPlayer';
import { stories } from './stories';
import { useHeadingFocus } from './useHeadingFocus';
import s from './practice.module.css';

export function ScenarioPage() {
  const { story: storyId, scenario: scenarioId } = useParams();
  const heading = useHeadingFocus(scenarioId);
  const story = findStory(stories, storyId);
  if (!story) return <NotFound what="story" />;
  const scenario = findScenario(story, scenarioId);
  if (!scenario) return <NotFound what="scenario" />;

  return (
    <div className={s.scenarioPage} style={accent(story.color)}>
      <p className={s.kicker}>
        {story.title} · Scenario {story.scenarios.indexOf(scenario) + 1} of {story.scenarios.length}
      </p>
      <h1 ref={heading} tabIndex={-1} className={pages.trackTitle}>{scenario.title}</h1>
      <p className={s.situation}><InlineCode text={scenario.situation} /></p>
      <ScenarioPlayer
        key={scenarioKey(story.id, scenario.id)}
        story={story}
        scenario={scenario}
      />
    </div>
  );
}
