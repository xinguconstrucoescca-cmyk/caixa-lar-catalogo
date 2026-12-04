import { EMPRESA } from "@/lib/empresa";

// WebP 480 × 99 px, servido da pasta public para não atrasar o LCP. Sem nome de
// empresa: a identificação do correspondente fica no rodapé.
interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-9 md:h-10",
  md: "h-12 md:h-14",
  lg: "h-14 md:h-16",
};

const dimensionMap = {
  sm: { width: 194, height: 40 },
  md: { width: 272, height: 56 },
  lg: { width: 349, height: 72 },
};

export function Logo({ size = "sm", className = "" }: LogoProps) {
  const dimensions = dimensionMap[size];
  return (
    <div className={`bg-white rounded-lg px-2 py-1 ${className}`}>
      <img
        src={EMPRESA.logo}
        alt="Catálogo de Imóveis"
        className={`object-contain ${sizeMap[size]}`}
        width={dimensions.width}
        height={dimensions.height}
      />
    </div>
  );
}
