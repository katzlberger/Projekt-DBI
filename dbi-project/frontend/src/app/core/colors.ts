const COLORS: Record<string, string> = {
  red: '#d62839', rot: '#d62839',
  white: '#f3efe6', weiss: '#f3efe6', 'weiß': '#f3efe6',
  yellow: '#f5c518', gelb: '#f5c518',
  pink: '#f48fb1', rosa: '#f48fb1',
  orange: '#f58a1f',
  purple: '#8e5bd1', lila: '#8e5bd1', violett: '#8e5bd1',
  blue: '#4c7bd9', blau: '#4c7bd9',
  green: '#5aa469', gruen: '#5aa469', 'grün': '#5aa469'
};

/** Maps a flower colour name from the database to a CSS colour. */
export function colorToCss(name: string | null | undefined): string {
  return COLORS[(name ?? '').trim().toLowerCase()] ?? '#9aa59b';
}
