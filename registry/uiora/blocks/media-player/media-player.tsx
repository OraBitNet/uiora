"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Pause, Play, SkipBack, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import { motionTokens } from "../../lib/motion-tokens";
import { mediaPlayerTracks } from "./media-player.data";
import styles from "./media-player.module.css";

const SAMPLE_RATE = 22_050;
const DURATION = 24;

function writeAscii(view: DataView, offset: number, value: string) {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(offset + index, value.charCodeAt(index));
  }
}

/** Builds a small mono WAV loop so the demo works without shipping media files. */
function createLoop(track: (typeof mediaPlayerTracks)[number]) {
  const frames = SAMPLE_RATE * DURATION;
  const dataSize = frames * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataSize, true);

  const beat = 60 / track.bpm;
  const step = beat / 2;
  let offset = 44;
  for (let frame = 0; frame < frames; frame += 1) {
    const time = frame / SAMPLE_RATE;
    const chord =
      track.chord.reduce((sum, frequency) => sum + Math.sin(2 * Math.PI * frequency * time), 0) /
      track.chord.length;
    const index = Math.floor(time / step) % track.melody.length;
    const noteTime = time % step;
    const attack = Math.min(1, noteTime / 0.02);
    const release = Math.exp(-noteTime * 3.2);
    const melody = Math.sin(2 * Math.PI * track.melody[index] * time) * attack * release;
    const tremolo = 0.72 + 0.28 * Math.sin(2 * Math.PI * 0.125 * time);
    const edge = Math.min(1, time / 0.06, (DURATION - time) / 0.06);
    const sample = (chord * 0.18 * tremolo + melody * 0.2) * Math.max(0, edge);
    view.setInt16(offset, Math.max(-1, Math.min(1, sample)) * 32_767, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

function formatTime(value: number) {
  const seconds = Math.max(0, Math.floor(value));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function percent(value: number, max: number) {
  return `${Math.min(100, Math.max(0, (value / max) * 100))}%`;
}

export function MediaPlayer() {
  const reduce = useReducedMotion() ?? false;
  const audioRef = useRef<HTMLAudioElement>(null);
  const urls = useRef<Array<string | undefined>>([]);
  const playingRef = useRef(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(0.7);
  const [muted, setMuted] = useState(false);
  const [ready, setReady] = useState(false);
  const track = mediaPlayerTracks[index];

  useEffect(() => {
    playingRef.current = playing;
  }, [playing]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    let url = urls.current[index];
    if (!url) {
      url = URL.createObjectURL(createLoop(mediaPlayerTracks[index]));
      urls.current[index] = url;
    }
    audio.src = url;
    audio.currentTime = 0;
    setTime(0);
    setReady(true);
    if (playingRef.current) {
      void audio.play().catch(() => setPlaying(false));
    }
  }, [index]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = volume;
    audio.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const update = () => setTime(audio.currentTime);
    audio.addEventListener("timeupdate", update);
    return () => {
      audio.removeEventListener("timeupdate", update);
    };
  }, []);

  useEffect(() => {
    return () => {
      urls.current.forEach((url) => {
        if (url) URL.revokeObjectURL(url);
      });
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !ready) return;
    if (playing) {
      void audio.play().catch(() => setPlaying(false));
    } else {
      audio.pause();
    }
  }, [playing, ready]);

  function toggle() {
    setPlaying((current) => !current);
  }

  function choose(next: number) {
    if (next === index) {
      const audio = audioRef.current;
      if (audio) audio.currentTime = 0;
      setTime(0);
      setPlaying(true);
      return;
    }
    setIndex(next);
    setPlaying(true);
  }

  function skip(direction: -1 | 1) {
    choose((index + direction + mediaPlayerTracks.length) % mediaPlayerTracks.length);
  }

  function seek(next: number) {
    const audio = audioRef.current;
    if (audio) audio.currentTime = next;
    setTime(next);
  }

  function changeVolume(next: number) {
    setVolume(next);
    if (muted) setMuted(false);
  }

  const currentPercent = percent(time, DURATION);
  const volumePercent = percent(volume, 1);
  const VolumeIcon = muted ? VolumeX : volume < 0.45 ? Volume1 : Volume2;

  return (
    <section className={styles.player} aria-label="Audio player">
      {/* biome-ignore lint/a11y/useMediaCaption: the generated instrumental loop has no speech to caption. */}
      <audio ref={audioRef} preload="auto" loop />
      <div className={styles.cover}>
        <AnimatePresence initial={false}>
          <motion.div
            key={track.id}
            className={styles.coverImage}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={
              reduce
                ? { duration: motionTokens.duration.instant }
                : { duration: motionTokens.duration.considered, ease: [...motionTokens.ease.standard] }
            }
          >
            <img src={track.cover} alt={track.alt} loading="lazy" decoding="async" />
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={styles.nowPlaying}>
        <div className={styles.titleClip}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={track.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: "0.45em", filter: "blur(4px)" }}
              animate={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: "-0.35em", filter: "blur(2px)" }}
              transition={
                reduce
                  ? { duration: motionTokens.duration.instant }
                  : { duration: motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }
              }
            >
              <h2>{track.title}</h2>
              <p>Studio sessions · Original loop</p>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className={styles.transport}>
          <button type="button" aria-label="Previous track" onClick={() => skip(-1)}>
            <SkipBack size={18} fill="currentColor" aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.playButton}
            aria-label={playing ? "Pause" : "Play"}
            onClick={toggle}
            disabled={!ready}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={playing ? "pause" : "play"}
                className={styles.playIcon}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75, filter: "blur(3px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75, filter: "blur(3px)" }}
                transition={
                  reduce
                    ? { duration: motionTokens.duration.instant }
                    : motionTokens.spring.snappy
                }
              >
                {playing ? (
                  <Pause size={20} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Play size={20} fill="currentColor" aria-hidden="true" />
                )}
              </motion.span>
            </AnimatePresence>
          </button>
          <button type="button" aria-label="Next track" onClick={() => skip(1)}>
            <SkipForward size={18} fill="currentColor" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className={styles.timeline}>
        <span>{formatTime(time)}</span>
        <span className={styles.rangeWrap}>
          <span className={styles.rangeTrack} aria-hidden="true">
            <span className={styles.rangeFill} style={{ "--fill": currentPercent } as CSSProperties} />
          </span>
          <input
            className={styles.range}
            type="range"
            min={0}
            max={DURATION}
            step={0.1}
            value={time}
            aria-label={`Seek ${track.title}`}
            aria-valuetext={`${formatTime(time)} of ${formatTime(DURATION)}`}
            onChange={(event) => seek(Number(event.target.value))}
          />
        </span>
        <span>{formatTime(DURATION)}</span>
      </div>

      <div className={styles.queueHead}>
        <h3>Playlist</h3>
        <div className={styles.volume}>
          <button
            type="button"
            aria-label={muted ? "Unmute audio" : "Mute audio"}
            onClick={() => setMuted((current) => !current)}
          >
            <VolumeIcon size={16} aria-hidden="true" />
          </button>
          <span className={styles.rangeWrap}>
            <span className={styles.rangeTrack} aria-hidden="true">
              <span className={styles.rangeFill} style={{ "--fill": volumePercent } as CSSProperties} />
            </span>
            <input
              className={styles.range}
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              aria-label="Volume"
              aria-valuetext={`${Math.round(volume * 100)}%`}
              onChange={(event) => changeVolume(Number(event.target.value))}
            />
          </span>
        </div>
      </div>

      <ul className={styles.queue}>
        {mediaPlayerTracks.map((entry, entryIndex) => {
          const current = entryIndex === index;
          return (
            <li key={entry.id}>
              <button
                type="button"
                className={styles.track}
                data-current={current}
                aria-label={`Play ${entry.title}`}
                aria-current={current ? "true" : undefined}
                onClick={() => choose(entryIndex)}
              >
                {current ? (
                  <motion.span
                    layoutId="media-player-selection"
                    className={styles.selectionRail}
                    aria-hidden="true"
                    transition={motionTokens.spring.gentle}
                  />
                ) : null}
                <span className={styles.trackTitle}>{entry.title}</span>
                <span className={styles.trackStatus}>
                  {current && playing ? (
                    <span className={styles.bars} data-reduce={reduce ? "" : undefined} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    formatTime(DURATION)
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default MediaPlayer;
