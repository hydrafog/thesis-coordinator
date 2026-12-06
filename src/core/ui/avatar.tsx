"use client";

import React, { useState } from "react";
import Image from "next/image";

const CLEAN_EYES =
  "variant2W12,variant4W12,variant5W12,variant6W12,variant7W12,variant8W12,variant9W12";
const CLEAN_MOUTHS = "variant1,variant2,variant3,variant4";
const SHAPE_COLORS = "3569a8,c86b52,5d8a72,c7923e,7d618f,4d7c8a";
const BG_COLORS = "ebf2fa,f6eae4,e6f1eb,f7f0e0,efeaf4,e6f0f2";

const AVATAR_SIZES = {
  sm: 28,
  md: 36,
  lg: 44,
} as const;

export type AvatarSize = keyof typeof AVATAR_SIZES;

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) {
    return "?";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const first = parts[0][0] ?? "";
  const last = parts[parts.length - 1]?.[0] ?? "";
  return `${first}${last}`.toUpperCase();
}

export function avatarUrl(name: string): string {
  const seed = encodeURIComponent(name.trim() || "Thesara");
  return `https://api.dicebear.com/9.x/thumbs/svg?seed=${seed}&eyes=${CLEAN_EYES}&mouth=${CLEAN_MOUTHS}&shapeColor=${SHAPE_COLORS}&backgroundColor=${BG_COLORS}&radius=12`;
}

export interface AvatarProps {
  name: string;
  size?: AvatarSize;
  className?: string;
}

export function Avatar({ name, size = "md", className = "" }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const px = AVATAR_SIZES[size];
  const sizeClass = size === "md" ? "" : `avatar--${size}`;
  const classes = ["avatar", sizeClass, className].filter(Boolean).join(" ");

  if (failed) {
    return (
      <span className={classes} aria-hidden="true">
        {getInitials(name)}
      </span>
    );
  }

  return (
    <Image
      className={classes}
      src={avatarUrl(name)}
      alt=""
      width={px}
      height={px}
      unoptimized
      onError={() => setFailed(true)}
    />
  );
}
