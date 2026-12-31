import { useState } from 'react';
import { useParams } from 'react-router-dom';
import stories from 'virtual:practice-index';
import { accent } from '../app/accent';
import { NotFound } from '../app/NotFound';
import layout from '../app/Layout.module.css';
import pages from '../app/pages.module.css';
import { InlineCode } from '../ui/InlineCode';
import { LoadFailed } from './LoadFailed';
import { findScenario, findStory, scenarioKey } from './lookup';
import { ScenarioPlayer } from './ScenarioPlayer';
import { useStory } from './story-loader';
import { useHeadingFocus } from './useHeadingFocus';
import s from './practice.module.css';

export function ScenarioPage() {
  const { story: storyId, scenario: scenarioId } = useParams();
  const heading = useHeadingFocus(scenarioId);
  const story = findStory(stories, storyId);
  if (!story) return <NotFound what="story" />;
  const scenario = findScenario(story, scenarioId);
  if (!scenario) return <NotFound what="scenario" />;

  // The heading comes from the index, so it is there (and can take focus) while the story loads.
  return (
    <div className={s.scenarioPage} style={accent(story.color)}>
      <p className={s.kicker}>
        {story.title} · Scenario {story.scenarios.indexOf(scenario) + 1} of {story.scenarios.length}
      </p>
      <h1 ref={heading} tabIndex={-1} className={pages.trackTitle}>{scenario.title}</h1>
      {/* The key makes each scenario start fresh, and try a failed load again. */}
      <ScenarioBody
        key={scenarioKey(story.id, scenario.id)}
        storyId={story.id}
        scenarioId={scenario.id}
      />
    </div>
  );
}

function ScenarioBody({ storyId, scenarioId }: { storyId: string; scenarioId: string }) {
  const { story, failed } = useStory(storyId);
  const [waited] = useState(!story);
  if (failed) return <LoadFailed />;
  const scenario = story && findScenario(story, scenarioId);

  return (
    <>
      {/* One element for both texts, so a screen reader hears that the wait is over. */}
      {waited && (
        <p role="status" className={scenario ? layout.srOnly : pages.muted}>
          {scenario ? 'Scenario loaded' : 'Loading…'}
        </p>
      )}
      {scenario && (
        <>
          <p className={s.situation}><InlineCode text={scenario.situation} /></p>
          <ScenarioPlayer story={story} scenario={scenario} />
        </>
      )}
    </>
  );
}
