/**
 * The bundle's entry point: registers the card and lists it where Home
 * Assistant offers cards.
 *
 * @packageDocumentation
 */
import "./card/card";

window.customCards ??= [];

window.customCards.push({
  type: "home-notes-card",
  name: "Home notes",
  description: "Shows the notes of your home in groups",
  preview: true,
  documentationURL: "https://github.com/timmo001/ha-card-home-notes",
});

console.info(`HOME-NOTES-CARD ${__VERSION__}`);
