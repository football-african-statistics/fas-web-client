import PlayerPage from "./PlayerPage";

// The global MemoryRouter decorator (.storybook/preview.jsx) has no route
// matching /player/:id, so useParams().id is undefined here and this story
// renders PlayerPage's "not found" state.
/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Player/PlayerPage",
  component: PlayerPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
