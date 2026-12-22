export interface MediaPlayerTrack {
  id: string;
  title: string;
  cover: string;
  alt: string;
  /** Frequencies in Hz for the sustained chord bed. */
  chord: number[];
  /** One note per half beat, repeated across the loop. */
  melody: number[];
  /** Beats per minute for the generated loop. */
  bpm: number;
}

export const mediaPlayerTracks: MediaPlayerTrack[] = [
  {
    id: "morning-tide",
    title: "Morning tide",
    cover: "/media/photos/sea-at-dusk.jpg",
    alt: "A calm sea at dusk with a low island on the horizon",
    chord: [110, 164.81, 220, 261.63],
    melody: [440, 523.25, 659.25, 523.25, 440, 392, 329.63, 392],
    bpm: 72,
  },
  {
    id: "glass-garden",
    title: "Glass garden",
    cover: "/media/photos/glass-carafe.jpg",
    alt: "A glass carafe catching soft daylight",
    chord: [130.81, 196, 261.63, 329.63],
    melody: [392, 523.25, 659.25, 783.99, 659.25, 523.25, 493.88, 523.25],
    bpm: 80,
  },
  {
    id: "after-the-rain",
    title: "After the rain",
    cover: "/media/photos/terracotta-waves.jpg",
    alt: "Terracotta waves folding in warm light",
    chord: [146.83, 220, 293.66, 349.23],
    melody: [293.66, 349.23, 440, 587.33, 523.25, 440, 349.23, 293.66],
    bpm: 64,
  },
];
