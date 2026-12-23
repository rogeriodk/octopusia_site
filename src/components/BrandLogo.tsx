import Image from "next/image";

/** Polvo da marca. Os tons ficam sobre o vermelho e aparecem conforme a camuflagem (ver Camuflagem.tsx). */
export function Polvo({ size, className = "", priority = false, fixo = false }: { size: number; className?: string; priority?: boolean; fixo?: boolean }) {
  return (
    <span className={`polvo ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      <Image
        src="/brand/octopus-ia-icone-160.png"
        alt=""
        width={size}
        height={size}
        unoptimized
        priority={priority}
        className={fixo ? undefined : "polvoBase"}
      />
      {!fixo && [1, 2, 3, 4, 5].map((n) => <i key={n} className={`polvoTom polvoTom${n}`} />)}
    </span>
  );
}

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brandMark${compact ? " compact" : ""}`}>
      <Polvo size={compact ? 30 : 34} className="officialLogo" priority={!compact} />
      <span className="brandWord">Octopus <b>IA</b></span>
    </span>
  );
}
