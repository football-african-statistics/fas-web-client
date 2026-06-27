import AfricaMap from "./AfricaMap";

/**
 * The interactive 3D globe (react-globe.gl). It fetches a world GeoJSON dataset
 * on mount, so in Storybook it briefly shows the loading state before rendering.
 * @type { import('@storybook/react').Meta }
 */
const meta = {
  title: "Features/Map/AfricaMap",
  component: AfricaMap,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div className="fas" style={{ height: "80vh", background: "var(--bg2)" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

export const Default = {};
