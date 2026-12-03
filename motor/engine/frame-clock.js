export const logicStep=1/60;

export class FrameClock {
  constructor(step=logicStep,maximumSteps=6) {
    if (!Number.isFinite(step) || step<=0 || !Number.isSafeInteger(maximumSteps) || maximumSteps<1)
      throw new RangeError("Relógio de quadros inválido");
    this.step=step;
    this.maximumSteps=maximumSteps;
    this.reset();
  }

  reset() {this.remainder=0;}

  advance(elapsed,onStep) {
    if (!Number.isFinite(elapsed) || elapsed<0) throw new RangeError("Tempo de quadro inválido");
    const maximum=this.step*this.maximumSteps;
    const accepted=Math.min(maximum,elapsed);
    this.remainder+=accepted;
    const steps=Math.min(this.maximumSteps,Math.floor((this.remainder+this.step*1e-9)/this.step));
    this.remainder=Math.max(0,this.remainder-steps*this.step);
    for (let i=0;i<steps;i++) onStep(this.step);
    return {steps,dropped:elapsed-accepted,alpha:this.remainder/this.step};
  }
}
