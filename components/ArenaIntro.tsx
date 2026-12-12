import { CalendarDays, MapPin, Clock } from "lucide-react";

export default function ArenaIntro({
  onRegister,
  onAlreadyRegistered,
  onBriefing,
}: {
  onRegister: () => void;
  onAlreadyRegistered?: () => void;
  onBriefing?: () => void;
}) {
  const handleAlreadyRegistered = onAlreadyRegistered || onBriefing;
  return (
    <div className="arena-intro">
      <div className="arena-intro-copy">
        <p className="arena-kicker">Interclub technical competition</p>
        <h1 className="font-baroque">Coderlands</h1>
        <div className="arena-suits" aria-hidden="true">
          <span>♠︎</span>
          <span>♦︎</span>
          <span>♣︎</span>
          <span>♥︎</span>
        </div>
        <p className="arena-hook">How far can you go?</p>
        <p className="arena-description">
          Four specialists. Two rounds. Make your next move count.
        </p>
        <div className="arena-intro-actions">
          <button type="button" className="arena-action" onClick={onRegister}>Start registration</button>
          <button type="button" className="arena-text-action" onClick={handleAlreadyRegistered}>Already Registered</button>
        </div>
        <p className="arena-registration-deadline">
          Registrations close on{" "}
          <time dateTime="2026-12-13T20:00:00+05:30">
            Sunday, 13 December 2026, at <span>8:00 PM (IST)</span>
          </time>.
        </p>
      </div>
      <ul className="arena-event-facts">
        <li><CalendarDays size={18} aria-hidden="true" /><span>14-15 December 2026</span></li>
        <li><MapPin size={18} aria-hidden="true" /><span>Seminar Hall 1, Raman Block<small>ABES Engineering College</small></span></li>
        <li><Clock size={18} aria-hidden="true" /><span>14 Dec: 1:30 PM<small>15 Dec: After College</small></span></li>
      </ul>
    </div>
  );
}
