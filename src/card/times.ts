/**
 * Times as the person reads them: in their language, their clock and the time
 * zone they chose in Home Assistant.
 *
 * @module
 */
import type { HomeAssistant, Locale } from "../ha/types";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** As the frontend's `use_am_pm.ts`. */
const usesAmPm = ({ time_format, language }: Locale) => {
  if (time_format === "12" || time_format === "24") {
    return time_format === "12";
  }

  return new Intl.DateTimeFormat(
    time_format === "system" ? undefined : language,
    { hour: "numeric" }
  ).resolvedOptions().hour12;
};

const pad = (value: number) => String(value).padStart(2, "0");

/** A time on the clock, as the datetime selector writes it. */
const wallClock = (at: number, timeZone: string | undefined) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(at)
      .map(({ type, value }) => [type, value])
  );

  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
};

const asUtc = (clock: string) => Date.parse(`${clock.replace(" ", "T")}Z`);

export interface Span {
  days: number;
  hours: number;
  minutes: number;
}

export class Times {
  private _language: string;

  private _amPm: boolean | undefined;

  private _timeZone: string | undefined;

  public constructor({
    locale,
    config,
  }: Pick<HomeAssistant, "locale" | "config">) {
    this._language = locale.language;
    this._amPm = usesAmPm(locale);
    this._timeZone =
      locale.time_zone === "server" ? config.time_zone : undefined;
  }

  /** Whether only the time is enough to say when. */
  public isToday(at: number, now: number) {
    return this.clock(at).slice(0, 10) === this.clock(now).slice(0, 10);
  }

  /** "18:05", with the day when that isn't today. */
  public when(at: number, now: number) {
    const near = Math.abs(at - now) < 6 * DAY;

    const date = near
      ? ({ weekday: "short" } as const)
      : ({ day: "numeric", month: "short" } as const);

    const day = this.isToday(at, now) ? undefined : date;

    return new Intl.DateTimeFormat(this._language, {
      ...day,
      hour: "numeric",
      minute: "2-digit",
      hour12: this._amPm,
      timeZone: this._timeZone,
    }).format(at);
  }

  /** How long between two moments, and never less than a minute. */
  public static span(from: number, to: number): Span {
    const minutes = Math.max(1, Math.ceil((to - from) / MINUTE));
    const days = Math.floor(minutes / (24 * 60));
    const hours = Math.floor((minutes % (24 * 60)) / 60);

    // Nobody needs the minutes of something that takes days
    return { days, hours, minutes: days ? 0 : minutes % 60 };
  }

  /** How long ago, in the largest unit that fits, or nothing for just now. */
  public static since(at: number, now: number): Span | undefined {
    const past = now - at;

    if (past < MINUTE) {
      return undefined;
    }

    if (past < HOUR) {
      return { days: 0, hours: 0, minutes: Math.floor(past / MINUTE) };
    }

    return past < DAY
      ? { days: 0, hours: Math.floor(past / HOUR), minutes: 0 }
      : { days: Math.floor(past / DAY), hours: 0, minutes: 0 };
  }

  /** "2027-01-01 18:05:00", for the datetime selector. */
  public clock(at: number) {
    return wallClock(at, this._timeZone);
  }

  /** What `clock` wrote, as a moment. */
  public moment(clock: string) {
    const utc = asUtc(clock);
    const offset = (at: number) => asUtc(this.clock(at)) - at;

    // The second look is for the hours around a change of the clocks
    return utc - offset(utc - offset(utc));
  }

  /** At this hour, today or so many days later. */
  public at(hour: number, daysLater: number, now: number) {
    const day = new Date(asUtc(`${this.clock(now).slice(0, 10)} 00:00:00`));
    day.setUTCDate(day.getUTCDate() + daysLater);

    return this.moment(`${day.toISOString().slice(0, 10)} ${pad(hour)}:00:00`);
  }
}
