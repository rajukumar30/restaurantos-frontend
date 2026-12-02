"use client";

import Image from "next/image";
import {useEffect, useState} from "react";
import {ArrowRight, ChefHat, CircleCheck, Pause, Play, QrCode, ReceiptText, RotateCcw} from "lucide-react";

const scenes = [
  {label: "Scan & order", Icon: QrCode},
  {label: "Kitchen prepares", Icon: ChefHat},
  {label: "One table bill", Icon: ReceiptText},
] as const;

function DemoScreen({step}: {step: number}) {
  if (step === 0) return (
    <div className="service-demo-screen service-demo-phone">
      <div className="service-demo-screen-head"><QrCode size={18} aria-hidden="true" /><strong>Table 04 · Menu</strong></div>
      <Image src="/marketing/paneer-tikka.webp" alt="" width={720} height={480} sizes="235px" priority />
      <div className="service-demo-item"><strong>Paneer tikka</strong><b>₹260</b></div>
      <div className="service-demo-item"><span>Masala iced tea</span><b>₹120</b></div>
      <div className="service-demo-result">Send order <ArrowRight size={15} aria-hidden="true" /></div>
    </div>
  );
  if (step === 1) return (
    <div className="service-demo-screen service-demo-kitchen">
      <div className="service-demo-screen-head"><ChefHat size={18} aria-hidden="true" /><strong>Kitchen display</strong></div>
      <div className="service-demo-item"><span>Table 04</span><small>Order #024</small></div>
      <div className="service-demo-dish"><strong>1 × Paneer tikka</strong><strong>1 × Masala iced tea</strong><span>Preparing</span></div>
      <div className="service-demo-result">Mark ready <CircleCheck size={16} aria-hidden="true" /></div>
    </div>
  );
  return (
    <div className="service-demo-screen service-demo-receipt">
      <div className="service-demo-screen-head"><ReceiptText size={18} aria-hidden="true" /><strong>Table 04 · Bill</strong></div>
      <div className="service-demo-item"><span>Order #024</span><b>₹380</b></div>
      <div className="service-demo-item"><span>Order #031</span><b>₹180</b></div>
      <div className="service-demo-result">Total due <strong>₹560</strong></div>
    </div>
  );
}

export function PublicServiceDemo() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const lastStep = scenes.length - 1;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      const next = step + 1;
      setStep(next);
      if (next === lastStep) setPlaying(false);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [step, playing, lastStep]);

  function choose(index: number) {
    setPlaying(false);
    setStep(index);
  }

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step === lastStep) setStep(0);
    setPlaying(true);
  }

  const PlaybackIcon = playing ? Pause : step === lastStep ? RotateCcw : Play;
  const playbackLabel = playing ? "Pause demo" : step === lastStep ? "Replay demo" : "Play demo";

  return (
    <figure className="service-demo" aria-labelledby="service-demo-caption">
      <figcaption id="service-demo-caption">Example table visit</figcaption>
      <div className="service-demo-stage">
        <Image className="service-demo-photo" src="/marketing/restaurant-service.webp" alt="" fill priority sizes="(max-width: 770px) 94vw, 57vw" />
        <div className="service-demo-display" aria-live={playing ? "off" : "polite"}>
          <DemoScreen key={step} step={step} />
        </div>
        <button className="service-demo-play" type="button" onClick={togglePlayback} aria-label={playbackLabel}>
          <PlaybackIcon size={17} aria-hidden="true" />
          <span>{playbackLabel}</span>
        </button>
      </div>
      <div className="service-demo-controls" role="group" aria-label="Demo stages">
        {scenes.map(({label, Icon}, index) => (
          <button key={label} type="button" onClick={() => choose(index)} aria-pressed={step === index}>
            <Icon size={19} aria-hidden="true" /><span>{label}</span>
          </button>
        ))}
      </div>
    </figure>
  );
}
