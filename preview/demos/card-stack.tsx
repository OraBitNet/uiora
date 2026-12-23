/**
 * CardStack 演示（预览专用，不进 registry files）。
 */
import type * as React from "react";
import { BadgeEuro, CloudSun, Plane, RotateCcw } from "lucide-react";
import { CardStack } from "../../registry/uiora/card-stack/card-stack";

interface Destination {
  key: string;
  code: string;
  dates: string;
  city: string;
  country: string;
  pitch: string;
  facts: { icon: React.ReactNode; text: string }[];
}

const destinations: Destination[] = [
  {
    key: "lis",
    code: "LIS",
    dates: "14–17 Oct",
    city: "Lisbon",
    country: "Portugal",
    pitch: "Tiled hills, long lunches, and a riverside workshop space for eighteen.",
    facts: [
      { icon: <Plane aria-hidden />, text: "3h 35m direct from Berlin" },
      { icon: <CloudSun aria-hidden />, text: "22° and mostly sunny" },
      { icon: <BadgeEuro aria-hidden />, text: "From €780 per person" },
    ],
  },
  {
    key: "cph",
    code: "CPH",
    dates: "21–24 Oct",
    city: "Copenhagen",
    country: "Denmark",
    pitch: "Harbour saunas, bikes for everyone, and a studio loft in Nørrebro.",
    facts: [
      { icon: <Plane aria-hidden />, text: "1h 10m direct from Berlin" },
      { icon: <CloudSun aria-hidden />, text: "11° with light rain" },
      { icon: <BadgeEuro aria-hidden />, text: "From €1,140 per person" },
    ],
  },
  {
    key: "opo",
    code: "OPO",
    dates: "14–17 Oct",
    city: "Porto",
    country: "Portugal",
    pitch: "A river-view warehouse by day and dinners in Ribeira by night.",
    facts: [
      { icon: <Plane aria-hidden />, text: "3h 20m direct from Berlin" },
      { icon: <CloudSun aria-hidden />, text: "19° and clear" },
      { icon: <BadgeEuro aria-hidden />, text: "From €690 per person" },
    ],
  },
  {
    key: "kix",
    code: "KIX",
    dates: "3–9 Nov",
    city: "Kyoto",
    country: "Japan",
    pitch: "Temple mornings, ryokan evenings, and a long flight to earn them.",
    facts: [
      { icon: <Plane aria-hidden />, text: "15h 40m with one stop" },
      { icon: <CloudSun aria-hidden />, text: "17° and dry" },
      { icon: <BadgeEuro aria-hidden />, text: "From €2,380 per person" },
    ],
  },
];

export function WeekendDestinations() {
  return (
    <div className="s-media-stack">
      <CardStack
        items={destinations}
        getKey={destination => destination.key}
        getLabel={destination => destination.city}
        renderCard={destination => (
          <div className="s-media-stack-destination">
            <div className="s-media-stack-top">
              <span>{destination.code}</span>
              <span>{destination.dates}</span>
            </div>
            <div className="s-media-stack-name">
              <h3>{destination.city}</h3>
              <p>{destination.country}</p>
            </div>
            <p className="s-media-stack-pitch">{destination.pitch}</p>
            <ul className="s-media-stack-facts">
              {destination.facts.map(fact => (
                <li key={fact.text}>
                  {fact.icon}
                  {fact.text}
                </li>
              ))}
            </ul>
          </div>
        )}
        labels={{ left: "Skip", right: "Shortlist" }}
        outcomes={{ left: "skipped", right: "shortlisted" }}
        label="Weekend destinations"
        renderEmpty={reset => (
          <div className="s-media-stack-summary">
            <p className="s-media-stack-summary-title">That is the shortlist</p>
            <p className="s-media-stack-summary-text">
              Four cities, four decisions. Bring them back whenever you want another pass.
            </p>
            <button type="button" className="s-media-compare-reset" onClick={reset}>
              <RotateCcw aria-hidden />
              Start over
            </button>
          </div>
        )}
      />
    </div>
  );
}
