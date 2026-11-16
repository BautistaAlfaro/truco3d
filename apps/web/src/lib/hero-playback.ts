export function shouldPlayHeroVideo(input: {
  pageVisible: boolean;
  onScreen: boolean;
  prefersReducedMotion: boolean;
}): boolean {
  return input.pageVisible && input.onScreen && !input.prefersReducedMotion;
}
