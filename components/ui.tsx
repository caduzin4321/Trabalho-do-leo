// components/ui.tsx
import {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={
        "w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 " +
        (props.className ?? "")
      }
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={
        "w-full rounded-md border border-white/10 px-3 py-2 text-sm text-white bg-[#0C141F] focus:outline-none focus:ring-2 focus:ring-blue-500/40 " +
        (props.className ?? "")
      }
    />
  );
}

export function Button(
  props: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "danger";
  }
) {
  const { variant = "primary", className, ...rest } = props;
  const styles = {
    primary: "bg-blue-600 font-semibold text-white hover:bg-blue-700",
    secondary: "bg-slate-100 text-slate-700 hover:bg-slate-200",
    danger: "bg-red-50 text-red-600 hover:bg-red-500/25",
  }[variant];
  return (
    <button
      {...rest}
      className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${styles} ${
        className ?? ""
      }`}
    />
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${
        className ?? ""
      }`}
    >
      {children}
    </div>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-1 block text-xs font-medium text-slate-600">
      {children}
    </label>
  );
}

export function Badge({
  children,
  color,
}: {
  children: ReactNode;
  color: "green" | "red" | "slate";
}) {
  const styles = {
    green: "bg-green-500/15 text-green-300",
    red: "bg-red-50 text-red-600",
    slate: "bg-white/5 text-slate-600",
  }[color];
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles}`}
    >
      {children}
    </span>
  );
}
