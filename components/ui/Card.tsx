import * as React from "react";
import clsx from "clsx";

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  hover?: boolean;
};

export function Card({ className, hover = true, ...props }: CardProps) {
  return (
    <div
      className={clsx(
        "bg-[var(--bg-card)] rounded-[var(--radius-lg)] p-6",
        "shadow-[var(--shadow-card)] transition-all duration-250",
        hover && "hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5",
        className,
      )}
      {...props}
    />
  );
}
