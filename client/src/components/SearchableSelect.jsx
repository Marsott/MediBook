import { useState } from "react";
import Select from "react-select";

function normalizeSearch(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ς/g, "σ")
    .trim();
}

export default function SearchableSelect({
  name,
  label,
  items,
  suggestedNames,
}) {
  const [inputValue, setInputValue] = useState("");

  const options = items.map(({ id, name, municipalityName }) => ({
  value: String(id),
  label: municipalityName ? `${name} · ${municipalityName}` : name,
}));

  const suggested = suggestedNames
    .map((name) =>
      options.find((option) => normalizeSearch(option.label) === normalizeSearch(name)),
    )
    .filter(Boolean);

  const orderedOptions = [...new Set([...suggested, ...options])];
  const query = normalizeSearch(inputValue);
  const visibleOptions = query
    ? orderedOptions.filter(({ label }) => normalizeSearch(label).includes(query))
    : orderedOptions.slice(0, 3);

  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <Select
        inputId={name}
        name={name}
        options={visibleOptions}
        inputValue={inputValue}
        onInputChange={setInputValue}
        filterOption={null}
        openMenuOnFocus
        isClearable
        tabSelectsValue={false}
        placeholder="Επίλεξε ή πληκτρολόγησε…"
        noOptionsMessage={() => "Δεν βρέθηκε επιλογή."}
        theme={(theme) => ({
          ...theme,
          colors: {
            ...theme.colors,
            primary: "var(--color-teal)",
            primary25: "var(--color-teal-light)",
          },
        })}
      />
    </div>
  );
}