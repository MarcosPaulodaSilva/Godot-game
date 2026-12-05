// Medidas do quadro para o painel de depuração (F1) e para diagnósticos do host.
// Médias móveis exponenciais: reagem em menos de um segundo e não guardam histórico.
const smoothing=.1;

export class FrameStats {
  constructor() {this.reset();}

  reset() {
    this.fps=0;        // quadros desenhados por segundo
    this.updateMs=0;   // tempo médio de lógica por quadro
    this.drawMs=0;     // tempo médio de desenho por quadro
    this.worstMs=0;    // pior quadro (lógica + desenho) na última meia janela
    this.steps=0;      // passos de lógica no último quadro
    this.samples=0;
    this.frames=0;
    this.window=0;
    this.windowWorst=0;
  }

  get frameMs() {return this.updateMs+this.drawMs;}

  record(elapsed,updateMs,drawMs,steps) {
    const first=this.samples++===0;
    this.updateMs=first?updateMs:this.updateMs+(updateMs-this.updateMs)*smoothing;
    this.drawMs=first?drawMs:this.drawMs+(drawMs-this.drawMs)*smoothing;
    this.steps=steps;
    this.windowWorst=Math.max(this.windowWorst,updateMs+drawMs);
    this.frames++;
    this.window+=elapsed;
    if (this.window>=.5) {
      this.fps=Math.round(this.frames/this.window);
      this.worstMs=this.windowWorst;
      this.frames=0;this.window=0;this.windowWorst=0;
    }
  }
}
