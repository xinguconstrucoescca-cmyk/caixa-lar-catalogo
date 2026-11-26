// Logo served from public folder for better LCP
// WebP 480 px (~20 KB) — o PNG original tinha 176 KB e era baixado em toda visita.
const caixaAquiLogo = "/caixa-aqui-logo-480.webp";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-12 md:h-14",
  md: "h-16 md:h-20",
  lg: "h-20 md:h-28",
};

const dimensionMap = {
  sm: { width: 84, height: 56 },
  md: { width: 120, height: 80 },
  lg: { width: 168, height: 112 },
};

export function Logo({ size = "sm", className = "" }: LogoProps) {
  const dimensions = dimensionMap[size];
  return (
    <div className={`bg-white rounded-lg p-2 ${className}`}>
      <img
        src={caixaAquiLogo}
        alt="CAIXA aqui - Catálogo de Imóveis"
        className={`object-contain ${sizeMap[size]}`}
        width={dimensions.width}
        height={dimensions.height}
      />
    </div>
  );
}
