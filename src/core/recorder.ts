// Enregistrement au micro (MediaRecorder). Sur iPhone et iPad, le format est audio/mp4.
export const recSupported = (): boolean => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

function pickMime(): string {
  const c = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  return c.find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
}

export const extOf = (mime: string): string => (mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : mime.includes('webm') ? 'webm' : 'm4a');

export class Recorder {
  private mr: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private t0 = 0;

  /** `raw` : sans traitement du son, pour enregistrer son jeu (pas la voix). */
  async start(raw: boolean): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: raw ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false } : true
    });
    const mime = pickMime();
    this.mr = new MediaRecorder(this.stream, mime ? { mimeType: mime } : undefined);
    this.chunks = [];
    this.mr.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.t0 = Date.now();
    this.mr.start(1000);
  }

  stop(): Promise<{ blob: Blob; dur: number }> {
    return new Promise((res, rej) => {
      const mr = this.mr;
      if (!mr) return rej(new Error('non démarré'));
      mr.onstop = () => {
        this.stream?.getTracks().forEach((t) => t.stop());
        const blob = new Blob(this.chunks, { type: mr.mimeType || 'audio/mp4' });
        this.mr = null;
        res({ blob, dur: Math.round((Date.now() - this.t0) / 1000) });
      };
      mr.stop();
    });
  }

  cancel(): void {
    try {
      if (this.mr && this.mr.state !== 'inactive') {
        this.mr.onstop = null;
        this.mr.stop();
      }
    } catch {
      /* déjà arrêté */
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.mr = null;
  }
}
