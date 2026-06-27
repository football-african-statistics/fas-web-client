import MembershipPage from "./MembershipPage";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Membership/MembershipPage",
  component: MembershipPage,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [(Story) => <div className="fas"><Story /></div>],
};
export default meta;
export const Default = {};
