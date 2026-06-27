import { Provider } from "react-redux";
import { makeStore } from "../../../app/store/makeStore";
import { authState } from "../config/authState";

/**
 * Storybook decorator that signs the story in as a given role (or custom user)
 * by nesting a preloaded Provider — the nested store overrides the global one
 * from preview.jsx for `useSelector`. Wraps in `.fas` so design-system rules
 * apply.
 *
 *   decorators: [withRole("coach")]
 */
export const withRole = (roleOrUser) => {
  const Decorator = (Story) => (
    <Provider store={makeStore(authState(roleOrUser))}>
      <div className="fas">
        <Story />
      </div>
    </Provider>
  );
  Decorator.displayName = "WithRole";
  return Decorator;
};

export default withRole;
