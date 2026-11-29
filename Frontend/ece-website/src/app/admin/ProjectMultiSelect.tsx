"use client";

import { useEffect, useId, useRef, useState } from "react";
import s from "./admin.module.css";

export function selectedValues(value: string): string[] {
  const seen = new Set<string>();
  return value.split(",").map(item => item.trim()).filter(item => {
    const key = item.toLocaleLowerCase("en");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ISO 3166-1 country/territory codes; localized English names come from the runtime.
const countryCodes = "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(" ");
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
export const countries = countryCodes.map(code => countryNames.of(code) || code).sort((a, b) => a.localeCompare(b, "en"));

export default function ProjectMultiSelect({ label, value, suggestions, custom = false, onChange }: {
  label: string;
  value: string;
  suggestions: string[];
  custom?: boolean;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [message, setMessage] = useState("");
  const selected = selectedValues(value);
  const key = (item: string) => item.toLocaleLowerCase("en");
  const term = query.trim();
  const choices = selectedValues(suggestions.join(",")).filter(item => !selected.some(s => key(s) === key(item)) && key(item).includes(key(term)));
  const canCreate = custom && term && !term.includes(",") && ![...selected, ...suggestions].some(item => key(item) === key(term));
  const options = [...choices.slice(0, 30), ...(canCreate ? [term] : [])];
  useEffect(() => {
    if (open) document.getElementById(`${id}-option-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, open, id, query]);
  function add(item: string) {
    const next = [...selected, item].join(", ");
    if (next.length > 2000) { setMessage("Selections must fit within 2,000 characters."); return; }
    onChange(next);
    setQuery(""); setActive(0); setOpen(true); setMessage(`Added ${item}.`);
    input.current?.focus();
  }
  function remove(item: string) {
    onChange(selected.filter(s => s !== item).join(", "));
    setActive(0);
    setMessage(`Removed ${item}.`);
    input.current?.focus();
  }
  return <div className={s.multiSelect} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <label htmlFor={id}>{label}</label>
    <ul className={s.pills} aria-label={`Selected ${label.toLowerCase()}`}>
      {selected.map(item => <li key={key(item)}><span>{item}</span><button type="button" aria-label={`Remove ${item}`} onClick={() => remove(item)}>×</button></li>)}
    </ul>
    {!selected.length && <p className={s.fieldHint}>No {label.toLowerCase()} selected.</p>}
    <input ref={input} id={id} role="combobox" autoComplete="off" value={query} placeholder={custom ? "+ Add topic" : "+ Add country"}
      aria-expanded={open} aria-controls={`${id}-options`} aria-autocomplete="list" aria-describedby={`${id}-help`}
      aria-activedescendant={open && options[active] ? `${id}-option-${active}` : undefined}
      onFocus={() => setOpen(true)} onChange={event => { setQuery(event.target.value); setActive(0); setOpen(true); }}
      onKeyDown={event => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); setOpen(true);
          setActive(current => options.length ? (current + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length : 0);
        } else if (event.key === "Enter") {
          event.preventDefault(); if (open && options[active]) add(options[active]); else setOpen(true);
        } else if (event.key === "Escape") { event.preventDefault(); setOpen(false); }
        else if (event.key === "Backspace" && !query && selected.length) { event.preventDefault(); remove(selected[selected.length - 1]); }
      }} />
    <p id={`${id}-help`} className={s.fieldHint}>{custom ? "Search topics or type a new topic and press Enter." : "Search countries and choose a suggestion."} Use arrow keys and Enter to select; Backspace removes the last selection.</p>
    {open && <><ul id={`${id}-options`} role="listbox" aria-label={`${label} suggestions`} className={s.suggestions} hidden={!options.length}>
      {options.map((item, index) => <li key={key(item)} id={`${id}-option-${index}`} role="option" aria-selected={index === active}
        onMouseDown={event => event.preventDefault()} onMouseMove={() => setActive(index)} onClick={() => add(item)}>
        {canCreate && item === term ? `Add “${item}”` : item}
      </li>)}
    </ul>{!options.length && <p className={s.fieldHint}>No matching {label.toLowerCase()}{custom ? ". Type a different topic to add it." : "."}</p>}</>}
    <span className={s.srOnly} role="status">{message}</span>
  </div>;
}
