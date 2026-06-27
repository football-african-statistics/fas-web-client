import AdminUserRow from "./AdminUserRow";
import { withRole } from "../../auth/stories/withRole";
import { ROLES } from "../../auth/config/roles";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Features/Admin/AdminUserRow",
  component: AdminUserRow,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [
    withRole(ROLES.PLATFORM_ADMIN),
    (Story) => <table style={{ width: "100%" }}><tbody><Story /></tbody></table>,
  ],
};

export default meta;

export const Default = {
  args: { user: { name: "Aliou Cissé", email: "coach@fas.africa", role: ROLES.COACH, avatar: "🧑‍💼" } },
};

export const AdminAccount = {
  args: { user: { name: "Platform Control", email: "admin@fas.africa", role: ROLES.PLATFORM_ADMIN, avatar: "🛡" } },
};
