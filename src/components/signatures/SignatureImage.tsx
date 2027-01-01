import React from "react";

interface SignatureImageProps {
  src?: string | null;
  alt: string;
  maxHeightPx?: number;
  maxWidthPx?: number;
  align?: "left" | "center" | "right";
}

export const SignatureImage: React.FC<SignatureImageProps> = ({
  src,
  alt,
  maxHeightPx = 60,
  maxWidthPx = 180,
  align = "center",
}) => {
  if (!src) return null;

  const justify =
    align === "left" ? "justify-start" : align === "right" ? "justify-end" : "justify-center";

  return (
    <div
      className={`flex ${justify} items-end w-full pointer-events-none select-none`}
      style={{ minHeight: `${maxHeightPx}px` }}
    >
      <img
        src={src}
        alt={alt}
        style={{
          maxHeight: `${maxHeightPx}px`,
          maxWidth: `${maxWidthPx}px`,
          width: "auto",
          height: "auto",
          objectFit: "contain",
        }}
        className="block"
      />
    </div>
  );
};
