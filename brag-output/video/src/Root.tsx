import { Composition } from "remotion";
import { SyntaxLab } from "./SyntaxLab";

export const Root: React.FC = () => {
  return (
    <Composition
      id="SyntaxLab"
      component={SyntaxLab}
      durationInFrames={900}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
