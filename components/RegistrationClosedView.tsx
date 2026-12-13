"use client";

import React, { useState, useRef, useEffect } from "react";
import { CalendarDays, MapPin, Clock, Instagram, Linkedin, Phone } from "lucide-react";
import ArenaHeader from "./ArenaHeader";
import OrganizerModal from "./OrganizerModal";
import RegistrationLookupModal from "./RegistrationLookupModal";
import ContactModal from "./ContactModal";
import { sounds } from "@/lib/sounds";

export default function RegistrationClosedView() {
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [isOrganizerOpen, setIsOrganizerOpen] = useState(false);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    sounds.setEnabled(true);
    const audio = document.createElement("audio");
    audio.preload = "auto";
    audio.src = "/themesong.mp3";
    audio.loop = true;
    audio.volume = 0.25;
    audioRef.current = audio;

    const cleanupInteractions = () => {
      window.removeEventListener("click", playAudio);
      window.removeEventListener("touchstart", playAudio);
      window.removeEventListener("scroll", playAudio);
      window.removeEventListener("keydown", playAudio);
      window.removeEventListener("pointerdown", playAudio);
    };

    const playAudio = () => {
      if (!audioRef.current) return;
      sounds.unlock();
      audioRef.current
        .play()
        .then(() => {
          setAudioEnabled(true);
          sounds.setEnabled(true);
          cleanupInteractions();
        })
        .catch(() => {
          // Browser blocked autoplay before first user interaction
        });
    };

    playAudio();

    window.addEventListener("click", playAudio, { once: true });
    window.addEventListener("touchstart", playAudio, { once: true });
    window.addEventListener("scroll", playAudio, { once: true });
    window.addEventListener("keydown", playAudio, { once: true });
    window.addEventListener("pointerdown", playAudio, { once: true });

    return () => {
      cleanupInteractions();
      audio.pause();
      audioRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    sounds.setEnabled(next);
    if (audioRef.current) {
      if (next) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    }
  };

  return (
    <div className="relative h-screen min-h-screen w-full overflow-hidden flex flex-col justify-between select-none">
      {/* Modals */}
      <OrganizerModal isOpen={isOrganizerOpen} onClose={() => setIsOrganizerOpen(false)} />
      <RegistrationLookupModal isOpen={isLookupOpen} onClose={() => setIsLookupOpen(false)} />
      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />

      {/* Top Navigation (Exact Homepage Header) */}
      <ArenaHeader
        audioEnabled={audioEnabled}
        toggleSound={toggleSound}
        onOpenOrganizer={() => {
          sounds.playCardClick();
          setIsOrganizerOpen(true);
        }}
      />

      {/* Exact Homepage Hero Layout (Locked, No Scroll) */}
      <div className="flex-1 relative flex items-center justify-center">
        <div className="arena-intro w-full">
          <div className="arena-intro-copy">
            <p className="arena-kicker">Interclub technical competition</p>
            <h1 className="font-baroque">Coderlands</h1>
            <div className="arena-suits" aria-hidden="true">
              <span>♠︎</span>
              <span>♦︎</span>
              <span>♣︎</span>
              <span>♥︎</span>
            </div>
            <p className="arena-hook">Thank you for visiting! See you next time.</p>
            <p className="arena-description">
              Registrations for Coderlands 2026 are now closed. Registered squads can still download their Visa Passcard.
            </p>
            <div className="arena-intro-actions">
              <button
                type="button"
                className="arena-action"
                onClick={() => {
                  sounds.playCardClick();
                  setIsLookupOpen(true);
                }}
              >
                Already Registered · Download Card
              </button>
            </div>
          </div>

          <ul className="arena-event-facts">
            <li>
              <CalendarDays size={18} aria-hidden="true" />
              <span>14-15 December 2026</span>
            </li>
            <li>
              <MapPin size={18} aria-hidden="true" />
              <span>
                Seminar Hall 1, Raman Block
                <small>ABES Engineering College</small>
              </span>
            </li>
            <li>
              <Clock size={18} aria-hidden="true" />
              <span>
                14 Dec: 1:30 PM
                <small>15 Dec: After College</small>
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Exact Homepage Footer */}
      <footer className="arena-footer">
        <span>ABES Engineering College · Ghaziabad</span>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="https://www.instagram.com/abes_technovation?utm_source=ig_web_button_share_sheet&dmpr=ZDNlZDc0MzIxNw=="
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Technovation Instagram"
            className="flex items-center gap-1.5 hover:text-[#ff113a] transition-colors"
          >
            <Instagram className="w-4 h-4 shrink-0" />
            <span>@abes_technovation</span>
          </a>
          <a
            href="https://www.linkedin.com/company/the-networking-club-abesec/posts/?feedView=all"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Technovation LinkedIn"
            className="flex items-center gap-1.5 hover:text-[#ff113a] transition-colors"
          >
            <Linkedin className="w-4 h-4 shrink-0" />
            <span>Technovation</span>
          </a>
          <button
            type="button"
            onClick={() => {
              sounds.playCardClick();
              setIsContactOpen(true);
            }}
            aria-label="Contact Us"
            className="flex items-center gap-1.5 hover:text-[#ff113a] transition-colors cursor-pointer"
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span>Contact Us</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
