import type { TenantBrand } from "@/lib/types";

function initials(name: string) {
  return name
    .replace(/\(.*?\)/g, "")
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/** Logo monogram sementara, dari warna dan teks logo tenant di database. */
export default function TenantLogo({
  tenant,
  size = 48,
  className = "",
}: {
  tenant: TenantBrand;
  size?: number;
  className?: string;
}) {
  const text = tenant.logo_text || initials(tenant.name);
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role="img"
      aria-label={`Logo ${tenant.name}`}
      className={`shrink-0 rounded-full ${className}`}
    >
      <circle cx="50" cy="50" r="50" fill={tenant.brand_color} />
      <circle cx="38" cy="34" r="30" fill="white" opacity="0.1" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="white" strokeOpacity="0.5" strokeWidth="2" strokeDasharray="3 4" />
      <text
        x="50"
        y="50"
        dy="0.35em"
        textAnchor="middle"
        fontSize={text.length >= 3 ? 28 : 36}
        fontWeight="800"
        fill="white"
        letterSpacing="-0.5"
        fontFamily="var(--font-geist-sans), system-ui, sans-serif"
      >
        {text}
      </text>
    </svg>
  );
}
