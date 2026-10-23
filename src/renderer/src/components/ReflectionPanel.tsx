import { useStore } from '../state/store';

/** Stub. Viewpoint summary, third person sentence, line to keep, in that order. */
export function ReflectionPanel() {
  const { dispatch } = useStore();
  return (
    <section data-component="ReflectionPanel">
      <p>ReflectionPanel (stub)</p>
      <button onClick={() => dispatch({ type: 'MACHINE', event: { type: 'REFLECTION_DONE' } })}>Done</button>
    </section>
  );
}
