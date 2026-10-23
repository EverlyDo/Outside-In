import { useStore } from '../state/store';

/** Stub. Character creation, emotion selection, bubble editing and preview go here. */
export function OnboardingFlow() {
  const { dispatch } = useStore();
  return (
    <section data-component="OnboardingFlow">
      <h1>Outside In</h1>
      <p>OnboardingFlow (stub)</p>
      <button onClick={() => dispatch({ type: 'ONBOARDING_DONE', session: null })}>Continue</button>
    </section>
  );
}
