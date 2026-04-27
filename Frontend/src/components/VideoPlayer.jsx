import React, { useRef, useState, useMemo, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';
import { getYouTubeEmbedSrc } from '../utils/videoUrlUtils';

const VideoPlayer = ({ src }) => {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [mediaError, setMediaError] = useState(null);

  const trimmedSrc = typeof src === 'string' ? src.trim() : '';
  const embedSrc = useMemo(() => getYouTubeEmbedSrc(trimmedSrc), [trimmedSrc]);
  const isYouTube = Boolean(embedSrc);

  useEffect(() => {
    setMediaError(null);
    setIsPlaying(false);
    setProgress(0);
  }, [trimmedSrc]);

  const togglePlay = async () => {
    if (isYouTube || !videoRef.current || !trimmedSrc) return;
    const el = videoRef.current;
    if (el.paused) {
      try {
        await el.play();
        setIsPlaying(true);
      } catch {
        setMediaError(
          'This video could not be played. Use a direct link to an MP4 or WebM file, or a YouTube watch / youtu.be / Shorts URL.'
        );
        setIsPlaying(false);
      }
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const currentProgress =
      (videoRef.current.currentTime / videoRef.current.duration) * 100;
    setProgress(currentProgress || 0);
  };

  const handleSeek = (e) => {
    if (!videoRef.current?.duration) return;
    const seekTime = (e.target.value / 100) * videoRef.current.duration;
    videoRef.current.currentTime = seekTime;
    setProgress(e.target.value);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const newMutedState = !isMuted;
    videoRef.current.muted = newMutedState;
    setIsMuted(newMutedState);
  };

  const handleVolumeChange = (e) => {
    if (!videoRef.current) return;
    const newVolume = parseFloat(e.target.value);
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleFullScreen = () => {
    const root = containerRef.current;
    if (!root) return;
    if (!document.fullscreenElement) {
      root.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  if (!trimmedSrc) {
    return (
      <div className="relative w-full aspect-video bg-black overflow-hidden border border-yt-border flex items-center justify-center text-yt-muted text-sm px-4 text-center">
        No video URL.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="group relative w-full aspect-video bg-black overflow-hidden border border-yt-border transition-all duration-300"
    >
      {isYouTube ? (
        <>
          <iframe
            title="YouTube video player"
            src={embedSrc}
            className="absolute inset-0 h-full w-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
          <div className="absolute top-2 right-2 z-10">
            <button
              type="button"
              onClick={toggleFullScreen}
              className="rounded bg-black/60 p-2 text-white hover:bg-black/80 transition-colors"
              aria-label="Fullscreen"
            >
              <Maximize size={18} />
            </button>
          </div>
        </>
      ) : (
        <>
          <video
            ref={videoRef}
            src={trimmedSrc}
            className="h-full w-full cursor-pointer"
            playsInline
            onTimeUpdate={handleTimeUpdate}
            onClick={togglePlay}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onLoadedData={() => setMediaError(null)}
            onError={() => {
              setMediaError(
                'Failed to load this video. The URL must point to a playable file (for example .mp4), not a web page or blocked host.'
              );
              setIsPlaying(false);
            }}
          />

          {mediaError && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/85 px-4 text-center text-sm text-yt-muted">
              {mediaError}
            </div>
          )}

          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100 flex flex-col justify-end p-3 md:p-4">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progress}
              onChange={handleSeek}
              className="mb-3 h-1.5 w-full cursor-pointer accent-yt-primary transition-all hover:h-2"
            />

            <div className="flex items-center justify-between text-white">
              <div className="flex items-center gap-3 md:gap-5">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="hover:scale-110 transition-transform"
                >
                  {isPlaying ? (
                    <Pause size={24} fill="currentColor" />
                  ) : (
                    <Play size={24} fill="currentColor" />
                  )}
                </button>

                <div className="flex items-center gap-5 group/volume">
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="hover:scale-110 transition-transform"
                  >
                    {isMuted || volume === 0 ? (
                      <VolumeX size={22} />
                    ) : (
                      <Volume2 size={22} />
                    )}
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    className="h-1 w-0 cursor-pointer accent-white transition-all group-hover/volume:w-16 md:group-hover/volume:w-20"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={toggleFullScreen}
                  className="hover:scale-110 transition-transform"
                  aria-label="Fullscreen"
                >
                  <Maximize size={20} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default VideoPlayer;
