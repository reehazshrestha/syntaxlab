"use client";

import { Blobatar } from "@/lib/vendor/blobatar/react.js";

type UserAvatarProps = {
  username: string;
  size?: number;
  className?: string;
  animate?: "hover" | "always";
};

/** A stable animated Blobatar generated from the user's canonical username. */
export function UserAvatar({ username, size = 36, className = "", animate = "hover" }: UserAvatarProps) {
  const name = username.trim().toLowerCase();

  return (
    <Blobatar
      name={name}
      size={size}
      background="circle"
      animate={animate}
      aria-hidden="true"
      className={`shrink-0 rounded-full border border-line bg-ink/[0.04] ${className}`}
    />
  );
}
