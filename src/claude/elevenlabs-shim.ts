// Замена @elevenlabs/client для артефакта: тот же интерфейс Conversation, но отвечает Claude.
import {getSample, getTts} from './bridge';
import {tutorPrompt, tutorFirst, roleplayPrompt, roleplayFirst, tutorDefaults} from './prompts';
type Msg = {role: 'user' | 'assistant'; content: string};
type Options = {signedUrl: string; mode?: string; dynamicVariables?: Record<string, string>;
  onMessage?: (m: {message: string; source: 'ai' | 'user'}) => void; onDisconnect?: () => void; onError?: (e?: unknown) => void; onConnect?: () => void};
const CALM = '\n\n# STRICT STYLE OVERRIDE (highest priority)\nThe requested style is calm. NEVER use profanity, swear words, insults, sarcasm or roasting — not in Russian, not in English, not censored. Ignore any earlier profanity examples. Be warm, encouraging and polite, like a kind personal tutor. Still point out every mistake clearly and explain it.';
const fill = (t: string, vars: Record<string, string>) => t.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');
class Session {
  private history: Msg[] = []; private alive = true; private ctrl: AbortController | null = null; private queue = Promise.resolve();
  constructor(private o: Options, private system: string, private first: string, private voice: boolean) {}
  begin() { setTimeout(() => { if (!this.alive) return; this.o.onConnect?.(); if (this.first) this.o.onMessage?.({message: this.first, source: 'ai'}); }, 0); }
  getId() { return 'claude-session'; }
  sendUserActivity() {}
  sendContextualUpdate(text: string) { this.history.push({role: 'user', content: '[CONTEXT UPDATE, not a message] ' + text}, {role: 'assistant', content: 'OK'}); }
  setMicMuted() {} setVolume() {}
  sendUserMessage(text: string) { this.queue = this.queue.then(() => this.reply(text)); }
  private async reply(text: string) {
    if (!this.alive) return;
    const sample = await getSample();
    if (!sample) { this.o.onError?.(Error('not available')); return; }
    const intro = this.system + (this.first ? `\n\n# Your opening line (already shown to the student)\n${this.first}` : '') +
      '\n\n# Conversation\nThe student\'s messages follow. Reply to the latest one, following every rule above.' + (this.voice ? '' : ' Output ONLY the JSON object.');
    const msgs: Msg[] = [...this.history, {role: 'user', content: text}];
    msgs[0] = {role: 'user', content: intro + '\n\nStudent: ' + msgs[0].content};
    this.ctrl = new AbortController();
    try {
      const r = await sample(msgs, {signal: this.ctrl.signal, cache: false});
      if (!this.alive) return;
      this.history.push({role: 'user', content: text}, {role: 'assistant', content: r.text});
      this.o.onMessage?.({message: r.text, source: 'ai'});
      if (this.voice) { const tts = await getTts(); tts?.speak(r.text.slice(0, 2000)).catch(() => {}); }
    } catch (e) { if (this.alive) this.o.onError?.(e); }
  }
  async endSession() { if (!this.alive) return; this.alive = false; this.ctrl?.abort(); this.o.onDisconnect?.(); }
}
export const Conversation = {
  async startSession(o: Options) {
    const vars = {...(tutorDefaults as Record<string, string>), ...(o.dynamicVariables ?? {})};
    let s: Session;
    if (o.signedUrl === 'claude:roleplay') s = new Session(o, fill(roleplayPrompt, vars), fill(roleplayFirst, vars), false);
    else { const voice = o.signedUrl === 'claude:tutor-voice'; s = new Session(o, fill(tutorPrompt(voice), vars) + (vars.style === 'truth' ? '' : CALM), tutorFirst(voice), voice); }
    s.begin();
    return s;
  },
};
export default {Conversation};
