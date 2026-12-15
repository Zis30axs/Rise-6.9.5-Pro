import type { InteractionOptions, ShellActions, ShellModel, WorldAction } from './types';

/** A true result means the complete interaction, including an accepted event, was saved. */
export async function runInteraction(model: ShellModel, actions: ShellActions, action: WorldAction, options?: InteractionOptions): Promise<boolean> {
  if (model.busy) return false;
  if (actions.interact) return options ? actions.interact(action, options) : actions.interact(action);
  // Component fixtures and older hosts can still use the ordinary synchronous action path.
  actions.dispatch(action);
  return !model.notice;
}
