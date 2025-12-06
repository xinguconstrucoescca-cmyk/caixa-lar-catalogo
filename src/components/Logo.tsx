import caixaAquiLogo from "@/assets/caixa-aqui-logo.png";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeMap = {
  sm: "h-8 md:h-10",
  md: "h-12 md:h-16",
  lg: "h-16 md:h-24",
};

export function Logo({ size = "sm", className = "" }: LogoProps) {
  return (
    <img
      src={caixaAquiLogo}
      alt="CAIXA aqui - Catálogo de Imóveis"
      className={`object-contain ${sizeMap[size]} ${className}`}
    />
  );
}
