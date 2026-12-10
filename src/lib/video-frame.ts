/* Browser-only helpers for reading a video and grabbing a frame from it as a poster. */

/** Loads a video far enough to know its size and length. Remote videos need CORS to be drawn later. */
export function loadVideo(src: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => resolve(video);
    video.onerror = () => reject(new Error("This video can't be read by the browser."));
    video.src = src;
  });
}

/** The frame at `time` seconds as a JPEG (it is re-encoded to WebP on upload). */
export function captureFrame(video: HTMLVideoElement, time: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const draw = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      try {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not capture the frame."))), "image/jpeg", 0.92);
      } catch {
        reject(new Error("This video's host doesn't allow capturing frames."));
      }
    };
    if (Math.abs(video.currentTime - time) < 0.05) {
      draw();
      return;
    }
    video.addEventListener("seeked", draw, { once: true });
    video.currentTime = time;
  });
}

/** A frame a little way in, so the poster isn't a black fade-in. */
export const posterTime = (duration: number) => Math.min(duration * 0.1, 2);
