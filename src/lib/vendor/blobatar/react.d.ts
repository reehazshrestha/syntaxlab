import type { JSX, SVGProps } from "react";

export type BlobatarProps = Omit<SVGProps<SVGSVGElement>, "viewBox" | "children"> & {
  name: string;
  size?: number;
  background?: "squircle" | "circle" | "square" | false;
  animate?: "hover" | "always" | false;
};

export declare function Blobatar(props: BlobatarProps): JSX.Element;
