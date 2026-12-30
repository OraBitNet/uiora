import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import {
  TimeDial,
  type TimeDialCity,
} from "../../registry/uiora/time-dial/time-dial";
import "./time-dial.demo.css";

const cities: TimeDialCity[] = [
  { id: "new-york", name: "New York", code: "NYC", offset: -240 },
  { id: "san-francisco", name: "San Francisco", code: "SFO", offset: -420 },
  { id: "london", name: "London", code: "LON", offset: 60 },
  { id: "tokyo", name: "Tokyo", code: "TYO", offset: 540 },
];

const INITIAL_TIME = 1260;
const INITIAL_HOME = "new-york";
const WORKING_HOURS: [number, number] = [540, 1080];

function isAtWork(time: number, city: TimeDialCity) {
  const local = ((time + city.offset) % 1440 + 1440) % 1440;
  return local >= WORKING_HOURS[0] && local <= WORKING_HOURS[1];
}

export function TimeDialDemo() {
  const [time, setTime] = useState(INITIAL_TIME);
  const [homeId, setHomeId] = useState(INITIAL_HOME);
  const atWork = cities.filter((city) => isAtWork(time, city)).length;
  const changed = time !== INITIAL_TIME || homeId !== INITIAL_HOME;

  const findOverlap = () => {
    let best = time;
    let bestScore = -1;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (let candidate = 0; candidate < 1440; candidate += 15) {
      const score = cities.filter((city) => isAtWork(candidate, city)).length;
      const distance = Math.abs(candidate - time);
      if (score > bestScore || (score === bestScore && distance < bestDistance)) {
        best = candidate;
        bestScore = score;
        bestDistance = distance;
      }
    }
    setTime(best);
  };

  return (
    <div className="time-dial-demo">
      <TimeDial
        cities={cities}
        value={time}
        onValueChange={setTime}
        homeId={homeId}
        onHomeChange={setHomeId}
        hourCycle={12}
        weekday={1}
        workingHours={WORKING_HOURS}
        label="Call time across offices"
      />
      <div className="time-dial-bar">
        <p className="time-dial-status">
          {atWork} of {cities.length} offices at work
        </p>
        <div className="time-dial-actions">
          <button type="button" className="time-dial-primary" onClick={findOverlap}>
            <Sparkles size={16} strokeWidth={1.6} aria-hidden="true" />
            Find overlap
          </button>
          <button
            type="button"
            className="time-dial-secondary"
            disabled={!changed}
            onClick={() => {
              setTime(INITIAL_TIME);
              setHomeId(INITIAL_HOME);
            }}
          >
            <RotateCcw size={16} strokeWidth={1.6} aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>
    </div>
  );
}
