import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
const DarkMode = dynamic(() => import("../components/DarkMode"), { ssr: false });

const DarkModeContainer = ({ debug = false }) => {
  const { theme, setTheme } = useTheme();

  return <DarkMode debug={debug} theme={theme} setTheme={setTheme} />;
};

export default DarkModeContainer;
