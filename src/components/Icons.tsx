type IconProps = React.SVGProps<SVGSVGElement> & { size?: number };

function Icon({ size = 20, children, strokeWidth = 1.9, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      {children}
    </svg>
  );
}

export const ArrowRight = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 12h15M13.5 6l6 6-6 6" />
  </Icon>
);

export const ChevronDown = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6 9.5 6 6 6-6" />
  </Icon>
);

export const Globe = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c2.6 2.5 4 5.6 4 9s-1.4 6.5-4 9c-2.6-2.5-4-5.6-4-9s1.4-6.5 4-9z" />
  </Icon>
);

export const Menu = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7.5h16M4 12h16M4 16.5h16" />
  </Icon>
);

export const Close = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Icon>
);

/** A solid play triangle, nudged right so it looks centred in a circle. */
export const Play = (p: IconProps) => (
  <Icon fill="currentColor" stroke="none" {...p}>
    <path d="M8.5 5.3v13.4a1 1 0 0 0 1.53.85l10.3-6.7a1 1 0 0 0 0-1.7l-10.3-6.7a1 1 0 0 0-1.53.85z" />
  </Icon>
);

/** Two solid bars. */
export const Pause = (p: IconProps) => (
  <Icon fill="currentColor" stroke="none" {...p}>
    <rect x="6" y="5" width="4" height="14" rx="1.2" />
    <rect x="14" y="5" width="4" height="14" rx="1.2" />
  </Icon>
);

export const People = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="8.2" r="3" />
    <path d="M6.5 20v-.8a5.5 5.5 0 0 1 11 0V20" />
    <circle cx="4.6" cy="10.6" r="2" />
    <circle cx="19.4" cy="10.6" r="2" />
    <path d="M1.5 18.6v-.3a3.3 3.3 0 0 1 3.3-3.3M22.5 18.6v-.3a3.3 3.3 0 0 0-3.3-3.3" />
  </Icon>
);

export const Rosette = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="9" r="5.6" />
    <circle cx="12" cy="9" r="2.1" />
    <path d="M8.6 13.6 7 21l5-2.6 5 2.6-1.6-7.4" />
  </Icon>
);

export const Pencil = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20l1.1-4.3L16.6 4.2a2.05 2.05 0 0 1 2.9 0l.3.3a2.05 2.05 0 0 1 0 2.9L8.3 18.9 4 20z" />
    <path d="m14.6 6.2 3.2 3.2" />
  </Icon>
);

export const Bars = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 20v-5.5M12 20V9.5M19 20V4" />
    <path d="M3.5 9.5C7 9 10 7 12 3.5" opacity="0.55" />
  </Icon>
);

export const TrendUp = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 16.5 9.5 11l3.5 3.5 7-7M14.5 7.5H20V13" />
  </Icon>
);

export const Check = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const Alert = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.4v.1" />
  </Icon>
);

export const Info = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5.5M12 7.6v.1" />
  </Icon>
);

export const Eye = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

export const EyeOff = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.6 3.4M6.2 7.3A15.6 15.6 0 0 0 2.5 12S6 18.5 12 18.5a9.3 9.3 0 0 0 4.5-1.2" />
    <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17" />
  </Icon>
);

export const Bolt = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13.2 2.5 5 13.6h6l-1 7.9 8.2-11.1h-6l1-7.9z" />
  </Icon>
);

export const Layers = (p: IconProps) => (
  <Icon {...p}>
    <path d="m12 3.5 8.5 4.5-8.5 4.5L3.5 8 12 3.5z" />
    <path d="m3.5 12.2 8.5 4.5 8.5-4.5M3.5 16.2l8.5 4.5 8.5-4.5" />
  </Icon>
);

export const ShieldCheck = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3 4.8 5.9v5.7c0 4.5 3 8 7.2 9.4 4.2-1.4 7.2-4.9 7.2-9.4V5.9L12 3z" />
    <path d="m8.9 12 2.2 2.2 4.1-4.5" />
  </Icon>
);

export const Trash = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 6.5h15M9.5 6.5V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3v1.7" />
    <path d="m6.5 6.5.8 12.2c.1 1 .9 1.8 1.9 1.8h5.6c1 0 1.8-.8 1.9-1.8l.8-12.2M10.2 10.5v6M13.8 10.5v6" />
  </Icon>
);

export const Envelope = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2.2" />
    <path d="m4.2 7 7.8 6 7.8-6" />
  </Icon>
);

export const Inbox = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3.5 13.5 6 5.5h12l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5H5a1.5 1.5 0 0 1-1.5-1.5v-5z" />
    <path d="M3.5 13.5h5l1.2 2.5h4.6l1.2-2.5h5" />
  </Icon>
);

export const Calendar = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Icon>
);

export const Chat = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 5h14a1.5 1.5 0 0 1 1.5 1.5V15a1.5 1.5 0 0 1-1.5 1.5h-8L6.5 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6.5A1.5 1.5 0 0 1 5 5z" />
    <path d="M8 9.5h8M8 12.5h5" />
  </Icon>
);

export const Euro = (p: IconProps) => (
  <Icon {...p}>
    <path d="M18 7.2a6.5 6.5 0 1 0 0 9.6" />
    <path d="M4.5 10.3h9M4.5 13.7h9" />
  </Icon>
);

export const UserCheck = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="9.5" cy="8" r="3.5" />
    <path d="M3.5 20v-.6a6 6 0 0 1 9.3-5" />
    <path d="m14.8 17.2 2.2 2.2 4-4.6" />
  </Icon>
);

export const DragArrows = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7.5 8 3.5 12l4 4M16.5 8l4 4-4 4M3.5 12h17" />
  </Icon>
);
