import AcademiesPage from "./AcademiesPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Academies/AcademiesPage",
  component: AcademiesPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};

export default meta;

export const Default = {};
