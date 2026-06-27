import Typography from "./Typography";

/** @type { import('@storybook/react').Meta } */
const meta = {
  title: "Atoms/Typography",
  component: Typography,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: "#050B14" }],
    },
  },
  argTypes: {
    variant: {
      control: "select",
      options: ["h1", "h2", "h3", "h4", "body", "small", "caption"],
      description: "Typography scale variant",
    },
    as: {
      control: "text",
      description: "HTML element to render as (h1, h2, p, span...)",
    },
    children: { control: "text" },
    className: { control: "text" },
  },
};

export default meta;

export const H1 = {
  args: {
    variant: "h1",
    children: "Football African Statistics",
    className: "text-white",
    as: "h1",
  },
};

export const H2 = {
  args: {
    variant: "h2",
    children: "Featured Countries",
    className: "text-white",
    as: "h2",
  },
};

export const H3 = {
  args: {
    variant: "h3",
    children: "Live Competitions",
    className: "text-white",
    as: "h3",
  },
};

export const H4 = {
  args: {
    variant: "h4",
    children: "AFCON Champions",
    className: "text-white",
    as: "h4",
  },
};

export const Body = {
  args: {
    variant: "body",
    children: "The definitive big data platform for professional African football.",
    className: "text-white/70",
  },
};

export const Small = {
  args: {
    variant: "small",
    children: "16 clubs · Elite One · 5+ AFCON",
    className: "text-white/50",
  },
};

export const Caption = {
  args: {
    variant: "caption",
    children: "© 2026 FAS Ltd. All rights reserved.",
  },
};

export const AllVariants = {
  render: () => (
    <div style={{ background: "#050B14", padding: "24px", borderRadius: "12px", display: "flex", flexDirection: "column", gap: "12px", minWidth: "400px" }}>
      {[
        { variant: "h1", label: "h1 — Football African Statistics", className: "text-white" },
        { variant: "h2", label: "h2 — Featured Countries", className: "text-white" },
        { variant: "h3", label: "h3 — Live Competitions", className: "text-[#00D46A]" },
        { variant: "h4", label: "h4 — AFCON Champions", className: "text-[#FFB800]" },
        { variant: "body", label: "body — The definitive platform for African football.", className: "text-white/70" },
        { variant: "small", label: "small — 16 clubs · Elite One · 5+ AFCON", className: "text-white/50" },
        { variant: "caption", label: "caption — © 2026 FAS Ltd.", className: "" },
      ].map(({ variant, label, className }) => (
        <Typography key={variant} variant={variant} className={className}>
          {label}
        </Typography>
      ))}
    </div>
  ),
};
