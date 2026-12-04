// Icônes fines dessinées en SVG (trait de 1,6), cohérentes entre elles.
//   <Icon name="bell" size={22} color={colors.text} />
import Svg, { Circle, Path, Rect } from 'react-native-svg';

const PATHS = {
  home: <Path d="M4 11l8-6.5 8 6.5v8.2a.8.8 0 0 1-.8.8H15v-5.5H9V20H4.8a.8.8 0 0 1-.8-.8z" />,
  pulse: <Path d="M3 12h4l2.2-6 4.6 12 2.2-6h5" />,
  compass: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M15.5 8.5l-2.2 4.8-4.8 2.2 2.2-4.8z" />
    </>
  ),
  check: (
    <>
      <Rect x="4" y="4" width="16" height="16" rx="5" />
      <Path d="M8.5 12.2l2.4 2.4 4.6-5" />
    </>
  ),
  user: (
    <>
      <Circle cx="12" cy="8.8" r="3.8" />
      <Path d="M4.8 20c1.3-3.6 4-5 7.2-5s5.9 1.4 7.2 5" />
    </>
  ),
  bell: (
    <>
      <Path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z" />
      <Path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
    </>
  ),
  plus: <Path d="M12 5v14M5 12h14" />,
  chevronLeft: <Path d="M14.5 5.5L8 12l6.5 6.5" />,
  moon: <Path d="M18.5 14.5A7 7 0 0 1 9.5 5.5a7 7 0 1 0 9 9z" />,
  chevronRight: <Path d="M9.5 5.5L16 12l-6.5 6.5" />,
  chart: <Path d="M5 19V11M10 19V6M15 19v-5M20 19V9M3.5 19.5h17" />,
  heart: <Path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z" />,
  sliders: <Path d="M5 7h9M18 7h1M5 17h3M12 17h7M16 5v4M10 15v4" />,
  shield: <Path d="M12 3.5l7 2.8v5.4c0 4.3-3 7.6-7 8.8-4-1.2-7-4.5-7-8.8V6.3z" />,
  globe: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M3.5 12h17M12 3.5c2.4 2.6 3.5 5.4 3.5 8.5s-1.1 5.9-3.5 8.5c-2.4-2.6-3.5-5.4-3.5-8.5s1.1-5.9 3.5-8.5z" />
    </>
  ),
  logout: <Path d="M10 5.5H6.5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1H10M14 8l4 4-4 4M18 12H9.5" />,
  palette: (
    <>
      <Path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.2 0 1.8-.9 1.4-1.9-.5-1.2.3-2.4 1.6-2.4h1.6a3.9 3.9 0 0 0 3.9-3.9C20.5 7.3 16.7 3.5 12 3.5z" />
      <Circle cx="8" cy="11" r="1" />
      <Circle cx="11.5" cy="7.5" r="1" />
      <Circle cx="15.5" cy="8.5" r="1" />
    </>
  ),
};

export default function Icon({ name, size = 22, color = '#F1EADF', strokeWidth = 1.6 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </Svg>
  );
}
