import React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "secondary"
    | "tonal"
    | "outline"
    | "ghost"
    | "danger"
    | "soft-danger";
  size?: "sm" | "md" | "lg";
  icon?: React.ReactNode;
  iconOnly?: boolean;
  action?: string;
  dataId?: string;
  label?: string;
}

function buildClassName(
  variant: ButtonProps["variant"],
  size: ButtonProps["size"],
  iconOnly: boolean,
  className: string,
): string {
  const variantClass = variant ? `btn--${variant}` : "";
  const sizeClass = size && size !== "md" ? `btn--${size}` : "";
  const iconOnlyClass = iconOnly ? "btn--icon" : "";

  return ["btn", variantClass, sizeClass, iconOnlyClass, className]
    .filter(Boolean)
    .join(" ");
}

function renderContent(
  iconOnly: boolean,
  label: string | undefined,
  resolvedLabel: string | undefined,
  children: React.ReactNode,
): React.ReactNode {
  return iconOnly ? (
    <span className="sr-only">{resolvedLabel ?? children}</span>
  ) : (
    (children ?? (label ? <span>{label}</span> : null))
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      children,
      variant,
      size,
      icon,
      iconOnly = false,
      action,
      dataId,
      label,
      className = "",
      type = "button",
      disabled = false,
      title,
      ...props
    },
    ref,
  ) {
    const classes = buildClassName(variant, size, iconOnly, className);

    const resolvedLabel =
      label ?? (typeof children === "string" ? children : undefined);
    const titleText =
      title || (iconOnly && resolvedLabel ? resolvedLabel : undefined);

    return (
      <button
        ref={ref}
        className={classes}
        type={type}
        disabled={disabled}
        title={titleText}
        data-action={action}
        data-id={dataId}
        {...props}
      >
        {icon}
        {renderContent(iconOnly, label, resolvedLabel, children)}
      </button>
    );
  },
);
