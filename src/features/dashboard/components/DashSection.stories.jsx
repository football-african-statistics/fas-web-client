import DashSection from "./DashSection";
import DashInfoRow from "./DashInfoRow";
import { Card, CardBody } from "../../../components/atoms/Card";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Dashboard/DashSection",
  component: DashSection,
  tags: ["autodocs"],
  parameters: { layout: "padded" },
  decorators: [(Story) => <div className="fas" style={{ width: 640 }}><Story /></div>],
};

export default meta;

export const Default = {
  args: {
    id: "billing",
    title: "Subscription",
    icon: "credit-card",
    children: (
      <Card><CardBody>
        <DashInfoRow label="Plan">Player Package 1 · €25/yr</DashInfoRow>
        <DashInfoRow label="Status">Active</DashInfoRow>
      </CardBody></Card>
    ),
  },
};

export const WithActions = {
  args: {
    id: "profile",
    title: "My Profile",
    icon: "user",
    actions: <button className="dash-btn dash-btn-g">Edit profile</button>,
    children: <Card><CardBody>Profile details…</CardBody></Card>,
  },
};
