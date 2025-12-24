// Logo served from public folder for better LCP - optimized for web
const caixaAquiLogo = "/caixa-aqui-logo-optimized.webp";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-8 md:h-10",
  md: "h-12 md:h-16",
  lg: "h-16 md:h-24",
};

const dimensionMap = {
  sm: { width: 60, height: 40 },
  md: { width: 96, height: 64 },
  lg: { width: 144, height: 96 },
};

export function Logo({ size = "sm", className = "" }: LogoProps) {
  const dimensions = dimensionMap[size];
  return (
    <img
      src={caixaAquiLogo}
      alt="CAIXA aqui - Catálogo de Imóveis"
      className={`object-contain ${sizeMap[size]} ${className}`}
      width={dimensions.width}
      height={dimensions.height}
    />
  );
}
