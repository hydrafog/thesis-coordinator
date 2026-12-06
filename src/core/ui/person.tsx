import React from "react";
import { Avatar, type AvatarSize } from "./avatar";

export interface PersonProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  sub?: string;
  size?: AvatarSize;
  avatar?: React.ReactNode;
}

export function Person({
  name,
  sub,
  size = "md",
  avatar,
  className = "",
  ...props
}: PersonProps) {
  return (
    <div className={`person ${className}`.trim()} {...props}>
      {avatar ?? <Avatar name={name} size={size} />}
      <span className="person__copy">
        <span className="person__name" title={name}>
          {name}
        </span>
        {sub ? <span className="person__sub">{sub}</span> : null}
      </span>
    </div>
  );
}
