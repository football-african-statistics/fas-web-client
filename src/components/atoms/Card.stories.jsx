import { Card, CardHead, CardBody } from "./Card";
import Badge from "./Badge";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: { layout: "centered" },
};

export default meta;

export const Default = {
  render: () => (
    <div className="fas" style={{ width: 360 }}>
      <Card>
        <CardHead title="Club Details" right={<Badge variant="green">Active</Badge>} />
        <CardBody>Canon Sportif de Yaoundé · Founded 1930</CardBody>
      </Card>
    </div>
  ),
};

export const BodyOnly = {
  render: () => (
    <div className="fas" style={{ width: 360 }}>
      <Card>
        <CardBody>A simple card with body content only.</CardBody>
      </Card>
    </div>
  ),
};
